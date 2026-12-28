const mongoose = require('mongoose');

const verificationDocumentSchema = new mongoose.Schema(
  {
    documentType: {
      type: String,
      enum: ['id_proof', 'address_proof', 'equipment_certificate', 'property_permission', 'electricity_bill', 'other'],
      required: true,
    },
    label: { type: String, trim: true, maxlength: 120 },
    filePath: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const providerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    businessName: {
      type: String,
      required: [true, 'Provider / facility display name is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      maxlength: 20,
    },
    publicContactAllowed: {
      type: Boolean,
      default: true,
    },
    upiId: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      maxlength: 300,
    },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true, index: true },
    area: { type: String, required: true, trim: true, index: true },
    pinCode: { type: String, required: true, trim: true, index: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    verificationNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    verifiedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verificationDocuments: {
      type: [verificationDocumentSchema],
      select: false, // Never expose private documents in public queries
      default: [],
    },
  },
  { timestamps: true }
);

providerSchema.index({ state: 1, district: 1, city: 1, pinCode: 1 });

module.exports = mongoose.model('Provider', providerSchema);
