import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { createNotification } from '../services/notificationService.js';
import { listAuditLogs, recordAudit } from '../services/auditService.js';

export const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role && req.query.role !== 'all') {
    filter.role = req.query.role;
  }

  const users = await User.find(filter)
    .populate('ngoVerification.reviewedBy', 'name email')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { users: users.map((u) => u.toSafeObject()) },
  });
});

export const getNgoApplications = asyncHandler(async (req, res) => {
  const filter = { role: 'ngo' };
  if (req.query.status && req.query.status !== 'all') {
    filter['ngoVerification.status'] = req.query.status;
  }

  const [ngos, countsAgg] = await Promise.all([
    User.find(filter)
      .populate('ngoVerification.reviewedBy', 'name email')
      .sort({ 'ngoVerification.submittedAt': -1, createdAt: -1 }),
    User.aggregate([
      { $match: { role: 'ngo' } },
      { $group: { _id: '$ngoVerification.status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = { total: 0, pending: 0, verified: 0, rejected: 0 };
  for (const row of countsAgg) {
    if (row._id in counts) counts[row._id] = row.count;
    counts.total += row.count;
  }

  res.json({
    success: true,
    data: { counts, ngos: ngos.map((u) => u.toSafeObject()) },
  });
});

export const verifyNgo = asyncHandler(async (req, res) => {
  const { action, rejectionReason } = req.body;
  const ngo = await User.findById(req.params.id);

  if (!ngo || ngo.role !== 'ngo') {
    throw new AppError('NGO account not found.', 404);
  }

  if (action === 'approve') {
    ngo.ngoVerification.status = 'verified';
    ngo.ngoVerification.rejectionReason = null;
  } else {
    ngo.ngoVerification.status = 'rejected';
    ngo.ngoVerification.rejectionReason = rejectionReason;
  }

  ngo.ngoVerification.reviewedBy = req.user._id;
  ngo.ngoVerification.reviewedAt = new Date();
  await ngo.save();

  await recordAudit({
    actorId: req.user._id,
    actorRole: 'admin',
    action: action === 'approve' ? 'NGO_VERIFIED' : 'NGO_REJECTED',
    targetModel: 'User',
    targetId: ngo._id,
    summary:
      action === 'approve'
        ? `Admin verified NGO "${ngo.organizationName || ngo.name}"`
        : `Admin rejected NGO "${ngo.organizationName || ngo.name}"`,
    metadata: { rejectionReason: rejectionReason || null },
  });

  await createNotification({
    userId: ngo._id,
    type: action === 'approve' ? 'ngo_verified' : 'ngo_rejected',
    title: action === 'approve' ? 'NGO Verification Approved!' : 'NGO Verification Rejected',
    message:
      action === 'approve'
        ? 'Your NGO is now verified. You can request available food donations.'
        : `Reason: ${rejectionReason}`,
    relatedModel: 'User',
    relatedId: ngo._id,
  });

  const updated = await User.findById(ngo._id).populate(
    'ngoVerification.reviewedBy',
    'name email'
  );

  res.json({
    success: true,
    message:
      action === 'approve'
        ? `${ngo.organizationName || ngo.name} has been verified.`
        : `${ngo.organizationName || ngo.name} application was rejected.`,
    data: { ngo: updated.toSafeObject() },
  });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await listAuditLogs({
    limit: Math.min(Number(req.query.limit) || 50, 200),
    action: req.query.action,
    targetModel: req.query.targetModel,
  });
  res.json({ success: true, data: { logs } });
});
