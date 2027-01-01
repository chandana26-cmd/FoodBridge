import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new AppError('User account no longer exists.', 401));
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Session expired. Please log in again.', 401));
    }
    return next(new AppError('Invalid authentication token.', 401));
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. This action requires role: ${allowedRoles.join(' or ')}.`,
          403
        )
      );
    }
    return next();
  };
}

export function requireVerifiedNGO(req, res, next) {
  if (!req.user || req.user.role !== 'ngo') {
    return next(new AppError('Only NGO accounts can perform this action.', 403));
  }
  const status = req.user.ngoVerification?.status;
  if (status !== 'verified') {
    return next(
      new AppError(
        `Your NGO account is currently "${status}". Only verified NGOs can request donations.`,
        403
      )
    );
  }
  return next();
}
