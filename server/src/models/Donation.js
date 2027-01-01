import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const foodSafetySchema = new mongoose.Schema(
  {
    storageInstructions: { type: String, trim: true, default: '', maxlength: 300 },
    allergens: { type: String, trim: true, default: 'None specified', maxlength: 300 },
    bestBefore: { type: Date, default: null },
    handlingNotes: { type: String, trim: true, default: '', maxlength: 400 },
    // Donor confirms condition at posting; FoodBridge never auto-certifies food as safe.
    donorConfirmedFresh: { type: Boolean, default: true },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    // Optional: donors (restaurants, hotels, hostels, individuals) can donate without an event.
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
      index: true,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: 150,
    },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    foodType: {
      type: String,
      enum: ['vegetarian', 'non-vegetarian', 'vegan', 'mixed'],
      required: true,
      default: 'vegetarian',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    unit: { type: String, trim: true, default: 'servings', maxlength: 40 },
    imageUrl: { type: String, trim: true, default: '' },
    preparedAt: { type: Date, required: [true, 'Preparation time is required'] },
    pickupDeadline: {
      type: Date,
      required: [true, 'Pickup deadline is required'],
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
      maxlength: 200,
    },
    city: { type: String, trim: true, default: '', index: true },
    area: { type: String, trim: true, default: '' },
    pickupInstructions: { type: String, trim: true, default: '', maxlength: 500 },
    foodSafety: { type: foodSafetySchema, default: () => ({}) },
    status: {
      type: String,
      enum: [
        'available',
        'requested',
        'approved',
        'collected',
        'completed',
        'expired',
        'cancelled',
      ],
      default: 'available',
      index: true,
    },
    approvedRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Request',
      default: null,
    },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

donationSchema.index({ status: 1, pickupDeadline: 1 });
donationSchema.index({ city: 1, status: 1 });

export const Donation = mongoose.model('Donation', donationSchema);
