import mongoose from 'mongoose';

/**
 * In-app notifications for requests, approvals, expiry alerts,
 * pickups, and NGO verification updates.
 */
const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'request_received',
        'request_approved',
        'request_rejected',
        'pickup_scheduled',
        'pickup_collected',
        'handover_confirmed',
        'distribution_completed',
        'donation_expired',
        'expiry_alert',
        'ngo_verified',
        'ngo_rejected',
        'system',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    relatedModel: {
      type: String,
      enum: ['Donation', 'Request', 'Pickup', 'User', null],
      default: null,
    },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
