const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Provider = require('../models/Provider');
const ChargingPoint = require('../models/ChargingPoint');
const Booking = require('../models/Booking');
const ChargingSession = require('../models/ChargingSession');
const Complaint = require('../models/Complaint');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { docsDir } = require('../middleware/upload');

// GET /api/admin/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const [
    totalCustomers,
    totalProviders,
    pendingProviders,
    totalFacilities,
    verifiedFacilities,
    totalBookings,
    completedBookings,
    pendingBookings,
    openComplaints,
    revenueAgg,
    recentBookings,
    recentProviders,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Provider.countDocuments(),
    Provider.countDocuments({ verificationStatus: 'pending' }),
    ChargingPoint.countDocuments({ isActive: true }),
    ChargingPoint.countDocuments({ isActive: true, verificationStatus: 'verified' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'completed' }),
    Booking.countDocuments({ status: 'pending' }),
    Complaint.countDocuments({ status: { $in: ['open', 'in_review'] } }),
    ChargingSession.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: null,
          totalTransactionValue: { $sum: '$totalCost' },
          totalEnergyDeliveredKWh: { $sum: '$consumedUnits' },
        },
      },
    ]),
    Booking.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('customerId', 'name email')
      .populate('providerId', 'businessName')
      .populate('chargingPointId', 'facilityName city'),
    Provider.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('userId', 'name email phone'),
  ]);

  const paidBookingsAgg = await Booking.aggregate([
    { $match: { paymentStatus: 'paid' } },
    {
      $group: {
        _id: null,
        paidRevenue: { $sum: { $ifNull: ['$finalCost', '$estimatedCost'] } },
      },
    },
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalCustomers,
        totalProviders,
        pendingProviders,
        totalFacilities,
        verifiedFacilities,
        totalBookings,
        completedBookings,
        pendingBookings,
        openComplaints,
        totalTransactionValue: Math.round((revenueAgg[0]?.totalTransactionValue || 0) * 100) / 100,
        paidRevenue: Math.round((paidBookingsAgg[0]?.paidRevenue || 0) * 100) / 100,
        totalEnergyDeliveredKWh: Math.round((revenueAgg[0]?.totalEnergyDeliveredKWh || 0) * 100) / 100,
      },
      recentBookings,
      recentProviders,
    },
  });
});

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      users: users.map((u) => u.toSafeObject()),
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// PATCH /api/admin/users/:id/status
const updateUserStatus = asyncHandler(async (req, res, next) => {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    return next(new AppError('isActive boolean is required.', 400));
  }
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));
  if (user.role === 'admin' && String(user._id) === String(req.user._id)) {
    return next(new AppError('You cannot suspend your own administrator account.', 400));
  }

  user.isActive = isActive;
  await user.save();

  res.json({
    success: true,
    message: `Account ${isActive ? 'reactivated' : 'suspended'} successfully.`,
    data: { user: user.toSafeObject() },
  });
});

// GET /api/admin/providers
const getProviders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = {};
  if (req.query.status) filter.verificationStatus = req.query.status;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ businessName: rx }, { city: rx }, { pinCode: rx }, { area: rx }];
  }

  const [providers, total] = await Promise.all([
    Provider.find(filter)
      .select('+verificationDocuments')
      .populate('userId', 'name email phone isActive createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Provider.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      providers,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// PATCH /api/admin/providers/:id/verification
const updateProviderVerification = asyncHandler(async (req, res, next) => {
  const { verificationStatus, verificationNotes, verifyFacilities } = req.body;
  if (!['pending', 'approved', 'rejected', 'suspended'].includes(verificationStatus)) {
    return next(new AppError('Invalid verification status.', 400));
  }

  const provider = await Provider.findById(req.params.id);
  if (!provider) return next(new AppError('Provider not found.', 404));

  provider.verificationStatus = verificationStatus;
  if (verificationNotes !== undefined) {
    provider.verificationNotes = String(verificationNotes).trim();
  }
  if (verificationStatus === 'approved') {
    provider.verifiedAt = new Date();
    provider.verifiedBy = req.user._id;
  }
  await provider.save();

  if (verifyFacilities && verificationStatus === 'approved') {
    await ChargingPoint.updateMany(
      { providerId: provider._id, verificationStatus: 'pending' },
      { $set: { verificationStatus: 'verified' } }
    );
  }
  if (verificationStatus === 'suspended') {
    await ChargingPoint.updateMany(
      { providerId: provider._id },
      { $set: { availabilityStatus: 'unavailable' } }
    );
  }

  await createNotification({
    userId: provider.userId,
    title: `Provider Verification: ${verificationStatus.toUpperCase()}`,
    message:
      verificationStatus === 'approved'
        ? `Congratulations! ${provider.businessName} has been verified on ChargeShare.`
        : `Your provider verification status is now "${verificationStatus}".${verificationNotes ? ` Note: ${verificationNotes}` : ''}`,
    type: 'verification',
    relatedId: provider._id,
  });

  res.json({
    success: true,
    message: `Provider verification updated to ${verificationStatus}.`,
    data: { provider },
  });
});

// GET /api/admin/documents/:filename (Secure admin-only document download)
const downloadVerificationDocument = asyncHandler(async (req, res, next) => {
  const safeName = path.basename(req.params.filename);
  const fullPath = path.join(docsDir, safeName);
  if (!fs.existsSync(fullPath)) {
    return next(new AppError('Verification document not found.', 404));
  }
  res.sendFile(fullPath);
});

// GET /api/admin/charging-points
const getChargingPoints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = {};
  if (req.query.verificationStatus) filter.verificationStatus = req.query.verificationStatus;
  if (req.query.isActive === 'true') filter.isActive = true;
  if (req.query.isActive === 'false') filter.isActive = false;

  const [chargingPoints, total] = await Promise.all([
    ChargingPoint.find(filter)
      .populate('providerId', 'businessName contactNumber city pinCode verificationStatus')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ChargingPoint.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      chargingPoints,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// PATCH /api/admin/charging-points/:id/verification
const updateFacilityVerification = asyncHandler(async (req, res, next) => {
  const { verificationStatus, isActive } = req.body;
  const point = await ChargingPoint.findById(req.params.id).populate('providerId');
  if (!point) return next(new AppError('Charging facility not found.', 404));

  if (verificationStatus && ['pending', 'verified', 'rejected'].includes(verificationStatus)) {
    point.verificationStatus = verificationStatus;
  }
  if (typeof isActive === 'boolean') {
    point.isActive = isActive;
  }
  await point.save();

  if (point.providerId?.userId && verificationStatus) {
    await createNotification({
      userId: point.providerId.userId,
      title: `Facility Status Updated`,
      message: `${point.facilityName} verification status changed to "${verificationStatus}".`,
      type: 'verification',
      relatedId: point._id,
    });
  }

  res.json({
    success: true,
    message: 'Charging facility updated successfully.',
    data: { chargingPoint: point },
  });
});

// GET /api/admin/bookings
const getBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('customerId', 'name email phone')
      .populate('providerId', 'businessName city')
      .populate('chargingPointId', 'facilityName pinCode city')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { bookings, pagination: buildPaginationMeta(total, page, limit) },
  });
});

// GET /api/admin/complaints
const getComplaints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('customerId', 'name email phone')
      .populate('providerId', 'businessName city')
      .populate('chargingPointId', 'facilityName pinCode')
      .populate('bookingId', 'bookingCode')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Complaint.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { complaints, pagination: buildPaginationMeta(total, page, limit) },
  });
});

// PATCH /api/admin/complaints/:id
const resolveComplaint = asyncHandler(async (req, res, next) => {
  const { status, adminResponse } = req.body;
  if (!['open', 'in_review', 'resolved', 'dismissed'].includes(status)) {
    return next(new AppError('Invalid complaint status.', 400));
  }

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return next(new AppError('Complaint not found.', 404));

  complaint.status = status;
  if (adminResponse !== undefined) complaint.adminResponse = String(adminResponse).trim();
  if (status === 'resolved' || status === 'dismissed') {
    complaint.resolvedBy = req.user._id;
    complaint.resolvedAt = new Date();
  }
  await complaint.save();

  await createNotification({
    userId: complaint.customerId,
    title: `Complaint Update: ${status.replace('_', ' ').toUpperCase()}`,
    message: `Your complaint "${complaint.subject}" is now ${status.replace('_', ' ')}.${adminResponse ? ` Response: ${adminResponse}` : ''}`,
    type: 'complaint',
    relatedId: complaint._id,
  });

  res.json({
    success: true,
    message: 'Complaint updated successfully.',
    data: { complaint },
  });
});

module.exports = {
  getDashboard,
  getUsers,
  updateUserStatus,
  getProviders,
  updateProviderVerification,
  downloadVerificationDocument,
  getChargingPoints,
  updateFacilityVerification,
  getBookings,
  getComplaints,
  resolveComplaint,
};
