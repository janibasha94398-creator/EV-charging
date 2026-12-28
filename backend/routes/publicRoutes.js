const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/overview', publicController.getPublicOverview);

module.exports = router;
