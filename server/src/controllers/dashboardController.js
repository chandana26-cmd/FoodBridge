import { Donation } from '../models/Donation.js';
import { Event } from '../models/Event.js';
import { Request } from '../models/Request.js';
import { User } from '../models/User.js';
import { Pickup } from '../models/Pickup.js';
import { asyncHandler } from '../utils/errors.js';
import { markExpiredDonations } from '../services/donationService.js';

export const getImpactDashboard = asyncHandler(async (req, res) => {
  await markExpiredDonations();

  const [
    totalDonations,
    statusBreakdownAgg,
    completedImpactAgg,
    distributedAgg,
    activeNgos,
    pendingNgos,
    rejectedNgos,
    totalNgos,
    activeEventsAgg,
    totalEvents,
    servingsByFoodTypeAgg,
    servingsOverTimeAgg,
    topNgosAgg,
    recentCompleted,
  ] = await Promise.all([
    Donation.countDocuments(),
    Donation.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, totalQuantity: { $sum: '$quantity' } } },
    ]),
    Request.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: null,
          completedRequests: { $sum: 1 },
          foodServingsDonated: { $sum: '$requestedQuantity' },
        },
      },
    ]),
    Pickup.aggregate([
      { $match: { status: 'distributed' } },
      {
        $group: {
          _id: null,
          distributedPickups: { $sum: 1 },
          beneficiariesReached: { $sum: '$beneficiariesCount' },
        },
      },
    ]),
    User.countDocuments({ role: 'ngo', 'ngoVerification.status': 'verified' }),
    User.countDocuments({ role: 'ngo', 'ngoVerification.status': 'pending' }),
    User.countDocuments({ role: 'ngo', 'ngoVerification.status': 'rejected' }),
    User.countDocuments({ role: 'ngo' }),
    Donation.distinct('eventId', {
      eventId: { $ne: null },
      status: { $in: ['available', 'requested', 'approved', 'collected'] },
    }),
    Event.countDocuments(),
    Request.aggregate([
      { $match: { status: 'completed' } },
      {
        $lookup: {
          from: 'donations',
          localField: 'donationId',
          foreignField: '_id',
          as: 'donation',
        },
      },
      { $unwind: '$donation' },
      {
        $group: {
          _id: '$donation.foodType',
          servings: { $sum: '$requestedQuantity' },
          count: { $sum: 1 },
        },
      },
      { $sort: { servings: -1 } },
    ]),
    Request.aggregate([
      { $match: { status: 'completed', completedAt: { $ne: null } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          servings: { $sum: '$requestedQuantity' },
          donations: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Request.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: '$ngoId',
          servings: { $sum: '$requestedQuantity' },
          completedPickups: { $sum: 1 },
        },
      },
      { $sort: { servings: -1 } },
      { $limit: 5 },
      {
        $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'ngo' },
      },
      { $unwind: '$ngo' },
      {
        $project: {
          _id: 0,
          ngoId: '$_id',
          name: { $ifNull: ['$ngo.organizationName', '$ngo.name'] },
          servings: 1,
          completedPickups: 1,
        },
      },
    ]),
    Request.find({ status: 'completed' })
      .populate('donationId', 'foodName foodType unit eventId location city')
      .populate('ngoId', 'name organizationName')
      .populate('donorId', 'name organizationName donorType')
      .sort({ completedAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const statusOrder = [
    'available',
    'requested',
    'approved',
    'collected',
    'completed',
    'expired',
    'cancelled',
  ];
  const statusMap = new Map(statusBreakdownAgg.map((s) => [s._id, s]));
  const statusBreakdown = statusOrder.map((status) => ({
    status,
    count: statusMap.get(status)?.count || 0,
    totalQuantity: statusMap.get(status)?.totalQuantity || 0,
  }));

  let roleSummary = null;
  if (req.user.role === 'donor') {
    const [myEvents, myDonations, myPendingReqs, myCompletedAgg] = await Promise.all([
      Event.countDocuments({ organizerId: req.user._id }),
      Donation.countDocuments({ donorId: req.user._id }),
      Request.countDocuments({ donorId: req.user._id, status: 'pending' }),
      Request.aggregate([
        { $match: { donorId: req.user._id, status: 'completed' } },
        { $group: { _id: null, servings: { $sum: '$requestedQuantity' } } },
      ]),
    ]);
    roleSummary = {
      myEvents,
      myDonations,
      myPendingRequests: myPendingReqs,
      myServingsDonated: myCompletedAgg[0]?.servings || 0,
    };
  } else if (req.user.role === 'ngo') {
    const [myTotalReqs, myPendingReqs, myApprovedReqs, myCompletedAgg] = await Promise.all([
      Request.countDocuments({ ngoId: req.user._id }),
      Request.countDocuments({ ngoId: req.user._id, status: 'pending' }),
      Request.countDocuments({ ngoId: req.user._id, status: 'approved' }),
      Request.aggregate([
        { $match: { ngoId: req.user._id, status: 'completed' } },
        { $group: { _id: null, servings: { $sum: '$requestedQuantity' }, count: { $sum: 1 } } },
      ]),
    ]);
    roleSummary = {
      myTotalRequests: myTotalReqs,
      myPendingRequests: myPendingReqs,
      myApprovedRequests: myApprovedReqs,
      myCompletedPickups: myCompletedAgg[0]?.count || 0,
      myServingsReceived: myCompletedAgg[0]?.servings || 0,
    };
  }

  res.json({
    success: true,
    data: {
      metrics: {
        totalDonations,
        completedDonations: statusMap.get('completed')?.count || 0,
        completedRequests: completedImpactAgg[0]?.completedRequests || 0,
        expiredDonations: statusMap.get('expired')?.count || 0,
        foodServingsDonated: completedImpactAgg[0]?.foodServingsDonated || 0,
        distributedPickups: distributedAgg[0]?.distributedPickups || 0,
        beneficiariesReached: distributedAgg[0]?.beneficiariesReached || 0,
        activeNgos,
        pendingNgos,
        rejectedNgos,
        totalNgos,
        activeEvents: activeEventsAgg.length,
        totalEvents,
      },
      statusBreakdown,
      servingsByFoodType: servingsByFoodTypeAgg.map((r) => ({
        foodType: r._id,
        servings: r.servings,
        count: r.count,
      })),
      servingsOverTime: servingsOverTimeAgg.map((r) => ({
        date: r._id,
        servings: r.servings,
        donations: r.donations,
      })),
      topNgos: topNgosAgg,
      recentCompleted,
      roleSummary,
    },
  });
});
