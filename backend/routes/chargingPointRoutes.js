const express = require('express');
const router = express.Router();
const cpController = require('../controllers/chargingPointController');
const { protect, authorize } = require('../middleware/auth');
const { uploadFacilityImages } = require('../middleware/upload');

// Public search & details
router.get('/', cpController.getChargingPoints);

// Provider facilities list (must be declared before /:id)
router.get('/my-facilities', protect, authorize('provider'), cpController.getMyFacilities);

router.get('/:id', cpController.getChargingPointById);

// Protected mutations
router.post('/', protect, authorize('provider'), uploadFacilityImages.array('images', 5), cpController.createChargingPoint);
router.put('/:id', protect, authorize('provider', 'admin'), uploadFacilityImages.array('images', 5), cpController.updateChargingPoint);
router.patch('/:id/availability', protect, authorize('provider', 'admin'), cpController.updateAvailability);
router.delete('/:id', protect, authorize('provider', 'admin'), cpController.deleteChargingPoint);

module.exports = router;
