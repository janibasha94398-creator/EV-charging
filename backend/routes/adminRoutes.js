const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.get('/providers', adminController.getProviders);
router.patch('/providers/:id/verification', adminController.updateProviderVerification);
router.get('/documents/:filename', adminController.downloadVerificationDocument);
router.get('/charging-points', adminController.getChargingPoints);
router.patch('/charging-points/:id/verification', adminController.updateFacilityVerification);
router.get('/bookings', adminController.getBookings);
router.get('/complaints', adminController.getComplaints);
router.patch('/complaints/:id', adminController.resolveComplaint);

module.exports = router;
