import { Donation } from '../models/Donation.js';
import { Event } from '../models/Event.js';
import { Request } from '../models/Request.js';
import { Pickup } from '../models/Pickup.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  autoRejectRemainingRequests,
  markExpiredDonations,
  pushHistory,
} from '../services/donationService.js';
import { recordAudit } from '../services/auditService.js';

export const listDonations = asyncHandler(async (req, res) => {
  await markExpiredDonations();

  const { status, foodType, city, search, eventId, mine } = req.query;
  const filter = {};

  if (req.user.role === 'donor' && mine !== 'false') {
    filter.donorId = req.user._id;
  }
  if (status && status !== 'all') {
    filter.status =
      status === 'active'
        ? { $in: ['available', 'requested', 'approved', 'collected'] }
        : status;
  }
  if (foodType && foodType !== 'all') {
    filter.foodType = foodType;
  }
  if (city && city.trim()) {
    filter.city = new RegExp(city.trim(), 'i');
  }
  if (eventId) {
    filter.eventId = eventId;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { foodName: regex },
      { location: regex },
      { city: regex },
      { area: regex },
      { description: regex },
    ];
  }

  const donations = await Donation.find(filter)
    .populate('eventId', 'title eventDate location')
    .populate('donorId', 'name organizationName email phone donorType')
    .sort({ createdAt: -1 })
    .lean();

  const donationIds = donations.map((d) => d._id);
  const requestCounts = await Request.aggregate([
    { $match: { donationId: { $in: donationIds } } },
    {
      $group: {
        _id: '$donationId',
        totalRequests: { $sum: 1 },
        pendingRequests: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
        },
      },
    },
  ]);

  const countMap = new Map(requestCounts.map((r) => [String(r._id), r]));

  let myRequestMap = new Map();
  if (req.user.role === 'ngo') {
    const myReqs = await Request.find({
      donationId: { $in: donationIds },
      ngoId: req.user._id,
    })
      .select('donationId status requestedQuantity rejectionReason autoRejected')
      .lean();
    myRequestMap = new Map(myReqs.map((r) => [String(r.donationId), r]));
  }

  const now = new Date();
  const enriched = donations.map((d) => ({
    ...d,
    isPastDeadline: new Date(d.pickupDeadline) < now,
    requestSummary: countMap.get(String(d._id)) || {
      totalRequests: 0,
      pendingRequests: 0,
    },
    ...(req.user.role === 'ngo' ? { myRequest: myRequestMap.get(String(d._id)) || null } : {}),
  }));

  res.json({ success: true, data: { donations: enriched } });
});

export const getDonationById = asyncHandler(async (req, res) => {
  await markExpiredDonations();

  const donation = await Donation.findById(req.params.id)
    .populate('eventId', 'title description eventDate location expectedAttendees')
    .populate('donorId', 'name organizationName email phone address donorType')
    .populate('statusHistory.changedBy', 'name role')
    .lean();

  if (!donation) throw new AppError('Donation not found.', 404);

  let requests = [];
  let pickup = null;
  if (
    req.user.role === 'admin' ||
    String(donation.donorId._id) === String(req.user._id)
  ) {
    requests = await Request.find({ donationId: donation._id })
      .populate('ngoId', 'name organizationName email phone address ngoVerification')
      .sort({ createdAt: -1 })
      .lean();
    pickup = await Pickup.findOne({ donationId: donation._id }).lean();
  } else if (req.user.role === 'ngo') {
    requests = await Request.find({
      donationId: donation._id,
      ngoId: req.user._id,
    })
      .populate('ngoId', 'name organizationName email phone')
      .sort({ createdAt: -1 })
      .lean();
    pickup = await Pickup.findOne({
      donationId: donation._id,
      ngoId: req.user._id,
    }).lean();
  }

  res.json({
    success: true,
    data: {
      donation: {
        ...donation,
        isPastDeadline: new Date(donation.pickupDeadline) < new Date(),
      },
      requests,
      pickup,
    },
  });
});

export const createDonation = asyncHandler(async (req, res) => {
  const {
    eventId,
    foodName,
    description,
    foodType,
    quantity,
    unit,
    imageUrl,
    preparedAt,
    pickupDeadline,
    location,
    city,
    area,
    pickupInstructions,
    storageInstructions,
    allergens,
    bestBefore,
    handlingNotes,
    donorConfirmedFresh,
  } = req.body;

  // Event linking is optional! Validate ownership only if an eventId was provided.
  let linkedEventId = null;
  if (eventId) {
    const event = await Event.findById(eventId);
    if (!event) throw new AppError('Referenced event not found.', 404);
    if (req.user.role !== 'admin' && String(event.organizerId) !== String(req.user._id)) {
      throw new AppError('You can only link donations to your own events.', 403);
    }
    linkedEventId = event._id;
  }

  const preparedDate = new Date(preparedAt);
  const deadlineDate = new Date(pickupDeadline);

  if (deadlineDate <= preparedDate) {
    throw new AppError('Pickup deadline must be after the preparation time.', 400);
  }
  if (deadlineDate <= new Date()) {
    throw new AppError('Pickup deadline must be in the future.', 400);
  }

  const donation = await Donation.create({
    eventId: linkedEventId,
    donorId: req.user._id,
    foodName,
    description,
    foodType,
    quantity,
    unit,
    imageUrl,
    preparedAt: preparedDate,
    pickupDeadline: deadlineDate,
    location,
    city: city || req.user.location?.city || '',
    area: area || req.user.location?.area || '',
    pickupInstructions,
    foodSafety: {
      storageInstructions,
      allergens: allergens || 'None specified',
      bestBefore: bestBefore ? new Date(bestBefore) : deadlineDate,
      handlingNotes,
      donorConfirmedFresh,
    },
    status: 'available',
    statusHistory: [
      {
        status: 'available',
        changedBy: req.user._id,
        note: linkedEventId
          ? 'Donation published (linked to event)'
          : 'Donation published (direct surplus donation)',
        changedAt: new Date(),
      },
    ],
  });

  const populated = await Donation.findById(donation._id)
    .populate('eventId', 'title eventDate location')
    .populate('donorId', 'name organizationName email donorType');

  res.status(201).json({
    success: true,
    message: 'Donation published successfully.',
    data: { donation: populated },
  });
});

export const updateDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) throw new AppError('Donation not found.', 404);

  if (req.user.role !== 'admin' && String(donation.donorId) !== String(req.user._id)) {
    throw new AppError('You can only update your own donations.', 403);
  }
  if (['completed', 'cancelled', 'collected'].includes(donation.status)) {
    throw new AppError(`Donations with status "${donation.status}" cannot be edited.`, 400);
  }

  const directFields = [
    'foodName',
    'description',
    'foodType',
    'quantity',
    'unit',
    'imageUrl',
    'location',
    'city',
    'area',
    'pickupInstructions',
  ];
  for (const field of directFields) {
    if (req.body[field] !== undefined) donation[field] = req.body[field];
  }
  if (req.body.preparedAt !== undefined) donation.preparedAt = new Date(req.body.preparedAt);
  if (req.body.pickupDeadline !== undefined) {
    donation.pickupDeadline = new Date(req.body.pickupDeadline);
  }
  if (req.body.storageInstructions !== undefined) {
    donation.foodSafety.storageInstructions = req.body.storageInstructions;
  }
  if (req.body.allergens !== undefined) donation.foodSafety.allergens = req.body.allergens;
  if (req.body.handlingNotes !== undefined) {
    donation.foodSafety.handlingNotes = req.body.handlingNotes;
  }
  if (req.body.bestBefore !== undefined) {
    donation.foodSafety.bestBefore = req.body.bestBefore ? new Date(req.body.bestBefore) : null;
  }

  if (donation.pickupDeadline <= donation.preparedAt) {
    throw new AppError('Pickup deadline must be after the preparation time.', 400);
  }

  await donation.save();
  res.json({ success: true, message: 'Donation updated successfully.', data: { donation } });
});

export const cancelDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) throw new AppError('Donation not found.', 404);

  if (req.user.role !== 'admin' && String(donation.donorId) !== String(req.user._id)) {
    throw new AppError('You can only cancel your own donations.', 403);
  }
  if (['completed', 'collected', 'cancelled'].includes(donation.status)) {
    throw new AppError(`Cannot cancel a donation that is already "${donation.status}".`, 400);
  }

  const reason = req.body.reason || 'Donation was cancelled by donor';
  donation.status = 'cancelled';
  donation.approvedRequestId = null;
  pushHistory(donation, 'cancelled', req.user._id, reason);
  await donation.save();

  const rejectedCount = await autoRejectRemainingRequests(
    donation._id,
    ['pending', 'approved'],
    `Criteria failed: ${reason}`,
    req.user._id
  );

  await recordAudit({
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'DONATION_CANCELLED',
    targetModel: 'Donation',
    targetId: donation._id,
    summary: `Donation "${donation.foodName}" cancelled (${rejectedCount} request(s) auto-rejected)`,
    metadata: { reason, autoRejectedCount: rejectedCount },
  });

  res.json({
    success: true,
    message:
      rejectedCount > 0
        ? `Donation cancelled. ${rejectedCount} active request(s) auto-rejected.`
        : 'Donation cancelled successfully.',
    data: { donation, autoRejectedCount: rejectedCount },
  });
});
