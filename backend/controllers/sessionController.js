const Booking = require('../models/Booking');
const ChargingSession = require('../models/ChargingSession');
const Provider = require('../models/Provider');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateCost } = require('../services/bookingService');
const { createNotification } = require('../services/notificationService');

// POST /api/sessions/start (Provider starts a charging session for an accepted/confirmed booking)
const startSession = asyncHandler(async (req, res, next) => {
  const { bookingId, notes } = req.body;
  if (!bookingId) return next(new AppError('Booking ID is required.', 400));

  const booking = await Booking.findById(bookingId).populate('chargingPointId');
  if (!booking) return next(new AppError('Booking not found.', 404));

  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider || String(booking.providerId) !== String(provider._id)) {
    return next(new AppError('Only the facility provider can start this charging session.', 403));
  }

  if (!['accepted', 'confirmed'].includes(booking.status)) {
    return next(
      new AppError(`Cannot start session for a booking with status "${booking.status}". Accept or confirm it first.`, 400)
    );
  }

  const existing = await ChargingSession.findOne({ bookingId: booking._id });
  if (existing) {
    return next(new AppError('A charging session has already been started for this booking.', 409));
  }

  const session = await ChargingSession.create({
    bookingId: booking._id,
    chargingPointId: booking.chargingPointId._id,
    customerId: booking.customerId,
    providerId: provider._id,
    startTime: new Date(),
    pricePerKWh: booking.pricePerKWhSnapshot,
    consumedUnits: 0,
    totalCost: 0,
    measurementType: 'manual_provider_entry',
    status: 'in_progress',
    notes: String(notes || '').trim(),
  });

  booking.status = 'in_progress';
  await booking.save();

  await createNotification({
    userId: booking.customerId,
    title: 'Charging Session Started',
    message: `Your charging session for booking ${booking.bookingCode} at ${booking.chargingPointId.facilityName} has started.`,
    type: 'session',
    relatedId: session._id,
  });

  res.status(201).json({
    success: true,
    message: 'Charging session started.',
    data: { session, booking },
  });
});

// POST /api/sessions/complete (Provider completes session & records actual consumed units in kWh)
const completeSession = asyncHandler(async (req, res, next) => {
  const { bookingId, sessionId, consumedUnits, notes, paymentStatus } = req.body;

  const units = Number(consumedUnits);
  if (Number.isNaN(units) || units < 0 || units > 500) {
    return next(new AppError('Please enter valid consumed electricity units (0 to 500 kWh).', 400));
  }

  const query = sessionId ? { _id: sessionId } : { bookingId };
  if (!query._id && !query.bookingId) {
    return next(new AppError('Session ID or Booking ID is required.', 400));
  }

  const session = await ChargingSession.findOne(query);
  if (!session) return next(new AppError('Charging session not found.', 404));

  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider || String(session.providerId) !== String(provider._id)) {
    return next(new AppError('Only the facility provider can complete this session.', 403));
  }

  if (session.status === 'completed') {
    return next(new AppError('This charging session is already completed.', 400));
  }

  const totalCost = calculateCost(units, session.pricePerKWh);
  session.endTime = new Date();
  session.consumedUnits = Math.round(units * 100) / 100;
  session.totalCost = totalCost;
  session.measurementType = 'manual_provider_entry'; // Clearly marked as provider-entered (not claimed meter-verified)
  session.status = 'completed';
  if (notes !== undefined) session.notes = String(notes).trim();
  await session.save();

  const booking = await Booking.findById(session.bookingId).populate('chargingPointId');
  if (booking) {
    booking.status = 'completed';
    booking.finalUnits = session.consumedUnits;
    booking.finalCost = totalCost;
    booking.measurementType = 'manual_provider_entry';
    if (paymentStatus && ['unpaid', 'pending_verification', 'paid'].includes(paymentStatus)) {
      booking.paymentStatus = paymentStatus;
    }
    await booking.save();

    await createNotification({
      userId: booking.customerId,
      title: 'Charging Session Completed',
      message: `Session for ${booking.bookingCode} completed. Recorded usage: ${session.consumedUnits} kWh (manual provider entry). Final amount: ₹${totalCost}.`,
      type: 'session',
      relatedId: booking._id,
    });
  }

  res.json({
    success: true,
    message: 'Charging session completed and final amount calculated.',
    data: { session, booking },
  });
});

// GET /api/sessions/history (Customer, Provider, or Admin)
const getSessionHistory = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === 'customer') {
    filter.customerId = req.user._id;
  } else if (req.user.role === 'provider') {
    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider) return res.json({ success: true, data: { sessions: [] } });
    filter.providerId = provider._id;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const sessions = await ChargingSession.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('chargingPointId', 'facilityName city area pinCode powerKW')
    .populate('customerId', 'name email phone')
    .populate('providerId', 'businessName city area')
    .populate('bookingId', 'bookingCode bookingDate startTime endTime requestedUnits estimatedCost paymentMethod paymentStatus');

  res.json({
    success: true,
    data: { sessions },
  });
});

module.exports = { startSession, completeSession, getSessionHistory };
