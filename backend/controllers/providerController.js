const Provider = require('../models/Provider');
const User = require('../models/User');
const ChargingPoint = require('../models/ChargingPoint');
const Booking = require('../models/Booking');
const ChargingSession = require('../models/ChargingSession');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizePhone, isValidIndianPinCode } = require('../utils/phone');
const { createNotification } = require('../services/notificationService');

// POST /api/providers/register
// Registers or upgrades a customer/provider user's Provider profile
const registerProvider = asyncHandler(async (req, res, next) => {
  const {
    businessName,
    description,
    contactNumber,
    publicContactAllowed,
    upiId,
    address,
    state,
    district,
    city,
    area,
    pinCode,
  } = req.body;

  if (!businessName || !contactNumber || !address || !state || !district || !city || !area || !pinCode) {
    return next(new AppError('Please fill in all required provider profile and location fields.', 400));
  }

  const normalizedPhone = normalizePhone(contactNumber);
  if (!normalizedPhone) {
    return next(new AppError('Please provide a valid contact phone number.', 400));
  }
  if (!isValidIndianPinCode(pinCode)) {
    return next(new AppError('Please provide a valid 6-digit Indian PIN code.', 400));
  }

  if (req.user.role === 'admin') {
    return next(new AppError('Admin accounts cannot register as providers.', 400));
  }

  let existing = await Provider.findOne({ userId: req.user._id });
  if (existing) {
    return next(new AppError('A provider profile already exists for this account.', 409));
  }

  const provider = await Provider.create({
    userId: req.user._id,
    businessName: String(businessName).trim(),
    description: String(description || '').trim(),
    contactNumber: normalizedPhone,
    publicContactAllowed: publicContactAllowed !== false && publicContactAllowed !== 'false',
    upiId: String(upiId || '').trim(),
    address: String(address).trim(),
    state: String(state).trim(),
    district: String(district).trim(),
    city: String(city).trim(),
    area: String(area).trim(),
    pinCode: String(pinCode).trim(),
    verificationStatus: 'pending',
  });

  // Upgrade customer account role to provider if needed
  if (req.user.role !== 'provider') {
    await User.findByIdAndUpdate(req.user._id, { role: 'provider' });
  }

  // Notify admins
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin._id,
        title: 'New Provider Application',
        message: `${provider.businessName} (${provider.city} - ${provider.pinCode}) registered and awaits verification.`,
        type: 'verification',
        relatedId: provider._id,
      })
    )
  );

  res.status(201).json({
    success: true,
    message: 'Provider profile submitted successfully. It is now pending admin verification.',
    data: { provider },
  });
});

// GET /api/providers/profile
const getProviderProfile = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id }).select('+verificationDocuments');
  if (!provider) {
    return next(new AppError('Provider profile not found. Please complete provider registration.', 404));
  }

  res.json({
    success: true,
    data: { provider },
  });
});

// PUT /api/providers/profile
const updateProviderProfile = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) {
    return next(new AppError('Provider profile not found.', 404));
  }

  const {
    businessName,
    description,
    contactNumber,
    publicContactAllowed,
    upiId,
    address,
    state,
    district,
    city,
    area,
    pinCode,
  } = req.body;

  if (businessName !== undefined) provider.businessName = String(businessName).trim();
  if (description !== undefined) provider.description = String(description).trim();
  if (contactNumber !== undefined) {
    const norm = normalizePhone(contactNumber);
    if (!norm) return next(new AppError('Invalid contact phone number.', 400));
    provider.contactNumber = norm;
  }
  if (publicContactAllowed !== undefined) {
    provider.publicContactAllowed = Boolean(publicContactAllowed);
  }
  if (upiId !== undefined) provider.upiId = String(upiId).trim();
  if (address !== undefined) provider.address = String(address).trim();
  if (state !== undefined) provider.state = String(state).trim();
  if (district !== undefined) provider.district = String(district).trim();
  if (city !== undefined) provider.city = String(city).trim();
  if (area !== undefined) provider.area = String(area).trim();
  if (pinCode !== undefined) {
    if (!isValidIndianPinCode(pinCode)) return next(new AppError('Invalid 6-digit Indian PIN code.', 400));
    provider.pinCode = String(pinCode).trim();
  }

  await provider.save();

  res.json({
    success: true,
    message: 'Provider profile updated successfully.',
    data: { provider },
  });
});

// POST /api/providers/documents
const uploadDocuments = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id }).select('+verificationDocuments');
  if (!provider) {
    return next(new AppError('Provider profile not found.', 404));
  }
  if (!req.files || req.files.length === 0) {
    return next(new AppError('Please attach at least one document file (PDF/JPG/PNG/WEBP).', 400));
  }

  const documentType = req.body.documentType || 'other';
  const label = String(req.body.label || 'Verification Document').trim();

  req.files.forEach((file) => {
    provider.verificationDocuments.push({
      documentType,
      label,
      filePath: file.filename, // Stored privately — only served via authorized admin/owner endpoint
    });
  });

  if (provider.verificationStatus === 'rejected') {
    provider.verificationStatus = 'pending';
  }

  await provider.save();

  res.status(201).json({
    success: true,
    message: 'Verification document(s) uploaded securely.',
    data: { verificationDocuments: provider.verificationDocuments },
  });
});

// GET /api/providers/dashboard
const getProviderDashboard = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) {
    return res.json({
      success: true,
      data: {
        hasProfile: false,
        provider: null,
        stats: null,
        recentBookings: [],
        recentReviews: [],
      },
    });
  }

  const [
    totalFacilities,
    availableFacilities,
    pendingBookings,
    confirmedBookings,
    activeSessions,
    completedSessions,
    earningsAgg,
    recentBookings,
    recentReviews,
  ] = await Promise.all([
    ChargingPoint.countDocuments({ providerId: provider._id, isActive: true }),
    ChargingPoint.countDocuments({ providerId: provider._id, isActive: true, availabilityStatus: 'available' }),
    Booking.countDocuments({ providerId: provider._id, status: 'pending' }),
    Booking.countDocuments({ providerId: provider._id, status: { $in: ['accepted', 'confirmed'] } }),
    ChargingSession.countDocuments({ providerId: provider._id, status: 'in_progress' }),
    ChargingSession.countDocuments({ providerId: provider._id, status: 'completed' }),
    ChargingSession.aggregate([
      { $match: { providerId: provider._id, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: '$totalCost' },
          totalUnitsKWh: { $sum: '$consumedUnits' },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.find({ providerId: provider._id })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('customerId', 'name phone email')
      .populate('chargingPointId', 'facilityName city area pinCode powerKW pricePerKWh'),
    Review.find({ providerId: provider._id })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('customerId', 'name')
      .populate('chargingPointId', 'facilityName'),
  ]);

  const earnings = earningsAgg[0] || { totalEarnings: 0, totalUnitsKWh: 0, count: 0 };

  res.json({
    success: true,
    data: {
      hasProfile: true,
      provider,
      stats: {
        totalFacilities,
        availableFacilities,
        pendingBookings,
        confirmedBookings,
        activeSessions,
        completedSessions,
        estimatedEarnings: Math.round(earnings.totalEarnings * 100) / 100,
        totalUnitsDelivered: Math.round(earnings.totalUnitsKWh * 100) / 100,
      },
      recentBookings,
      recentReviews,
    },
  });
});

// GET /api/providers/reviews
const getProviderReviews = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) return next(new AppError('Provider profile not found.', 404));

  const reviews = await Review.find({ providerId: provider._id })
    .sort({ createdAt: -1 })
    .populate('customerId', 'name')
    .populate('chargingPointId', 'facilityName city area');

  res.json({ success: true, data: { reviews } });
});

module.exports = {
  registerProvider,
  getProviderProfile,
  updateProviderProfile,
  uploadDocuments,
  getProviderDashboard,
  getProviderReviews,
};
