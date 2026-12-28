const mongoose = require('mongoose');

const favouriteSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    chargingPointId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChargingPoint',
      required: true,
    },
  },
  { timestamps: true }
);

favouriteSchema.index({ customerId: 1, chargingPointId: 1 }, { unique: true });

module.exports = mongoose.model('Favourite', favouriteSchema);
