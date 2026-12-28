const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.post('/start', authorize('provider'), sessionController.startSession);
router.post('/complete', authorize('provider'), sessionController.completeSession);
router.get('/history', sessionController.getSessionHistory);

module.exports = router;
