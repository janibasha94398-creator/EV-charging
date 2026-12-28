const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');

// Public slot lookup for availability display
router.get('/slots/:chargingPointId', bookingController.getBookedSlots);

router.use(protect);
router.post('/', authorize('customer', 'provider'), bookingController.createBooking);
router.get('/my-bookings', bookingController.getMyBookings);
router.get('/provider-bookings', authorize('provider'), bookingController.getProviderBookings);
router.get('/:id', bookingController.getBookingById);
router.patch('/:id/status', authorize('provider', 'admin'), bookingController.updateBookingStatus);
router.patch('/:id/cancel', bookingController.cancelBooking);
router.patch('/:id/payment', bookingController.recordPaymentReference);

module.exports = router;
