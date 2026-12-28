const Favourite = require('../models/Favourite');
const ChargingPoint = require('../models/ChargingPoint');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/favourites
const addFavourite = asyncHandler(async (req, res, next) => {
  const { chargingPointId } = req.body;
  if (!chargingPointId) return next(new AppError('Charging point ID is required.', 400));

  const point = await ChargingPoint.findById(chargingPointId);
  if (!point || !point.isActive) return next(new AppError('Charging facility not found.', 404));

  const fav = await Favourite.findOneAndUpdate(
    { customerId: req.user._id, chargingPointId },
    { $setOnInsert: { customerId: req.user._id, chargingPointId } },
    { upsert: true, new: true }
  );

  res.status(201).json({
    success: true,
    message: 'Added to favourites.',
    data: { favourite: fav },
  });
});

// GET /api/favourites
const getFavourites = asyncHandler(async (req, res) => {
  const favourites = await Favourite.find({ customerId: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'chargingPointId',
      populate: {
        path: 'providerId',
        select: 'businessName contactNumber publicContactAllowed city area pinCode verificationStatus',
      },
    });

  // Filter out deactivated or missing facilities gracefully
  const activeFavourites = favourites.filter((f) => f.chargingPointId && f.chargingPointId.isActive);

  res.json({
    success: true,
    data: { favourites: activeFavourites },
  });
});

// DELETE /api/favourites/:id (supports either Favourite _id or chargingPointId)
const removeFavourite = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  let removed = await Favourite.findOneAndDelete({ _id: id, customerId: req.user._id });
  if (!removed) {
    removed = await Favourite.findOneAndDelete({ chargingPointId: id, customerId: req.user._id });
  }
  if (!removed) return next(new AppError('Favourite entry not found.', 404));

  res.json({
    success: true,
    message: 'Removed from favourites.',
  });
});

module.exports = { addFavourite, getFavourites, removeFavourite };
