import { Event } from '../models/Event.js';
import { Donation } from '../models/Donation.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { markExpiredDonations } from '../services/donationService.js';

export const listEvents = asyncHandler(async (req, res) => {
  await markExpiredDonations();

  const filter = {};
  if (req.user.role === 'donor' || req.query.mine === 'true') {
    filter.organizerId = req.user._id;
  }

  const events = await Event.find(filter)
    .populate('organizerId', 'name email organizationName phone donorType')
    .sort({ eventDate: -1 })
    .lean();

  const eventIds = events.map((e) => e._id);
  const donationStats = await Donation.aggregate([
    { $match: { eventId: { $in: eventIds } } },
    {
      $group: {
        _id: '$eventId',
        totalDonations: { $sum: 1 },
        activeDonations: {
          $sum: {
            $cond: [{ $in: ['$status', ['available', 'requested', 'approved', 'collected']] }, 1, 0],
          },
        },
        completedDonations: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
        },
        expiredDonations: {
          $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] },
        },
        totalServingsPosted: { $sum: '$quantity' },
      },
    },
  ]);

  const statsMap = new Map(donationStats.map((s) => [String(s._id), s]));
  const enriched = events.map((e) => ({
    ...e,
    stats: statsMap.get(String(e._id)) || {
      totalDonations: 0,
      activeDonations: 0,
      completedDonations: 0,
      expiredDonations: 0,
      totalServingsPosted: 0,
    },
  }));

  res.json({ success: true, data: { events: enriched } });
});

export const createEvent = asyncHandler(async (req, res) => {
  const { title, description, eventDate, location, expectedAttendees } = req.body;

  const event = await Event.create({
    title,
    description,
    organizerId: req.user._id,
    eventDate: new Date(eventDate),
    location,
    expectedAttendees,
  });

  res.status(201).json({
    success: true,
    message: 'Event created successfully.',
    data: { event },
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found.', 404);

  if (req.user.role !== 'admin' && String(event.organizerId) !== String(req.user._id)) {
    throw new AppError('You can only update your own events.', 403);
  }

  const { title, description, eventDate, location, expectedAttendees } = req.body;
  if (title !== undefined) event.title = title;
  if (description !== undefined) event.description = description;
  if (eventDate !== undefined) event.eventDate = new Date(eventDate);
  if (location !== undefined) event.location = location;
  if (expectedAttendees !== undefined) event.expectedAttendees = expectedAttendees;

  await event.save();
  res.json({ success: true, message: 'Event updated successfully.', data: { event } });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found.', 404);

  if (req.user.role !== 'admin' && String(event.organizerId) !== String(req.user._id)) {
    throw new AppError('You can only delete your own events.', 403);
  }

  const linkedDonations = await Donation.countDocuments({ eventId: event._id });
  if (linkedDonations > 0) {
    throw new AppError('Cannot delete an event that already has published donations.', 400);
  }

  await event.deleteOne();
  res.json({ success: true, message: 'Event deleted successfully.' });
});
