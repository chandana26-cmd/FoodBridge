import { Notification } from '../models/Notification.js';

/**
 * Centralized notification helper. Keeping this in a service layer lets us
 * add email/SMS delivery later without touching controllers.
 */
export async function createNotification({
  userId,
  type,
  title,
  message,
  relatedModel = null,
  relatedId = null,
}) {
  if (!userId) return null;
  return Notification.create({
    userId,
    type,
    title,
    message,
    relatedModel,
    relatedId,
  });
}

export async function listUserNotifications(userId, { unreadOnly = false, limit = 40 } = {}) {
  const filter = { userId };
  if (unreadOnly) filter.isRead = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
}

export async function markNotificationRead(notificationId, userId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return result.modifiedCount;
}
