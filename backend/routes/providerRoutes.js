const express = require('express');
const router = express.Router();
const providerController = require('../controllers/providerController');
const { protect, authorize } = require('../middleware/auth');
const { uploadVerificationDocs } = require('../middleware/upload');

router.use(protect);
router.post('/register', authorize('customer', 'provider'), providerController.registerProvider);
router.get('/profile', authorize('provider', 'admin'), providerController.getProviderProfile);
router.put('/profile', authorize('provider'), providerController.updateProviderProfile);
router.post('/documents', authorize('provider'), uploadVerificationDocs.array('documents', 5), providerController.uploadDocuments);
router.get('/dashboard', authorize('provider'), providerController.getProviderDashboard);
router.get('/reviews', authorize('provider'), providerController.getProviderReviews);

module.exports = router;
