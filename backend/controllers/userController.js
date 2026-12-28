const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizePhone } = require('../utils/phone');

// GET /api/users/profile
const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user.toSafeObject() },
  });
});

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, phone, address, vehicles } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) return next(new AppError('User not found.', 404));

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      return next(new AppError('Name must be at least 2 characters.', 400));
    }
    user.name = String(name).trim();
  }

  if (phone !== undefined) {
    const normalized = normalizePhone(phone);
    if (!normalized) {
      return next(new AppError('Please provide a valid phone number.', 400));
    }
    user.phone = normalized;
  }

  if (address && typeof address === 'object') {
    user.address = {
      state: String(address.state || '').trim(),
      district: String(address.district || '').trim(),
      city: String(address.city || '').trim(),
      area: String(address.area || '').trim(),
      pinCode: String(address.pinCode || '').trim(),
    };
  }

  if (Array.isArray(vehicles)) {
    user.vehicles = vehicles
      .filter((v) => v && v.vehicleType && v.brand && v.model)
      .map((v, idx) => ({
        vehicleType: v.vehicleType,
        brand: String(v.brand).trim(),
        model: String(v.model).trim(),
        registrationNumber: String(v.registrationNumber || '').trim().toUpperCase(),
        batteryCapacityKWh: v.batteryCapacityKWh ? Number(v.batteryCapacityKWh) : undefined,
        connectorType: String(v.connectorType || '').trim(),
        isDefault: Boolean(v.isDefault || idx === 0 && !vehicles.some((x) => x.isDefault)),
      }));
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: user.toSafeObject() },
  });
});

// POST /api/users/profile/avatar
const uploadAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please upload an image file.', 400));
  }
  const user = await User.findById(req.user._id);
  user.profileImage = `/uploads/profiles/${req.file.filename}`;
  await user.save();

  res.json({
    success: true,
    message: 'Profile photo updated.',
    data: { user: user.toSafeObject() },
  });
});

// POST /api/users/vehicles
const addVehicle = asyncHandler(async (req, res, next) => {
  const { vehicleType, brand, model, registrationNumber, batteryCapacityKWh, connectorType, isDefault } = req.body;
  if (!vehicleType || !brand || !model) {
    return next(new AppError('Vehicle type, brand, and model are required.', 400));
  }

  const user = await User.findById(req.user._id);
  if (isDefault || user.vehicles.length === 0) {
    user.vehicles.forEach((v) => { v.isDefault = false; });
  }

  user.vehicles.push({
    vehicleType,
    brand: String(brand).trim(),
    model: String(model).trim(),
    registrationNumber: String(registrationNumber || '').trim().toUpperCase(),
    batteryCapacityKWh: batteryCapacityKWh ? Number(batteryCapacityKWh) : undefined,
    connectorType: String(connectorType || '').trim(),
    isDefault: Boolean(isDefault || user.vehicles.length === 0),
  });

  await user.save();
  res.status(201).json({
    success: true,
    message: 'Vehicle added successfully.',
    data: { user: user.toSafeObject() },
  });
});

// DELETE /api/users/vehicles/:vehicleId
const removeVehicle = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  const idx = user.vehicles.findIndex((v) => String(v._id) === req.params.vehicleId);
  if (idx === -1) {
    return next(new AppError('Vehicle not found.', 404));
  }
  user.vehicles.splice(idx, 1);
  if (user.vehicles.length > 0 && !user.vehicles.some((v) => v.isDefault)) {
    user.vehicles[0].isDefault = true;
  }
  await user.save();
  res.json({
    success: true,
    message: 'Vehicle removed.',
    data: { user: user.toSafeObject() },
  });
});

module.exports = { getProfile, updateProfile, uploadAvatar, addVehicle, removeVehicle };
