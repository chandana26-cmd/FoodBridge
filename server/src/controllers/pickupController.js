import { Pickup } from '../models/Pickup.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  confirmPickupDistribution,
  confirmPickupHandover,
  markPickupCollected,
  schedulePickupForRequest,
} from '../services/pickupService.js';

export const listPickups = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'ngo') filter.ngoId = req.user._id;
  else if (req.user.role === 'donor') filter.donorId = req.user._id;
  if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;

  const pickups = await Pickup.find(filter)
    .populate('donationId', 'foodName quantity unit pickupDeadline location status')
    .populate('requestId', 'requestedQuantity status')
    .populate('donorId', 'name organizationName phone email donorType')
    .populate('ngoId', 'name organizationName phone email')
    .sort({ scheduledPickupTime: 1 })
    .lean();

  res.json({ success: true, data: { pickups } });
});

export const schedulePickup = asyncHandler(async (req, res) => {
  const pickup = await schedulePickupForRequest({
    ...req.body,
    actor: req.user,
  });

  res.status(201).json({
    success: true,
    message: 'Pickup scheduled successfully.',
    data: { pickup },
  });
});

export const collected = asyncHandler(async (req, res) => {
  const pickup = await Pickup.findById(req.params.id);
  if (!pickup) throw new AppError('Pickup record not found.', 404);

  const updated = await markPickupCollected(pickup, req.user);
  res.json({
    success: true,
    message: 'Pickup marked as collected. Awaiting donor handover confirmation.',
    data: { pickup: updated },
  });
});

export const handover = asyncHandler(async (req, res) => {
  const pickup = await Pickup.findById(req.params.id);
  if (!pickup) throw new AppError('Pickup record not found.', 404);

  const result = await confirmPickupHandover(pickup, req.user);
  res.json({
    success: true,
    message: 'Handover confirmed and counted toward impact!',
    data: result,
  });
});

export const distribute = asyncHandler(async (req, res) => {
  const pickup = await Pickup.findById(req.params.id);
  if (!pickup) throw new AppError('Pickup record not found.', 404);

  const updated = await confirmPickupDistribution(pickup, req.user, req.body);
  res.json({
    success: true,
    message: 'Distribution confirmed. Thank you for closing the loop!',
    data: { pickup: updated },
  });
});
