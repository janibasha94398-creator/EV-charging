const mongoose = require('mongoose');

const chargingPointSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
      index: true,
    },
    facilityName: {
      type: String,
      required: [true, 'Facility name is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    facilityType: {
      type: String,
      enum: ['Residential', 'Apartment', 'Shop / Commercial', 'Office', 'Hotel / Cafe', 'Parking Hub', 'Other'],
      required: true,
      default: 'Residential',
    },
    address: {
      type: String,
      required: [true, 'Full address is required'],
      trim: true,
      maxlength: 350,
    },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true, index: true },
    area: { type: String, required: true, trim: true, index: true },
    pinCode: {
      type: String,
      required: [true, 'PIN code is required'],
      trim: true,
      match: [/^[1-9]\d{5}$/, 'Please provide a valid 6-digit Indian PIN code'],
      index: true,
    },
    locationCoordinates: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        validate: {
          validator(v) {
            if (!v || v.length === 0) return true;
            return (
              v.length === 2 &&
              v[0] >= -180 &&
              v[0] <= 180 &&
              v[1] >= -90 &&
              v[1] <= 90
            );
          },
          message: 'Coordinates must be [longitude, latitude] within valid bounds',
        },
      },
    },
    connectorTypes: {
      type: [String],
      required: [true, 'At least one connector type is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one connector type',
      },
      index: true,
    },
    supportedVehicles: {
      type: [String],
      required: [true, 'At least one supported vehicle type is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one supported vehicle type',
      },
      index: true,
    },
    powerKW: {
      type: Number,
      required: [true, 'Charging power in kW is required'],
      min: [0.5, 'Minimum charging power is 0.5 kW'],
      max: [500, 'Maximum charging power is 500 kW'],
      index: true,
    },
    pricePerKWh: {
      type: Number,
      required: [true, 'Price per kWh is required'],
      min: [1, 'Price per kWh must be at least ₹1'],
      max: [200, 'Price per kWh cannot exceed ₹200'],
      index: true,
    },
    operatingHours: {
      openTime: { type: String, default: '06:00' },
      closeTime: { type: String, default: '22:00' },
      is24Hours: { type: Boolean, default: false },
      daysOpen: {
        type: [String],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      },
    },
    parkingAvailable: {
      type: Boolean,
      default: true,
    },
    parkingDetails: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    chargingPointCount: {
      type: Number,
      default: 1,
      min: [1, 'Must have at least 1 charging point'],
      max: [50, 'Maximum 50 points per facility listing'],
    },
    safetyDetails: {
      equipmentType: {
        type: String,
        required: [true, 'Describe the charging equipment installed'],
        trim: true,
        maxlength: 200,
      },
      chargerBrandModel: { type: String, trim: true, maxlength: 140, default: '' },
      hasDedicatedCircuit: { type: Boolean, default: false },
      hasEarthing: { type: Boolean, default: false },
      hasRccbOrMcb: { type: Boolean, default: false },
      hasWeatherProtection: { type: Boolean, default: false },
      hasPropertyPermission: { type: Boolean, default: false },
      safetyNotes: { type: String, trim: true, maxlength: 600, default: '' },
    },
    images: {
      type: [String],
      default: [],
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'unavailable', 'temporarily_closed'],
      default: 'available',
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

// Geospatial sparse index (only indexes docs that have coordinates)
chargingPointSchema.index({ locationCoordinates: '2dsphere' }, { sparse: true });
// Compound search indexes
chargingPointSchema.index({ pinCode: 1, availabilityStatus: 1, isActive: 1 });
chargingPointSchema.index({ state: 1, district: 1, city: 1, area: 1 });
chargingPointSchema.index({ facilityName: 'text', city: 'text', area: 'text', district: 'text', state: 'text', pinCode: 'text' });

module.exports = mongoose.model('ChargingPoint', chargingPointSchema);
