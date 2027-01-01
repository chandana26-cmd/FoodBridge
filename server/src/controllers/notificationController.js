import { AppError, asyncHandler } from '../utils/errors.js';
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js';
import { checkExpiringSoonAlerts } from '../services/donationService.js';

export const getNotifications = asyncHandler(async (req, res) => {
  // Keep expiry alerts fresh whenever users open their notification feed
  await checkExpiringSoonAlerts(120);
  const unreadOnly = req.query.unreadOnly === 'true';
  const data = await listUserNotifications(req.user._id, { unreadOnly });
  res.json({ success: true, data });
});

export const triggerExpiryCheck = asyncHandler(async (req, res) => {
  const windowMinutes = Math.min(Math.max(Number(req.body?.windowMinutes) || 120, 5), 1440);
  const alertsCreated = await checkExpiringSoonAlerts(windowMinutes);
  res.json({
    success: true,
    message: `Expiry alert check complete. ${alertsCreated} new alert(s) created.`,
    data: { alertsCreated, windowMinutes },
  });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.params.id, req.user._id);
  if (!notification) throw new AppError('Notification not found.', 404);
  res.json({ success: true, data: { notification } });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const updatedCount = await markAllNotificationsRead(req.user._id);
  res.json({
    success: true,
    message: `${updatedCount} notification(s) marked as read.`,
    data: { updatedCount },
  });
});
