import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { recordAudit } from '../services/auditService.js';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    donorType,
    phone,
    organizationName,
    address,
    city,
    area,
    registrationNumber,
    description,
    capacity,
    documentUrls,
  } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const ngoVerification =
    role === 'ngo'
      ? {
          status: 'pending',
          registrationNumber,
          description,
          capacity,
          documentUrls,
          submittedAt: new Date(),
          reviewedBy: null,
          reviewedAt: null,
          rejectionReason: null,
        }
      : { status: 'not_applicable' };

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    donorType: role === 'donor' ? donorType || 'individual' : null,
    phone,
    organizationName: organizationName || name,
    address,
    location: { city, area },
    ngoVerification,
  });

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    targetModel: 'User',
    targetId: user._id,
    summary: `New ${user.role} registered: ${user.organizationName || user.name}`,
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message:
      role === 'ngo'
        ? 'NGO account created. Your verification request is pending admin approval.'
        : 'Donor account created successfully.',
    data: { token, user: user.toSafeObject() },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Login successful.',
    data: { token, user: user.toSafeObject() },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user.toSafeObject() },
  });
});

export const resubmitVerification = asyncHandler(async (req, res) => {
  if (req.user.role !== 'ngo') {
    throw new AppError('Only NGO accounts can submit verification details.', 403);
  }

  const {
    organizationName,
    registrationNumber,
    phone,
    address,
    description,
    capacity,
    documentUrls,
  } = req.body;

  if (organizationName) req.user.organizationName = organizationName;
  if (phone !== undefined) req.user.phone = phone;
  if (address !== undefined) req.user.address = address;

  req.user.ngoVerification = {
    status: 'pending',
    registrationNumber,
    description,
    capacity,
    documentUrls,
    submittedAt: new Date(),
    reviewedBy: null,
    reviewedAt: null,
    rejectionReason: null,
  };

  await req.user.save();

  res.json({
    success: true,
    message: 'Verification details resubmitted and set to Pending review.',
    data: { user: req.user.toSafeObject() },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always return a neutral message so attackers cannot enumerate registered emails.
  const genericMsg =
    'If an account exists with this email, a password reset code has been generated.';

  if (!user) {
    return res.json({ success: true, message: genericMsg, data: {} });
  }

  const rawToken = crypto.randomBytes(16).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  await user.save();

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_REQUESTED',
    targetModel: 'User',
    targetId: user._id,
    summary: `Password reset requested for ${user.email}`,
  });

  res.json({
    success: true,
    message: genericMsg,
    data:
      process.env.NODE_ENV === 'production'
        ? { expiresInMinutes: 15 }
        : { devResetToken: rawToken, expiresInMinutes: 15 },
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires');

  if (!user) {
    throw new AppError('Reset code is invalid or has expired. Please request a new one.', 400);
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  await user.save();

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_COMPLETED',
    targetModel: 'User',
    targetId: user._id,
    summary: `Password reset completed for ${user.email}`,
  });

  res.json({
    success: true,
    message: 'Password updated successfully. You can now sign in with your new password.',
  });
});
