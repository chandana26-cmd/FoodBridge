import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const ngoVerificationSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['not_applicable', 'pending', 'verified', 'rejected'],
      default: 'not_applicable',
    },
    registrationNumber: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    capacity: { type: Number, min: 0, default: 0 },
    documentUrls: { type: [String], default: [] },
    submittedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: '' },
    area: { type: String, trim: true, default: '' },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['donor', 'ngo', 'admin'],
      required: true,
    },
    // Only applies when role === 'donor'. Event linking stays optional!
    donorType: {
      type: String,
      enum: [
        'individual',
        'restaurant',
        'hotel',
        'hostel',
        'event_organizer',
        'caterer',
        'other',
        null,
      ],
      default: null,
    },
    organizationName: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    location: { type: locationSchema, default: () => ({}) },
    ngoVerification: {
      type: ngoVerificationSchema,
      default: () => ({ status: 'not_applicable' }),
    },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpires: { type: Date, select: false, default: null },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, 'ngoVerification.status': 1 });
userSchema.index({ 'location.city': 1, 'location.area': 1 });

userSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  const obj = this.toObject({ virtuals: true });
  delete obj.passwordHash;
  return obj;
};

export const User = mongoose.model('User', userSchema);
