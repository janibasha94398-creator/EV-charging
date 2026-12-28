const Booking = require('../models/Booking');
const ChargingPoint = require('../models/ChargingPoint');
const Provider = require('../models/Provider');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const {
  buildSlotDate,
  generateBookingCode,
  calculateCost,
  countOverlappingBookings,
} = require('../services/bookingService');
const { createNotification } = require('../services/notificationService');

// POST /api/bookings (Customer)
const createBooking = asyncHandler(async (req, res, next) => {
  const {
    chargingPointId,
    vehicleDetails,
    bookingDate,
    startTime,
    endTime,
    requestedUnits,
    customerNotes,
    paymentMethod,
  } = req.body;

  if (!chargingPointId || !bookingDate || !startTime || !endTime || !requestedUnits) {
    return next(new AppError('Please provide charging facility, date, time slot, and estimated kWh.', 400));
  }

  const point = await ChargingPoint.findById(chargingPointId).populate('providerId');
  if (!point || !point.isActive) {
    return next(new AppError('Selected charging facility was not found.', 404));
  }
  if (point.availabilityStatus !== 'available') {
    return next(
      new AppError(
        `This facility is currently ${point.availabilityStatus.replace('_', ' ')} and cannot accept bookings.`,
        400
      )
    );
  }
  if (!point.providerId || point.providerId.verificationStatus === 'suspended') {
    return next(new AppError('This provider is currently unavailable.', 403));
  }
  if (String(point.providerId.userId) === String(req.user._id)) {
    return next(new AppError('You cannot book your own charging facility.', 400));
  }

  const startAt = buildSlotDate(bookingDate, startTime);
  const endAt = buildSlotDate(bookingDate, endTime);
  if (!startAt || !endAt) {
    return next(new AppError('Invalid booking date or time slot format.', 400));
  }
  if (endAt <= startAt) {
    return next(new AppError('End time must be after start time.', 400));
  }
  if (startAt < new Date(Date.now() - 10 * 60 * 1000)) {
    return next(new AppError('Booking time cannot be in the past.', 400));
  }

  const units = Number(requestedUnits);
  if (Number.isNaN(units) || units < 0.5 || units > 300) {
    return next(new AppError('Requested charging units must be between 0.5 and 300 kWh.', 400));
  }

  // Prevent booking an already fully-occupied slot
  const overlapping = await countOverlappingBookings({
    chargingPointId: point._id,
    startAt,
    endAt,
  });
  if (overlapping >= (point.chargingPointCount || 1)) {
    return next(
      new AppError(
        'This time slot is already fully booked. Please select another time slot.',
        409
      )
    );
  }

  if (!vehicleDetails || !vehicleDetails.vehicleType) {
    return next(new AppError('Please select or enter your EV details.', 400));
  }

  // Always compute estimated cost server-side
  const estimatedCost = calculateCost(units, point.pricePerKWh);

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    customerId: req.user._id,
    providerId: point.providerId._id,
    chargingPointId: point._id,
    vehicleDetails: {
      vehicleType: String(vehicleDetails.vehicleType).trim(),
      brand: String(vehicleDetails.brand || '').trim(),
      model: String(vehicleDetails.model || '').trim(),
      registrationNumber: String(vehicleDetails.registrationNumber || '').trim().toUpperCase(),
      connectorType: String(vehicleDetails.connectorType || '').trim(),
    },
    bookingDate,
    startTime,
    endTime,
    startAt,
    endAt,
    requestedUnits: units,
    pricePerKWhSnapshot: point.pricePerKWh,
    estimatedCost,
    measurementType: 'estimated',
    status: 'pending',
    customerNotes: String(customerNotes || '').trim(),
    paymentMethod: ['cash', 'upi', 'gateway_pending'].includes(paymentMethod) ? paymentMethod : 'cash',
    paymentStatus: 'unpaid',
  });

  await createNotification({
    userId: point.providerId.userId,
    title: 'New Booking Request',
    message: `${req.user.name} requested a slot at ${point.facilityName} on ${bookingDate} (${startTime}-${endTime}) for ~${units} kWh (Est. ₹${estimatedCost}).`,
    type: 'booking',
    relatedId: booking._id,
  });

  const populated = await Booking.findById(booking._id)
    .populate('chargingPointId', 'facilityName address city area pinCode powerKW pricePerKWh connectorTypes')
    .populate('providerId', 'businessName contactNumber publicContactAllowed city area pinCode upiId');

  res.status(201).json({
    success: true,
    message: 'Booking request submitted successfully! Awaiting provider confirmation.',
    data: { booking: populated },
  });
});

// GET /api/bookings/my-bookings (Customer)
const getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 50);
  const filter = { customerId: req.user._id };
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('chargingPointId', 'facilityName address city area pinCode powerKW pricePerKWh connectorTypes images')
      .populate('providerId', 'businessName contactNumber publicContactAllowed city area pinCode upiId'),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      bookings,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// GET /api/bookings/provider-bookings (Provider)
const getProviderBookings = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) {
    return res.json({
      success: true,
      data: { bookings: [], pagination: buildPaginationMeta(0, 1, 20) },
    });
  }

  const { page, limit, skip } = getPagination(req.query, 20, 50);
  const filter = { providerId: provider._id };
  if (req.query.status) {
    const statuses = String(req.query.status).split(',').map((s) => s.trim());
    filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('customerId', 'name phone email')
      .populate('chargingPointId', 'facilityName address city area pinCode powerKW pricePerKWh chargingPointCount'),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      bookings,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('customerId', 'name phone email')
    .populate('providerId', 'businessName contactNumber publicContactAllowed address city area pinCode userId upiId')
    .populate('chargingPointId', 'facilityName address state district city area pinCode powerKW pricePerKWh connectorTypes operatingHours');

  if (!booking) return next(new AppError('Booking not found.', 404));

  const isCustomer = String(booking.customerId?._id) === String(req.user._id);
  const isProvider = String(booking.providerId?.userId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isProvider && !isAdmin) {
    return next(new AppError('You do not have permission to view this booking.', 403));
  }

  res.json({ success: true, data: { booking } });
});

// PATCH /api/bookings/:id/status (Provider accepts/rejects/confirms)
const updateBookingStatus = asyncHandler(async (req, res, next) => {
  const { status, providerNotes } = req.body;
  const allowedTargets = ['accepted', 'rejected', 'confirmed'];
  if (!allowedTargets.includes(status)) {
    return next(new AppError('Status must be accepted, rejected, or confirmed.', 400));
  }

  const booking = await Booking.findById(req.params.id).populate('chargingPointId');
  if (!booking) return next(new AppError('Booking not found.', 404));

  const provider = await Provider.findOne({ userId: req.user._id });
  const isOwner = provider && String(booking.providerId) === String(provider._id);
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('Only the facility provider can update this booking status.', 403));
  }

  const validTransitions = {
    pending: ['accepted', 'rejected', 'confirmed'],
    accepted: ['confirmed', 'rejected'],
  };

  if (!validTransitions[booking.status] || !validTransitions[booking.status].includes(status)) {
    return next(
      new AppError(`Cannot transition booking from "${booking.status}" to "${status}".`, 400)
    );
  }

  // Re-verify slot availability atomically before confirming/accepting to prevent double-booking
  if (status === 'accepted' || status === 'confirmed') {
    const overlapping = await countOverlappingBookings({
      chargingPointId: booking.chargingPointId._id,
      startAt: booking.startAt,
      endAt: booking.endAt,
      excludeBookingId: booking._id,
    });
    const capacity = booking.chargingPointId?.chargingPointCount || 1;
    if (overlapping >= capacity) {
      return next(
        new AppError(
          'Another confirmed booking already occupies this time slot. Cannot accept overlapping booking.',
          409
        )
      );
    }

    // Conditional update ensures status didn't change concurrently
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: booking.status },
      {
        $set: {
          status,
          ...(providerNotes !== undefined ? { providerNotes: String(providerNotes).trim() } : {}),
        },
      },
      { new: true }
    );

    if (!updated) {
      return next(new AppError('Booking status was modified concurrently. Please refresh.', 409));
    }

    // Post-update safety check for concurrent race condition
    const postCount = await countOverlappingBookings({
      chargingPointId: booking.chargingPointId._id,
      startAt: booking.startAt,
      endAt: booking.endAt,
      excludeBookingId: booking._id,
    });
    if (postCount >= capacity) {
      // Roll back this acceptance
      updated.status = booking.status;
      await updated.save();
      return next(new AppError('Concurrent booking conflict detected. Slot is already full.', 409));
    }

    await createNotification({
      userId: booking.customerId,
      title: status === 'confirmed' ? 'Booking Confirmed' : 'Booking Accepted',
      message: `Your booking ${booking.bookingCode} at ${booking.chargingPointId.facilityName} on ${booking.bookingDate} (${booking.startTime}-${booking.endTime}) has been ${status}.`,
      type: 'booking',
      relatedId: booking._id,
    });

    return res.json({
      success: true,
      message: `Booking ${status} successfully.`,
      data: { booking: updated },
    });
  }

  booking.status = status;
  if (providerNotes !== undefined) booking.providerNotes = String(providerNotes).trim();
  await booking.save();

  await createNotification({
    userId: booking.customerId,
    title: 'Booking Rejected',
    message: `Your booking ${booking.bookingCode} at ${booking.chargingPointId.facilityName} could not be accepted.${providerNotes ? ` Note: ${providerNotes}` : ''}`,
    type: 'booking',
    relatedId: booking._id,
  });

  res.json({
    success: true,
    message: 'Booking rejected.',
    data: { booking },
  });
});

// PATCH /api/bookings/:id/cancel (Customer or Provider)
const cancelBooking = asyncHandler(async (req, res, next) => {
  const { cancelReason } = req.body;
  const booking = await Booking.findById(req.params.id).populate('providerId chargingPointId');
  if (!booking) return next(new AppError('Booking not found.', 404));

  const isCustomer = String(booking.customerId) === String(req.user._id);
  const isProvider = booking.providerId && String(booking.providerId.userId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isProvider && !isAdmin) {
    return next(new AppError('You are not authorized to cancel this booking.', 403));
  }

  if (['completed', 'cancelled', 'rejected', 'in_progress'].includes(booking.status)) {
    return next(new AppError(`Cannot cancel a booking that is already ${booking.status.replace('_', ' ')}.`, 400));
  }

  booking.status = 'cancelled';
  booking.cancelledBy = req.user._id;
  booking.cancelReason = String(cancelReason || '').trim();
  await booking.save();

  const notifyUserId = isCustomer ? booking.providerId?.userId : booking.customerId;
  await createNotification({
    userId: notifyUserId,
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingCode} at ${booking.chargingPointId?.facilityName || 'facility'} was cancelled.${cancelReason ? ` Reason: ${cancelReason}` : ''}`,
    type: 'booking',
    relatedId: booking._id,
  });

  res.json({
    success: true,
    message: 'Booking cancelled successfully.',
    data: { booking },
  });
});

// PATCH /api/bookings/:id/payment (Record cash / UPI payment reference)
const recordPaymentReference = asyncHandler(async (req, res, next) => {
  const { paymentMethod, paymentReference, markPaid } = req.body;
  const booking = await Booking.findById(req.params.id).populate('providerId');
  if (!booking) return next(new AppError('Booking not found.', 404));

  const isCustomer = String(booking.customerId) === String(req.user._id);
  const isProvider = booking.providerId && String(booking.providerId.userId) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isProvider && !isAdmin) {
    return next(new AppError('Not authorized to update payment info for this booking.', 403));
  }

  if (paymentMethod && ['cash', 'upi', 'gateway_pending'].includes(paymentMethod)) {
    booking.paymentMethod = paymentMethod;
  }
  if (paymentReference !== undefined) {
    booking.paymentReference = String(paymentReference).trim();
  }

  // Only provider/admin can mark direct cash/UPI payment as verified/paid
  if (markPaid && (isProvider || isAdmin)) {
    booking.paymentStatus = 'paid';
  } else if (isCustomer && paymentReference) {
    booking.paymentStatus = 'pending_verification';
  }

  await booking.save();

  res.json({
    success: true,
    message: 'Payment details updated.',
    data: { booking },
  });
});

// GET /api/bookings/slots/:chargingPointId?date=YYYY-MM-DD (Public availability slot lookup)
const getBookedSlots = asyncHandler(async (req, res, next) => {
  const { date } = req.query;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return next(new AppError('Valid date (YYYY-MM-DD) is required.', 400));
  }

  const point = await ChargingPoint.findById(req.params.chargingPointId).select('chargingPointCount availabilityStatus');
  if (!point) return next(new AppError('Charging facility not found.', 404));

  const bookings = await Booking.find({
    chargingPointId: point._id,
    bookingDate: date,
    status: { $in: ['accepted', 'confirmed', 'in_progress'] },
  }).select('startTime endTime status');

  res.json({
    success: true,
    data: {
      date,
      capacity: point.chargingPointCount || 1,
      availabilityStatus: point.availabilityStatus,
      bookedSlots: bookings.map((b) => ({
        startTime: b.startTime,
        endTime: b.endTime,
        status: b.status,
      })),
    },
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getProviderBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
  recordPaymentReference,
  getBookedSlots,
};
