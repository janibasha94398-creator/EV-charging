const Review = require('../models/Review');
const Booking = require('../models/Booking');
const ChargingPoint = require('../models/ChargingPoint');
const Provider = require('../models/Provider');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const recomputeRating = async (chargingPointId) => {
  const agg = await Review.aggregate([
    { $match: { chargingPointId } },
    { $group: { _id: '$chargingPointId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avg = agg.length ? Math.round(agg[0].avg * 10) / 10 : 0;
  const count = agg.length ? agg[0].count : 0;
  await ChargingPoint.findByIdAndUpdate(chargingPointId, {
    averageRating: avg,
    reviewCount: count,
  });
  return { avg, count };
};

// POST /api/reviews (Customer who completed a booking)
const createReview = asyncHandler(async (req, res, next) => {
  const { bookingId, rating, comment } = req.body;
  if (!bookingId || !rating) {
    return next(new AppError('Booking ID and rating (1-5) are required.', 400));
  }

  const parsedRating = Number(rating);
  if (Number.isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    return next(new AppError('Rating must be between 1 and 5.', 400));
  }

  const booking = await Booking.findById(bookingId).populate('chargingPointId');
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (String(booking.customerId) !== String(req.user._id)) {
    return next(new AppError('You can only review your own completed bookings.', 403));
  }
  if (booking.status !== 'completed') {
    return next(new AppError('You can submit a review only after your charging session is completed.', 400));
  }

  const existing = await Review.findOne({ bookingId: booking._id });
  if (existing) {
    return next(new AppError('You have already submitted a review for this booking.', 409));
  }

  const review = await Review.create({
    customerId: req.user._id,
    providerId: booking.providerId,
    chargingPointId: booking.chargingPointId._id,
    bookingId: booking._id,
    rating: parsedRating,
    comment: String(comment || '').trim(),
  });

  await recomputeRating(booking.chargingPointId._id);

  const provider = await Provider.findById(booking.providerId);
  if (provider) {
    await createNotification({
      userId: provider.userId,
      title: `New ${parsedRating}-Star Review`,
      message: `${req.user.name} left a ${parsedRating}/5 review for ${booking.chargingPointId.facilityName}.`,
      type: 'review',
      relatedId: review._id,
    });
  }

  const populated = await Review.findById(review._id).populate('customerId', 'name');
  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    data: { review: populated },
  });
});

// GET /api/reviews/:chargingPointId
const getReviewsForPoint = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ chargingPointId: req.params.chargingPointId })
    .sort({ createdAt: -1 })
    .populate('customerId', 'name');

  res.json({
    success: true,
    data: { reviews },
  });
});

// GET /api/reviews/my/submitted
const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ customerId: req.user._id })
    .sort({ createdAt: -1 })
    .populate('chargingPointId', 'facilityName city area pinCode');
  res.json({ success: true, data: { reviews } });
});

module.exports = { createReview, getReviewsForPoint, getMyReviews };
