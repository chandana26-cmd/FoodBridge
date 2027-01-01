import { Donation } from '../models/Donation.js';
import { Request } from '../models/Request.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  autoRejectRemainingRequests,
  markExpiredDonations,
  pushHistory,
  syncDonationStatus,
} from '../services/donationService.js';
import { createNotification } from '../services/notificationService.js';
import { recordAudit } from '../services/auditService.js';

export const listRequests = asyncHandler(async (req, res) => {
  await markExpiredDonations();

  const filter = {};
  if (req.user.role === 'ngo') {
    filter.ngoId = req.user._id;
  } else if (req.user.role === 'donor') {
    filter.donorId = req.user._id;
  }

  if (req.query.status && req.query.status !== 'all') {
    filter.status = req.query.status;
  }
  if (req.query.donationId) {
    filter.donationId = req.query.donationId;
  }

  const requests = await Request.find(filter)
    .populate({
      path: 'donationId',
      select:
        'foodName foodType quantity unit status pickupDeadline location city pickupInstructions foodSafety eventId',
      populate: { path: 'eventId', select: 'title eventDate' },
    })
    .populate('ngoId', 'name organizationName email phone address ngoVerification')
    .populate('donorId', 'name organizationName email phone donorType')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: { requests } });
});

export const createRequest = asyncHandler(async (req, res) => {
  await markExpiredDonations();

  const { donationId, requestedQuantity, note } = req.body;

  const donation = await Donation.findById(donationId);
  if (!donation) throw new AppError('Donation not found.', 404);

  if (new Date(donation.pickupDeadline) < new Date()) {
    await syncDonationStatus(donation._id, req.user._id, 'Pickup deadline passed');
    throw new AppError('This donation has expired and can no longer be requested.', 400);
  }

  if (!['available', 'requested', 'approved'].includes(donation.status)) {
    throw new AppError(
      `This donation is currently "${donation.status}" and is not accepting requests.`,
      400
    );
  }

  if (requestedQuantity > donation.quantity) {
    throw new AppError(
      `Requested quantity (${requestedQuantity}) exceeds available quantity (${donation.quantity} ${donation.unit}).`,
      400
    );
  }

  const existingActive = await Request.findOne({
    donationId: donation._id,
    ngoId: req.user._id,
    status: { $in: ['pending', 'approved', 'collected'] },
  });

  if (existingActive) {
    throw new AppError(
      `You already have an active (${existingActive.status}) request for this donation.`,
      409
    );
  }

  const requestDoc = await Request.create({
    donationId: donation._id,
    ngoId: req.user._id,
    donorId: donation.donorId,
    requestedQuantity,
    note,
    status: 'pending',
    statusHistory: [
      {
        status: 'pending',
        changedBy: req.user._id,
        note: `Requested ${requestedQuantity} ${donation.unit}`,
        changedAt: new Date(),
      },
    ],
  });

  await syncDonationStatus(donation._id, req.user._id, 'New NGO request received');

  await createNotification({
    userId: donation.donorId,
    type: 'request_received',
    title: 'New NGO Request',
    message: `${req.user.organizationName || req.user.name} requested ${requestedQuantity} ${donation.unit} of "${donation.foodName}".`,
    relatedModel: 'Request',
    relatedId: requestDoc._id,
  });

  const populated = await Request.findById(requestDoc._id)
    .populate('donationId', 'foodName quantity unit status pickupDeadline location')
    .populate('ngoId', 'name organizationName email');

  res.status(201).json({
    success: true,
    message:
      donation.status === 'approved'
        ? 'Backup request submitted. It remains pending in case the approved pickup is cancelled.'
        : 'Food request submitted successfully.',
    data: { request: populated },
  });
});

export const approveRequest = asyncHandler(async (req, res) => {
  const requestDoc = await Request.findById(req.params.id);
  if (!requestDoc) throw new AppError('Request not found.', 404);

  if (req.user.role !== 'admin' && String(requestDoc.donorId) !== String(req.user._id)) {
    throw new AppError('You can only approve requests for your own donations.', 403);
  }
  if (requestDoc.status !== 'pending') {
    throw new AppError(
      `Only pending requests can be approved. Current status: "${requestDoc.status}".`,
      400
    );
  }

  const donation = await Donation.findById(requestDoc.donationId);
  if (!donation) throw new AppError('Associated donation not found.', 404);

  const failAndAutoReject = async (reason) => {
    requestDoc.status = 'rejected';
    requestDoc.autoRejected = true;
    requestDoc.rejectionReason = reason;
    pushHistory(requestDoc, 'rejected', req.user._id, reason);
    await requestDoc.save();
    await syncDonationStatus(donation._id, req.user._id, reason);
    await createNotification({
      userId: requestDoc.ngoId,
      type: 'request_rejected',
      title: 'Request Auto-Rejected',
      message: reason,
      relatedModel: 'Request',
      relatedId: requestDoc._id,
    });
    return res.status(400).json({
      success: false,
      autoRejected: true,
      message: `${reason} This request has been auto-rejected.`,
      data: { request: requestDoc },
    });
  };

  if (donation.status === 'cancelled' || donation.status === 'completed') {
    return failAndAutoReject(`Criteria failed: donation is already ${donation.status}.`);
  }
  if (new Date(donation.pickupDeadline) < new Date() || donation.status === 'expired') {
    return failAndAutoReject('Criteria failed: pickup deadline has passed.');
  }

  const ngo = await User.findById(requestDoc.ngoId);
  if (!ngo || ngo.ngoVerification?.status !== 'verified') {
    return failAndAutoReject('Criteria failed: NGO is no longer verified.');
  }
  if (requestDoc.requestedQuantity > donation.quantity) {
    return failAndAutoReject(
      `Criteria failed: requested quantity (${requestDoc.requestedQuantity}) exceeds donation quantity (${donation.quantity}).`
    );
  }

  const activeApproved = await Request.findOne({
    donationId: donation._id,
    _id: { $ne: requestDoc._id },
    status: { $in: ['approved', 'collected'] },
  });

  if (activeApproved) {
    throw new AppError(
      'Another NGO request is already approved for this donation. This request stays pending as a backup.',
      409
    );
  }

  requestDoc.status = 'approved';
  requestDoc.approvedAt = new Date();
  requestDoc.rejectionReason = null;
  requestDoc.autoRejected = false;
  pushHistory(requestDoc, 'approved', req.user._id, 'Approved by donor; pickup details unlocked');
  await requestDoc.save();

  await syncDonationStatus(donation._id, req.user._id, 'Request approved for pickup');

  await createNotification({
    userId: requestDoc.ngoId,
    type: 'request_approved',
    title: 'Request Approved!',
    message: `Your request for "${donation.foodName}" was approved. Please schedule pickup before the deadline.`,
    relatedModel: 'Request',
    relatedId: requestDoc._id,
  });

  res.json({
    success: true,
    message:
      'Request approved! Other pending requests remain pending as backups unless criteria fail.',
    data: { request: requestDoc },
  });
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const requestDoc = await Request.findById(req.params.id);
  if (!requestDoc) throw new AppError('Request not found.', 404);

  if (req.user.role !== 'admin' && String(requestDoc.donorId) !== String(req.user._id)) {
    throw new AppError('You can only reject requests for your own donations.', 403);
  }
  if (!['pending', 'approved'].includes(requestDoc.status)) {
    throw new AppError(
      `Requests with status "${requestDoc.status}" cannot be rejected.`,
      400
    );
  }

  const reason = req.body.reason || 'Rejected by donor';
  requestDoc.status = 'rejected';
  requestDoc.autoRejected = false;
  requestDoc.rejectionReason = reason;
  pushHistory(requestDoc, 'rejected', req.user._id, reason);
  await requestDoc.save();

  const updatedDonation = await syncDonationStatus(
    requestDoc.donationId,
    req.user._id,
    'Request rejected; recalculated donation status'
  );

  await createNotification({
    userId: requestDoc.ngoId,
    type: 'request_rejected',
    title: 'Request Rejected',
    message: `Your request was rejected: ${reason}`,
    relatedModel: 'Request',
    relatedId: requestDoc._id,
  });

  res.json({
    success: true,
    message: `Request rejected. Donation status is now "${updatedDonation?.status}".`,
    data: { request: requestDoc, donationStatus: updatedDonation?.status },
  });
});

export const markCollected = asyncHandler(async (req, res) => {
  const requestDoc = await Request.findById(req.params.id);
  if (!requestDoc) throw new AppError('Request not found.', 404);

  if (req.user.role !== 'admin' && String(requestDoc.ngoId) !== String(req.user._id)) {
    throw new AppError('Only the assigned NGO can mark this request as collected.', 403);
  }
  if (requestDoc.status !== 'approved') {
    throw new AppError(
      `Only approved requests can be marked collected. Current status: "${requestDoc.status}".`,
      400
    );
  }

  requestDoc.status = 'collected';
  requestDoc.collectedAt = new Date();
  pushHistory(requestDoc, 'collected', req.user._id, 'NGO confirmed food pickup');
  await requestDoc.save();

  const updatedDonation = await syncDonationStatus(
    requestDoc.donationId,
    req.user._id,
    'Food collected by NGO; awaiting donor handover confirmation'
  );

  await createNotification({
    userId: requestDoc.donorId,
    type: 'pickup_collected',
    title: 'Food Collected by NGO',
    message: 'NGO marked the food as collected. Please confirm handover completion.',
    relatedModel: 'Request',
    relatedId: requestDoc._id,
  });

  res.json({
    success: true,
    message: 'Marked as collected. Awaiting donor handover confirmation.',
    data: { request: requestDoc, donationStatus: updatedDonation?.status },
  });
});

export const confirmComplete = asyncHandler(async (req, res) => {
  const requestDoc = await Request.findById(req.params.id);
  if (!requestDoc) throw new AppError('Request not found.', 404);

  if (req.user.role !== 'admin' && String(requestDoc.donorId) !== String(req.user._id)) {
    throw new AppError('Only the donor can confirm handover completion.', 403);
  }
  if (requestDoc.status !== 'collected') {
    throw new AppError(
      `Food must be marked collected by the NGO before completing handover. Current status: "${requestDoc.status}".`,
      400
    );
  }

  requestDoc.status = 'completed';
  requestDoc.completedAt = new Date();
  pushHistory(requestDoc, 'completed', req.user._id, 'Donor confirmed handover; counted in impact');
  await requestDoc.save();

  const updatedDonation = await syncDonationStatus(
    requestDoc.donationId,
    req.user._id,
    'Donation handover completed'
  );

  const autoRejectedCount = await autoRejectRemainingRequests(
    requestDoc.donationId,
    ['pending'],
    'Criteria failed: donation has already been completed',
    req.user._id
  );

  await recordAudit({
    actorId: req.user._id,
    actorRole: req.user.role,
    action: 'HANDOVER_COMPLETED',
    targetModel: 'Request',
    targetId: requestDoc._id,
    summary: `Handover completed for ${requestDoc.requestedQuantity} servings`,
    metadata: { donationId: requestDoc.donationId, autoRejectedCount },
  });

  res.json({
    success: true,
    message:
      autoRejectedCount > 0
        ? `Handover completed and counted toward impact! ${autoRejectedCount} remaining pending request(s) auto-rejected.`
        : 'Handover completed and counted toward impact!',
    data: {
      request: requestDoc,
      donationStatus: updatedDonation?.status,
      autoRejectedCount,
    },
  });
});

export const cancelRequest = asyncHandler(async (req, res) => {
  const requestDoc = await Request.findById(req.params.id);
  if (!requestDoc) throw new AppError('Request not found.', 404);

  if (req.user.role !== 'admin' && String(requestDoc.ngoId) !== String(req.user._id)) {
    throw new AppError('You can only cancel your own requests.', 403);
  }
  if (!['pending', 'approved'].includes(requestDoc.status)) {
    throw new AppError(`Cannot cancel a request with status "${requestDoc.status}".`, 400);
  }

  const reason = req.body.reason || 'Cancelled by NGO';
  requestDoc.status = 'cancelled';
  requestDoc.cancelledAt = new Date();
  pushHistory(requestDoc, 'cancelled', req.user._id, reason);
  await requestDoc.save();

  const updatedDonation = await syncDonationStatus(
    requestDoc.donationId,
    req.user._id,
    'NGO cancelled request; recalculated donation status'
  );

  res.json({
    success: true,
    message: `Request cancelled. Donation status is now "${updatedDonation?.status}".`,
    data: { request: requestDoc, donationStatus: updatedDonation?.status },
  });
});
