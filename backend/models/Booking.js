const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
      index: true,
    },
    chargingPointId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChargingPoint',
      required: true,
      index: true,
    },
    vehicleDetails: {
      vehicleType: { type: String, required: true, trim: true },
      brand: { type: String, trim: true, default: '' },
      model: { type: String, trim: true, default: '' },
      registrationNumber: { type: String, trim: true, uppercase: true, default: '' },
      connectorType: { type: String, trim: true, default: '' },
    },
    bookingDate: {
      type: String, // YYYY-MM-DD
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Booking date must be YYYY-MM-DD'],
      index: true,
    },
    startTime: {
      type: String, // HH:mm
      required: true,
      match: [/^\d{2}:\d{2}$/, 'Start time must be HH:mm'],
    },
    endTime: {
      type: String, // HH:mm
      required: true,
      match: [/^\d{2}:\d{2}$/, 'End time must be HH:mm'],
    },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date, required: true, index: true },
    requestedUnits: {
      type: Number,
      required: true,
      min: [0.5, 'Minimum booking is 0.5 kWh'],
      max: [300, 'Maximum booking is 300 kWh'],
    },
    pricePerKWhSnapshot: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedCost: {
      type: Number,
      required: true,
      min: 0,
    },
    finalUnits: {
      type: Number,
      default: null,
      min: 0,
    },
    finalCost: {
      type: Number,
      default: null,
      min: 0,
    },
    measurementType: {
      type: String,
      enum: ['estimated', 'manual_provider_entry', 'meter_verified'],
      default: 'estimated',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'confirmed', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    customerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    providerNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'gateway_pending'],
      default: 'cash',
    },
    paymentReference: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'pending_verification', 'paid', 'refunded'],
      default: 'unpaid',
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancelReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

bookingSchema.index({ chargingPointId: 1, bookingDate: 1, status: 1 });
bookingSchema.index({ chargingPointId: 1, startAt: 1, endAt: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
