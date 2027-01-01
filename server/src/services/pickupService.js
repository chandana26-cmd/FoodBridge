import { Donation } from '../models/Donation.js';
import { Pickup } from '../models/Pickup.js';
import { Request } from '../models/Request.js';
import { AppError } from '../utils/errors.js';
import { createNotification } from './notificationService.js';
import { recordAudit } from './auditService.js';
import {
  autoRejectRemainingRequests,
  pushHistory,
  syncDonationStatus,
} from './donationService.js';

/**
 * Schedules pickup details for an approved request (Phase 6 lifecycle).
 */
export async function schedulePickupForRequest({
  requestId,
  actor,
  scheduledPickupTime,
  pickupLocation,
  contactName = '',
  contactPhone = '',
  vehicleInfo = '',
}) {
  const reqDoc = await Request.findById(requestId);
  if (!reqDoc) throw new AppError('Request not found.', 404);

  const isParty =
    actor.role === 'admin' ||
    String(reqDoc.ngoId) === String(actor._id) ||
    String(reqDoc.donorId) === String(actor._id);
  if (!isParty) {
    throw new AppError('You are not authorized to schedule this pickup.', 403);
  }
  if (reqDoc.status !== 'approved') {
    throw new AppError(
      `Pickup can only be scheduled for approved requests (current: "${reqDoc.status}").`,
      400
    );
  }

  const donation = await Donation.findById(reqDoc.donationId);
  if (!donation) throw new AppError('Donation not found.', 404);

  const scheduledDate = new Date(scheduledPickupTime);
  if (scheduledDate > new Date(donation.pickupDeadline)) {
    throw new AppError('Scheduled pickup time must be before the pickup deadline.', 400);
  }

  let pickup = await Pickup.findOne({ requestId: reqDoc._id });
  if (pickup) {
    pickup.scheduledPickupTime = scheduledDate;
    pickup.pickupLocation = pickupLocation?.trim() || pickup.pickupLocation;
    pickup.contactName = contactName || pickup.contactName;
    pickup.contactPhone = contactPhone || pickup.contactPhone;
    pickup.vehicleInfo = vehicleInfo || pickup.vehicleInfo;
    pushHistory(pickup, pickup.status, actor._id, 'Pickup schedule updated');
    await pickup.save();
  } else {
    pickup = await Pickup.create({
      donationId: donation._id,
      requestId: reqDoc._id,
      donorId: reqDoc.donorId,
      ngoId: reqDoc.ngoId,
      scheduledPickupTime: scheduledDate,
      pickupLocation: pickupLocation?.trim() || donation.location,
      contactName: contactName || actor.name,
      contactPhone: contactPhone || actor.phone || '',
      vehicleInfo,
      status: 'scheduled',
      statusHistory: [
        {
          status: 'scheduled',
          changedBy: actor._id,
          note: `Pickup scheduled for ${scheduledDate.toISOString()}`,
          changedAt: new Date(),
        },
      ],
    });
  }

  const notifyUserId =
    String(actor._id) === String(reqDoc.ngoId) ? reqDoc.donorId : reqDoc.ngoId;
  await createNotification({
    userId: notifyUserId,
    type: 'pickup_scheduled',
    title: 'Pickup Scheduled',
    message: `Pickup for "${donation.foodName}" is scheduled for ${scheduledDate.toLocaleString('en-IN')}.`,
    relatedModel: 'Pickup',
    relatedId: pickup._id,
  });

  return pickup;
}

/**
 * Transitions pickup -> collected, request -> collected, donation -> collected.
 */
export async function markPickupCollected(pickup, actor) {
  if (actor.role !== 'admin' && String(pickup.ngoId) !== String(actor._id)) {
    throw new AppError('Only the assigned NGO can mark pickup as collected.', 403);
  }
  if (pickup.status !== 'scheduled') {
    throw new AppError(`Cannot mark collected from status "${pickup.status}".`, 400);
  }

  pickup.status = 'collected';
  pickup.collectedAt = new Date();
  pushHistory(pickup, 'collected', actor._id, 'NGO confirmed food collection');
  await pickup.save();

  const reqDoc = await Request.findById(pickup.requestId);
  if (reqDoc && reqDoc.status === 'approved') {
    reqDoc.status = 'collected';
    reqDoc.collectedAt = pickup.collectedAt;
    pushHistory(reqDoc, 'collected', actor._id, 'Collected via Pickup record');
    await reqDoc.save();
  }

  await syncDonationStatus(pickup.donationId, actor._id, 'Food collected by NGO');

  await createNotification({
    userId: pickup.donorId,
    type: 'pickup_collected',
    title: 'Food Collected by NGO',
    message: 'Please confirm handover completion to record this donation in impact metrics.',
    relatedModel: 'Pickup',
    relatedId: pickup._id,
  });

  return pickup;
}

/**
 * Transitions pickup -> handed_over, request -> completed, donation -> completed,
 * and auto-rejects any remaining pending requests because the food is now gone.
 */
export async function confirmPickupHandover(pickup, actor) {
  if (actor.role !== 'admin' && String(pickup.donorId) !== String(actor._id)) {
    throw new AppError('Only the donor can confirm handover.', 403);
  }
  if (pickup.status !== 'collected') {
    throw new AppError(
      `NGO must confirm collection before handover (current: "${pickup.status}").`,
      400
    );
  }

  const now = new Date();
  pickup.status = 'handed_over';
  pickup.handoverConfirmedAt = now;
  pushHistory(pickup, 'handed_over', actor._id, 'Donor confirmed food handover');
  await pickup.save();

  const reqDoc = await Request.findById(pickup.requestId);
  if (reqDoc && reqDoc.status === 'collected') {
    reqDoc.status = 'completed';
    reqDoc.completedAt = now;
    pushHistory(reqDoc, 'completed', actor._id, 'Handover confirmed; counted in impact');
    await reqDoc.save();
  }

  await syncDonationStatus(pickup.donationId, actor._id, 'Handover confirmed and completed');
  const autoRejectedCount = await autoRejectRemainingRequests(
    pickup.donationId,
    ['pending'],
    'Criteria failed: donation has already been completed',
    actor._id
  );

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'HANDOVER_COMPLETED',
    targetModel: 'Pickup',
    targetId: pickup._id,
    summary: `Handover confirmed for donation ${pickup.donationId}`,
    metadata: { requestId: pickup.requestId, autoRejectedCount },
  });

  await createNotification({
    userId: pickup.ngoId,
    type: 'handover_confirmed',
    title: 'Handover Confirmed!',
    message: 'You can now log distribution details once the meals reach beneficiaries.',
    relatedModel: 'Pickup',
    relatedId: pickup._id,
  });

  return { pickup, autoRejectedCount };
}

/**
 * Final community distribution confirmation by NGO (beneficiaries reached + notes).
 */
export async function confirmPickupDistribution(pickup, actor, { beneficiariesCount = 0, distributionNotes = '' }) {
  if (actor.role !== 'admin' && String(pickup.ngoId) !== String(actor._id)) {
    throw new AppError('Only the assigned NGO can confirm distribution.', 403);
  }
  if (pickup.status !== 'handed_over') {
    throw new AppError(
      `Handover must be confirmed before recording distribution (current: "${pickup.status}").`,
      400
    );
  }

  pickup.status = 'distributed';
  pickup.distributedAt = new Date();
  pickup.beneficiariesCount = Number(beneficiariesCount) || 0;
  pickup.distributionNotes = distributionNotes.trim();
  pushHistory(
    pickup,
    'distributed',
    actor._id,
    `Distributed to ${pickup.beneficiariesCount} beneficiaries`
  );
  await pickup.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'DISTRIBUTION_CONFIRMED',
    targetModel: 'Pickup',
    targetId: pickup._id,
    summary: `Confirmed distribution to ${pickup.beneficiariesCount} beneficiaries`,
  });

  await createNotification({
    userId: pickup.donorId,
    type: 'distribution_completed',
    title: 'Meals Distributed!',
    message: `The NGO confirmed your donated food reached ${pickup.beneficiariesCount} people.`,
    relatedModel: 'Pickup',
    relatedId: pickup._id,
  });

  return pickup;
}
