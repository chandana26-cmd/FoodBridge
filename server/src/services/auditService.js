import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({
  actorId = null,
  actorRole = 'system',
  action,
  targetModel,
  targetId,
  summary,
  metadata = {},
}) {
  if (!targetId) return null;
  return AuditLog.create({
    actorId,
    actorRole,
    action,
    targetModel,
    targetId,
    summary,
    metadata,
  });
}

export async function listAuditLogs({ limit = 50, action, targetModel } = {}) {
  const filter = {};
  if (action) filter.action = action;
  if (targetModel) filter.targetModel = targetModel;

  return AuditLog.find(filter)
    .populate('actorId', 'name email role organizationName')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}
