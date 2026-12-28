const User = require('../models/User');
const Provider = require('../models/Provider');
const ChargingPoint = require('../models/ChargingPoint');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');
const { formatTelLink, formatWhatsAppLink } = require('../utils/phone');

// GET /api/public/overview
// Returns ONLY actual MongoDB records — zero fabricated numbers or fake testimonials
const getPublicOverview = asyncHandler(async (req, res) => {
  const [
    totalFacilities,
    verifiedProviders,
    totalCustomers,
    completedSessions,
    distinctCities,
    featuredRaw,
    realReviews,
  ] = await Promise.all([
    ChargingPoint.countDocuments({ isActive: true }),
    Provider.countDocuments({ verificationStatus: 'approved' }),
    User.countDocuments({ role: 'customer', isActive: true }),
    Booking.countDocuments({ status: 'completed' }),
    ChargingPoint.distinct('city', { isActive: true }),
    ChargingPoint.find({ isActive: true })
      .sort({ verificationStatus: -1, averageRating: -1, createdAt: -1 })
      .limit(6)
      .populate('providerId', 'businessName contactNumber publicContactAllowed city area pinCode verificationStatus'),
    Review.find({ comment: { $ne: '' }, rating: { $gte: 4 } })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('customerId', 'name')
      .populate('chargingPointId', 'facilityName city'),
  ]);

  const featuredFacilities = featuredRaw.map((cp) => {
    const obj = cp.toObject();
    const prov = obj.providerId;
    if (prov && prov.publicContactAllowed !== false && prov.contactNumber) {
      const msg = `Hello, I found your charging facility "${obj.facilityName}" on ChargeShare. I would like to know about charging availability and booking.`;
      obj.contact = {
        allowed: true,
        phoneDisplay: prov.contactNumber,
        telLink: formatTelLink(prov.contactNumber),
        whatsappLink: formatWhatsAppLink(prov.contactNumber, msg),
      };
    } else {
      obj.contact = { allowed: false };
    }
    return obj;
  });

  res.json({
    success: true,
    data: {
      stats: {
        totalFacilities,
        verifiedProviders,
        totalCustomers,
        completedSessions,
        citiesCovered: distinctCities.length,
      },
      featuredFacilities,
      testimonials: realReviews,
    },
  });
});

module.exports = { getPublicOverview };
