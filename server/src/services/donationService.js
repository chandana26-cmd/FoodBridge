import { Donation } from '../models/Donation.js';
import { Request } from '../models/Request.js';
import { Notification } from '../models/Notification.js';
import { createNotification } from './notificationService.js';
import { recordAudit } from './auditService.js';

export function pushHistory(doc, status, changedBy = null, note = '') {
  doc.statusHistory.push({
    status,
    changedBy,
    note,
    changedAt: new Date(),
  });
}

/**
 * Finds available/requested donations past their pickupDeadline,
 * keeps them visible as 'expired' (audit log), auto-rejects their
 * pending requests (criteria failed), notifies donor + NGOs, and logs an AuditLog.
 */
export async function markExpiredDonations() {
  const now = new Date();
  const expiredDonations = await Donation.find({
    status: { $in: ['available', 'requested'] },
    pickupDeadline: { $lt: now },
  });

  for (const donation of expiredDonations) {
    donation.status = 'expired';
    donation.approvedRequestId = null;
    pushHistory(
      donation,
      'expired',
      null,
      'Pickup deadline passed without an approved pickup'
    );
    await donation.save();

    await recordAudit({
      actorRole: 'system',
      action: 'DONATION_EXPIRED',
      targetModel: 'Donation',
      targetId: donation._id,
      summary: `Donation "${donation.foodName}" expired past pickup deadline`,
      metadata: { pickupDeadline: donation.pickupDeadline, quantity: donation.quantity },
    });

    await createNotification({
      userId: donation.donorId,
      type: 'donation_expired',
      title: 'Donation Expired',
      message: `"${donation.foodName}" passed its pickup deadline and is now logged as expired.`,
      relatedModel: 'Donation',
      relatedId: donation._id,
    });

    const pendingRequests = await Request.find({
      donationId: donation._id,
      status: 'pending',
    });

    for (const reqDoc of pendingRequests) {
      reqDoc.status = 'rejected';
      reqDoc.autoRejected = true;
      reqDoc.rejectionReason = 'Criteria failed: pickup deadline has passed';
      pushHistory(reqDoc, 'rejected', null, reqDoc.rejectionReason);
      await reqDoc.save();

      await createNotification({
        userId: reqDoc.ngoId,
        type: 'request_rejected',
        title: 'Request Auto-Rejected (Expired)',
        message: `Your request for "${donation.foodName}" was auto-rejected because the pickup deadline passed.`,
        relatedModel: 'Request',
        relatedId: reqDoc._id,
      });
    }
  }

  return expiredDonations.length;
}

/**
 * Case 2 Status Sync:
 * Recalculates donation.status from all of its requests + pickupDeadline.
 * completed > collected > approved > (expired if past deadline) > requested > available.
 */
export async function syncDonationStatus(donationId, actorId = null, note = '') {
  const donation = await Donation.findById(donationId);
  if (!donation) return null;

  if (['completed', 'cancelled'].includes(donation.status)) {
    return donation;
  }

  const requests = await Request.find({ donationId: donation._id });
  const completedReq = requests.find((r) => r.status === 'completed');
  const collectedReq = requests.find((r) => r.status === 'collected');
  const approvedReq = requests.find((r) => r.status === 'approved');
  const hasPending = requests.some((r) => r.status === 'pending');

  let nextStatus = 'available';
  let nextApprovedRequestId = null;
  let syncNote = note;

  if (completedReq) {
    nextStatus = 'completed';
    nextApprovedRequestId = completedReq._id;
    syncNote = syncNote || 'Handover confirmed and donation completed';
  } else if (collectedReq) {
    nextStatus = 'collected';
    nextApprovedRequestId = collectedReq._id;
    syncNote = syncNote || 'Food collected by NGO';
  } else if (approvedReq) {
    nextStatus = 'approved';
    nextApprovedRequestId = approvedReq._id;
    syncNote = syncNote || 'NGO request approved';
  } else if (new Date(donation.pickupDeadline) < new Date()) {
    nextStatus = 'expired';
    nextApprovedRequestId = null;
    syncNote = syncNote || 'Pickup deadline passed';
  } else if (hasPending) {
    nextStatus = 'requested';
    nextApprovedRequestId = null;
    syncNote = syncNote || 'Pending NGO request(s) active';
  } else {
    nextStatus = 'available';
    nextApprovedRequestId = null;
    syncNote = syncNote || 'No active requests; returned to available';
  }

  const statusChanged = donation.status !== nextStatus;
  const approvedChanged =
    String(donation.approvedRequestId || '') !== String(nextApprovedRequestId || '');

  donation.status = nextStatus;
  donation.approvedRequestId = nextApprovedRequestId;

  if (statusChanged) {
    pushHistory(donation, nextStatus, actorId, syncNote);
  }

  if (statusChanged || approvedChanged) {
    await donation.save();
  }

  if (nextStatus === 'expired') {
    const pendingRequests = requests.filter((r) => r.status === 'pending');
    for (const reqDoc of pendingRequests) {
      reqDoc.status = 'rejected';
      reqDoc.autoRejected = true;
      reqDoc.rejectionReason = 'Criteria failed: pickup deadline has passed';
      pushHistory(reqDoc, 'rejected', actorId, reqDoc.rejectionReason);
      await reqDoc.save();
    }
  }

  return donation;
}

export async function autoRejectRemainingRequests(
  donationId,
  statusesToReject,
  reason,
  actorId = null
) {
  const requests = await Request.find({
    donationId,
    status: { $in: statusesToReject },
  });

  for (const reqDoc of requests) {
    reqDoc.status = 'rejected';
    reqDoc.autoRejected = true;
    reqDoc.rejectionReason = reason;
    pushHistory(reqDoc, 'rejected', actorId, reason);
    await reqDoc.save();

    await createNotification({
      userId: reqDoc.ngoId,
      type: 'request_rejected',
      title: 'Request Auto-Rejected',
      message: reason,
      relatedModel: 'Request',
      relatedId: reqDoc._id,
    });
  }

  return requests.length;
}

/**
 * Generates non-duplicating expiry_alert notifications for active donations
 * whose pickupDeadline falls within the next `windowMinutes` (default: 2 hours).
 */
export async function checkExpiringSoonAlerts(windowMinutes = 120) {
  const now = new Date();
  const threshold = new Date(now.getTime() + windowMinutes * 60 * 1000);

  const soonExpiring = await Donation.find({
    status: { $in: ['available', 'requested'] },
    pickupDeadline: { $gt: now, $lte: threshold },
  });

  let createdCount = 0;

  for (const donation of soonExpiring) {
    // Prevent duplicate alerts for the same donation
    const alreadyAlerted = await Notification.exists({
      userId: donation.donorId,
      type: 'expiry_alert',
      relatedModel: 'Donation',
      relatedId: donation._id,
    });

    if (alreadyAlerted) continue;

    const minsLeft = Math.max(
      1,
      Math.round((new Date(donation.pickupDeadline).getTime() - now.getTime()) / 60000)
    );

    await createNotification({
      userId: donation.donorId,
      type: 'expiry_alert',
      title: 'Donation Expiring Soon',
      message: `"${donation.foodName}" has ~${minsLeft} min left before its pickup deadline.`,
      relatedModel: 'Donation',
      relatedId: donation._id,
    });
    createdCount += 1;
  }

  return createdCount;
}
