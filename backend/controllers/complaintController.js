const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

// POST /api/complaints (Authenticated customer/provider)
const createComplaint = asyncHandler(async (req, res, next) => {
  const { providerId, chargingPointId, bookingId, subject, description } = req.body;
  if (!subject || !description) {
    return next(new AppError('Subject and description are required.', 400));
  }

  let resolvedProviderId = providerId || null;
  let resolvedPointId = chargingPointId || null;

  if (bookingId) {
    const booking = await Booking.findById(bookingId);
    if (booking) {
      resolvedProviderId = booking.providerId;
      resolvedPointId = booking.chargingPointId;
    }
  }

  const complaint = await Complaint.create({
    customerId: req.user._id,
    providerId: resolvedProviderId,
    chargingPointId: resolvedPointId,
    bookingId: bookingId || null,
    subject: String(subject).trim(),
    description: String(description).trim(),
    status: 'open',
  });

  // Notify admins
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(
    admins.map((a) =>
      createNotification({
        userId: a._id,
        title: 'New Complaint Submitted',
        message: `${req.user.name} filed a complaint: "${complaint.subject}".`,
        type: 'complaint',
        relatedId: complaint._id,
      })
    )
  );

  res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully. Our admin team will review it.',
    data: { complaint },
  });
});

// GET /api/complaints/my-complaints
const getMyComplaints = asyncHandler(async (req, res) => {
  const complaints = await Complaint.find({ customerId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('providerId', 'businessName')
    .populate('chargingPointId', 'facilityName')
    .populate('bookingId', 'bookingCode');

  res.json({ success: true, data: { complaints } });
});

module.exports = { createComplaint, getMyComplaints };
