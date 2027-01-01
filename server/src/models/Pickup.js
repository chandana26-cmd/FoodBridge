import mongoose from 'mongoose';

const pickupHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

/**
 * Separates logistics (scheduling, collection, handover, distribution proof)
 * from the Request document so each collection stays focused and scalable.
 */
const pickupSchema = new mongoose.Schema(
  {
    donationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      required: true,
      index: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      required: true,
      unique: true,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    scheduledPickupTime: {
      type: Date,
      required: [true, 'Scheduled pickup time is required'],
    },
    pickupLocation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    contactName: { type: String, trim: true, default: '' },
    contactPhone: { type: String, trim: true, default: '' },
    vehicleInfo: { type: String, trim: true, default: '', maxlength: 150 },
    status: {
      type: String,
      enum: ['scheduled', 'collected', 'handed_over', 'distributed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    collectedAt: { type: Date, default: null },
    handoverConfirmedAt: { type: Date, default: null },
    distributedAt: { type: Date, default: null },
    beneficiariesCount: { type: Number, min: 0, default: 0 },
    distributionNotes: { type: String, trim: true, default: '', maxlength: 500 },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, trim: true, default: null },
    statusHistory: { type: [pickupHistorySchema], default: [] },
  },
  { timestamps: true }
);

pickupSchema.index({ ngoId: 1, status: 1 });
pickupSchema.index({ donorId: 1, status: 1 });

export const Pickup = mongoose.model('Pickup', pickupSchema);
