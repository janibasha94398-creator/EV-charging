const ChargingPoint = require('../models/ChargingPoint');
const Provider = require('../models/Provider');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta, escapeRegex, normalizeText } = require('../utils/pagination');
const { isValidIndianPinCode, formatTelLink, formatWhatsAppLink } = require('../utils/phone');

const parseArrayField = (val) => {
  if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((x) => String(x).trim()).filter(Boolean);
      } catch (_) {
        // Fallback to comma split
      }
    }
    return trimmed.split(',').map((x) => x.trim()).filter(Boolean);
  }
  return [];
};

const parseObjectField = (val) => {
  if (!val) return {};
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch (_) {
    return {};
  }
};

const attachContactLinks = (pointDoc) => {
  const obj = typeof pointDoc.toObject === 'function' ? pointDoc.toObject() : { ...pointDoc };
  const prov = obj.providerId;
  if (prov && typeof prov === 'object') {
    const allowed = prov.publicContactAllowed !== false && prov.contactNumber;
    const msg = `Hello, I found your charging facility "${obj.facilityName}" on ChargeShare. I would like to know about charging availability and booking.`;
    obj.contact = allowed
      ? {
          allowed: true,
          phoneDisplay: prov.contactNumber,
          telLink: formatTelLink(prov.contactNumber),
          whatsappLink: formatWhatsAppLink(prov.contactNumber, msg),
        }
      : { allowed: false, phoneDisplay: null, telLink: null, whatsappLink: null };
    // Never leak private fields
    delete prov.verificationDocuments;
    delete prov.verificationNotes;
  }
  return obj;
};

// POST /api/charging-points (Provider only)
const createChargingPoint = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) {
    return next(new AppError('Please complete your provider profile before adding a charging facility.', 403));
  }
  if (provider.verificationStatus === 'suspended') {
    return next(new AppError('Your provider account is suspended and cannot add new facilities.', 403));
  }

  const {
    facilityName,
    description,
    facilityType,
    address,
    state,
    district,
    city,
    area,
    pinCode,
    latitude,
    longitude,
    connectorTypes,
    supportedVehicles,
    powerKW,
    pricePerKWh,
    operatingHours,
    parkingAvailable,
    parkingDetails,
    chargingPointCount,
    safetyDetails,
    availabilityStatus,
  } = req.body;

  if (!facilityName || !address || !state || !district || !city || !area || !pinCode) {
    return next(new AppError('Facility name and complete location fields (including PIN code) are required.', 400));
  }
  if (!isValidIndianPinCode(pinCode)) {
    return next(new AppError('Please provide a valid 6-digit Indian PIN code.', 400));
  }

  const connectors = parseArrayField(connectorTypes);
  const vehicles = parseArrayField(supportedVehicles);
  if (connectors.length === 0) {
    return next(new AppError('Select at least one connector type.', 400));
  }
  if (vehicles.length === 0) {
    return next(new AppError('Select at least one supported EV type.', 400));
  }

  const safetyObj = parseObjectField(safetyDetails);
  if (!safetyObj.equipmentType || String(safetyObj.equipmentType).trim().length < 3) {
    return next(
      new AppError(
        'Please describe the installed charging equipment. Standard household sockets cannot be listed without safety details.',
        400
      )
    );
  }

  const hoursObj = parseObjectField(operatingHours);
  const images = (req.files || []).map((f) => `/uploads/facilities/${f.filename}`);

  const doc = {
    providerId: provider._id,
    facilityName: normalizeText(facilityName),
    description: String(description || '').trim(),
    facilityType: facilityType || 'Residential',
    address: normalizeText(address),
    state: normalizeText(state),
    district: normalizeText(district),
    city: normalizeText(city),
    area: normalizeText(area),
    pinCode: String(pinCode).trim(),
    connectorTypes: connectors,
    supportedVehicles: vehicles,
    powerKW: Number(powerKW),
    pricePerKWh: Number(pricePerKWh),
    operatingHours: {
      openTime: hoursObj.openTime || '06:00',
      closeTime: hoursObj.closeTime || '22:00',
      is24Hours: Boolean(hoursObj.is24Hours),
      daysOpen: Array.isArray(hoursObj.daysOpen) && hoursObj.daysOpen.length > 0
        ? hoursObj.daysOpen
        : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    },
    parkingAvailable: parkingAvailable !== false && parkingAvailable !== 'false',
    parkingDetails: String(parkingDetails || '').trim(),
    chargingPointCount: Math.max(1, parseInt(chargingPointCount, 10) || 1),
    safetyDetails: {
      equipmentType: String(safetyObj.equipmentType).trim(),
      chargerBrandModel: String(safetyObj.chargerBrandModel || '').trim(),
      hasDedicatedCircuit: Boolean(safetyObj.hasDedicatedCircuit),
      hasEarthing: Boolean(safetyObj.hasEarthing),
      hasRccbOrMcb: Boolean(safetyObj.hasRccbOrMcb),
      hasWeatherProtection: Boolean(safetyObj.hasWeatherProtection),
      hasPropertyPermission: Boolean(safetyObj.hasPropertyPermission),
      safetyNotes: String(safetyObj.safetyNotes || '').trim(),
    },
    images,
    availabilityStatus: ['available', 'unavailable', 'temporarily_closed'].includes(availabilityStatus)
      ? availabilityStatus
      : 'available',
    // Facilities only receive 'verified' badge after platform verification
    verificationStatus: 'pending',
    isActive: true,
  };

  // Optional actual coordinates only (never fabricate)
  if (latitude !== undefined && longitude !== undefined && latitude !== '' && longitude !== '') {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return next(new AppError('Invalid latitude or longitude coordinates.', 400));
    }
    doc.locationCoordinates = { type: 'Point', coordinates: [lng, lat] };
  }

  const chargingPoint = await ChargingPoint.create(doc);

  res.status(201).json({
    success: true,
    message: 'Charging facility added successfully. It is pending verification review.',
    data: { chargingPoint },
  });
});

// GET /api/charging-points (Public search with exact & partial matching + filters + pagination)
const getChargingPoints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12, 50);
  const {
    q,
    state,
    district,
    city,
    area,
    pinCode,
    vehicleType,
    connectorType,
    minPrice,
    maxPrice,
    minPower,
    maxPower,
    availability,
    verifiedOnly,
    minRating,
    lat,
    lng,
    radiusKm,
    sortBy,
  } = req.query;

  const filter = { isActive: true };

  if (q && String(q).trim()) {
    const term = String(q).trim();
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = [
      { facilityName: rx },
      { city: rx },
      { area: rx },
      { district: rx },
      { state: rx },
      { address: rx },
      { pinCode: term },
      { pinCode: rx },
    ];
  }

  if (pinCode && String(pinCode).trim()) {
    const p = String(pinCode).trim();
    filter.pinCode = p.length === 6 ? p : new RegExp(`^${escapeRegex(p)}`);
  }
  if (state && String(state).trim()) {
    filter.state = new RegExp(escapeRegex(String(state).trim()), 'i');
  }
  if (district && String(district).trim()) {
    filter.district = new RegExp(escapeRegex(String(district).trim()), 'i');
  }
  if (city && String(city).trim()) {
    filter.city = new RegExp(escapeRegex(String(city).trim()), 'i');
  }
  if (area && String(area).trim()) {
    filter.area = new RegExp(escapeRegex(String(area).trim()), 'i');
  }

  if (vehicleType && String(vehicleType).trim()) {
    filter.supportedVehicles = String(vehicleType).trim();
  }
  if (connectorType && String(connectorType).trim()) {
    filter.connectorTypes = String(connectorType).trim();
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerKWh = {};
    if (minPrice !== '' && minPrice !== undefined) filter.pricePerKWh.$gte = Number(minPrice);
    if (maxPrice !== '' && maxPrice !== undefined) filter.pricePerKWh.$lte = Number(maxPrice);
    if (Object.keys(filter.pricePerKWh).length === 0) delete filter.pricePerKWh;
  }

  if (minPower !== undefined || maxPower !== undefined) {
    filter.powerKW = {};
    if (minPower !== '' && minPower !== undefined) filter.powerKW.$gte = Number(minPower);
    if (maxPower !== '' && maxPower !== undefined) filter.powerKW.$lte = Number(maxPower);
    if (Object.keys(filter.powerKW).length === 0) delete filter.powerKW;
  }

  if (availability && ['available', 'unavailable', 'temporarily_closed'].includes(availability)) {
    filter.availabilityStatus = availability;
  }

  if (verifiedOnly === 'true' || verifiedOnly === true) {
    filter.verificationStatus = 'verified';
  }

  if (minRating !== undefined && minRating !== '') {
    filter.averageRating = { $gte: Number(minRating) };
  }

  // Optional GPS radius search (only matches docs that actually have locationCoordinates)
  const useGeo = lat !== undefined && lng !== undefined && lat !== '' && lng !== '';
  if (useGeo) {
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    const maxDistMeters = Math.min(200, Math.max(1, Number(radiusKm) || 25)) * 1000;
    if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
      filter.locationCoordinates = {
        $near: {
          $geometry: { type: 'Point', coordinates: [parsedLng, parsedLat] },
          $maxDistance: maxDistMeters,
        },
      };
    }
  }

  let sort = { verificationStatus: -1, createdAt: -1 };
  if (sortBy === 'price_asc') sort = { pricePerKWh: 1 };
  else if (sortBy === 'price_desc') sort = { pricePerKWh: -1 };
  else if (sortBy === 'power_desc') sort = { powerKW: -1 };
  else if (sortBy === 'rating_desc') sort = { averageRating: -1, reviewCount: -1 };

  // Note: $near cannot be used with countDocuments() in MongoDB
  const countFilter = { ...filter };
  if (countFilter.locationCoordinates && countFilter.locationCoordinates.$near) {
    const nearSpec = countFilter.locationCoordinates.$near;
    const earthRadiusMeters = 6378137;
    countFilter.locationCoordinates = {
      $geoWithin: {
        $centerSphere: [
          nearSpec.$geometry.coordinates,
          nearSpec.$maxDistance / earthRadiusMeters,
        ],
      },
    };
  }

  let query = ChargingPoint.find(filter)
    .populate('providerId', 'businessName contactNumber publicContactAllowed city area pinCode verificationStatus upiId')
    .skip(skip)
    .limit(limit);

  if (!useGeo) {
    query = query.sort(sort);
  }

  const [items, total] = await Promise.all([
    query,
    ChargingPoint.countDocuments(countFilter),
  ]);

  res.json({
    success: true,
    data: {
      chargingPoints: items.map(attachContactLinks),
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

// GET /api/charging-points/my-facilities (Provider only)
const getMyFacilities = asyncHandler(async (req, res, next) => {
  const provider = await Provider.findOne({ userId: req.user._id });
  if (!provider) {
    return res.json({ success: true, data: { chargingPoints: [] } });
  }

  const items = await ChargingPoint.find({ providerId: provider._id })
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { chargingPoints: items },
  });
});

// GET /api/charging-points/:id
const getChargingPointById = asyncHandler(async (req, res, next) => {
  const item = await ChargingPoint.findById(req.params.id).populate(
    'providerId',
    'businessName description contactNumber publicContactAllowed address state district city area pinCode verificationStatus upiId createdAt userId'
  );

  if (!item || (!item.isActive && (!req.user || req.user.role !== 'admin'))) {
    return next(new AppError('Charging facility not found.', 404));
  }

  const reviews = await Review.find({ chargingPointId: item._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('customerId', 'name');

  const safePoint = attachContactLinks(item);
  if (safePoint.providerId && typeof safePoint.providerId === 'object') {
    delete safePoint.providerId.userId;
  }

  res.json({
    success: true,
    data: {
      chargingPoint: safePoint,
      reviews,
    },
  });
});

// PUT /api/charging-points/:id (Provider owner or Admin)
const updateChargingPoint = asyncHandler(async (req, res, next) => {
  const item = await ChargingPoint.findById(req.params.id);
  if (!item) return next(new AppError('Charging facility not found.', 404));

  if (req.user.role !== 'admin') {
    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider || String(item.providerId) !== String(provider._id)) {
      return next(new AppError('You are not authorized to modify this charging facility.', 403));
    }
  }

  const body = req.body;
  if (body.facilityName !== undefined) item.facilityName = normalizeText(body.facilityName);
  if (body.description !== undefined) item.description = String(body.description).trim();
  if (body.facilityType !== undefined) item.facilityType = body.facilityType;
  if (body.address !== undefined) item.address = normalizeText(body.address);
  if (body.state !== undefined) item.state = normalizeText(body.state);
  if (body.district !== undefined) item.district = normalizeText(body.district);
  if (body.city !== undefined) item.city = normalizeText(body.city);
  if (body.area !== undefined) item.area = normalizeText(body.area);
  if (body.pinCode !== undefined) {
    if (!isValidIndianPinCode(body.pinCode)) return next(new AppError('Invalid 6-digit Indian PIN code.', 400));
    item.pinCode = String(body.pinCode).trim();
  }
  if (body.connectorTypes !== undefined) {
    const arr = parseArrayField(body.connectorTypes);
    if (arr.length === 0) return next(new AppError('Select at least one connector type.', 400));
    item.connectorTypes = arr;
  }
  if (body.supportedVehicles !== undefined) {
    const arr = parseArrayField(body.supportedVehicles);
    if (arr.length === 0) return next(new AppError('Select at least one vehicle type.', 400));
    item.supportedVehicles = arr;
  }
  if (body.powerKW !== undefined) item.powerKW = Number(body.powerKW);
  if (body.pricePerKWh !== undefined) item.pricePerKWh = Number(body.pricePerKWh);
  if (body.chargingPointCount !== undefined) item.chargingPointCount = Math.max(1, parseInt(body.chargingPointCount, 10) || 1);
  if (body.parkingAvailable !== undefined) item.parkingAvailable = body.parkingAvailable !== false && body.parkingAvailable !== 'false';
  if (body.parkingDetails !== undefined) item.parkingDetails = String(body.parkingDetails).trim();
  if (body.availabilityStatus && ['available', 'unavailable', 'temporarily_closed'].includes(body.availabilityStatus)) {
    item.availabilityStatus = body.availabilityStatus;
  }
  if (body.operatingHours !== undefined) {
    const h = parseObjectField(body.operatingHours);
    item.operatingHours = {
      openTime: h.openTime || item.operatingHours.openTime,
      closeTime: h.closeTime || item.operatingHours.closeTime,
      is24Hours: h.is24Hours !== undefined ? Boolean(h.is24Hours) : item.operatingHours.is24Hours,
      daysOpen: Array.isArray(h.daysOpen) && h.daysOpen.length > 0 ? h.daysOpen : item.operatingHours.daysOpen,
    };
  }
  if (body.safetyDetails !== undefined) {
    const s = parseObjectField(body.safetyDetails);
    item.safetyDetails = {
      ...item.safetyDetails.toObject(),
      equipmentType: s.equipmentType !== undefined ? String(s.equipmentType).trim() : item.safetyDetails.equipmentType,
      chargerBrandModel: s.chargerBrandModel !== undefined ? String(s.chargerBrandModel).trim() : item.safetyDetails.chargerBrandModel,
      hasDedicatedCircuit: s.hasDedicatedCircuit !== undefined ? Boolean(s.hasDedicatedCircuit) : item.safetyDetails.hasDedicatedCircuit,
      hasEarthing: s.hasEarthing !== undefined ? Boolean(s.hasEarthing) : item.safetyDetails.hasEarthing,
      hasRccbOrMcb: s.hasRccbOrMcb !== undefined ? Boolean(s.hasRccbOrMcb) : item.safetyDetails.hasRccbOrMcb,
      hasWeatherProtection: s.hasWeatherProtection !== undefined ? Boolean(s.hasWeatherProtection) : item.safetyDetails.hasWeatherProtection,
      hasPropertyPermission: s.hasPropertyPermission !== undefined ? Boolean(s.hasPropertyPermission) : item.safetyDetails.hasPropertyPermission,
      safetyNotes: s.safetyNotes !== undefined ? String(s.safetyNotes).trim() : item.safetyDetails.safetyNotes,
    };
  }

  if (body.latitude !== undefined && body.longitude !== undefined) {
    if (body.latitude === '' || body.longitude === '') {
      item.locationCoordinates = undefined;
    } else {
      const lat = Number(body.latitude);
      const lng = Number(body.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        return next(new AppError('Invalid latitude or longitude coordinates.', 400));
      }
      item.locationCoordinates = { type: 'Point', coordinates: [lng, lat] };
    }
  }

  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((f) => `/uploads/facilities/${f.filename}`);
    item.images = [...item.images, ...newImages].slice(0, 8);
  }

  if (body.isActive !== undefined) {
    item.isActive = Boolean(body.isActive);
  }

  await item.save();

  res.json({
    success: true,
    message: 'Charging facility updated successfully.',
    data: { chargingPoint: item },
  });
});

// PATCH /api/charging-points/:id/availability
const updateAvailability = asyncHandler(async (req, res, next) => {
  const { availabilityStatus } = req.body;
  if (!['available', 'unavailable', 'temporarily_closed'].includes(availabilityStatus)) {
    return next(new AppError('Availability status must be available, unavailable, or temporarily_closed.', 400));
  }

  const item = await ChargingPoint.findById(req.params.id);
  if (!item) return next(new AppError('Charging facility not found.', 404));

  if (req.user.role !== 'admin') {
    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider || String(item.providerId) !== String(provider._id)) {
      return next(new AppError('You are not authorized to update this facility.', 403));
    }
  }

  item.availabilityStatus = availabilityStatus;
  await item.save();

  res.json({
    success: true,
    message: `Availability updated to ${availabilityStatus.replace('_', ' ')}.`,
    data: { chargingPoint: item },
  });
});

// DELETE /api/charging-points/:id (soft deactivate by default; hard delete only with ?hard=true by admin)
const deleteChargingPoint = asyncHandler(async (req, res, next) => {
  const item = await ChargingPoint.findById(req.params.id);
  if (!item) return next(new AppError('Charging facility not found.', 404));

  if (req.user.role !== 'admin') {
    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider || String(item.providerId) !== String(provider._id)) {
      return next(new AppError('You are not authorized to remove this facility.', 403));
    }
  }

  if (req.user.role === 'admin' && req.query.hard === 'true') {
    await item.deleteOne();
    return res.json({ success: true, message: 'Charging facility permanently removed.' });
  }

  item.isActive = false;
  item.availabilityStatus = 'unavailable';
  await item.save();

  res.json({
    success: true,
    message: 'Charging facility deactivated successfully.',
    data: { chargingPoint: item },
  });
});

module.exports = {
  createChargingPoint,
  getChargingPoints,
  getMyFacilities,
  getChargingPointById,
  updateChargingPoint,
  updateAvailability,
  deleteChargingPoint,
};
