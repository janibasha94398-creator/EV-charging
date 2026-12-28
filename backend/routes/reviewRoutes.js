const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.post('/', protect, reviewController.createReview);
router.get('/my/submitted', protect, reviewController.getMyReviews);
router.get('/:chargingPointId', reviewController.getReviewsForPoint);

module.exports = router;
