const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/', complaintController.createComplaint);
router.get('/my-complaints', complaintController.getMyComplaints);

module.exports = router;
