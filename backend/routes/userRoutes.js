const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { uploadProfileImage } = require('../middleware/upload');

router.use(protect);
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.post('/profile/avatar', uploadProfileImage.single('avatar'), userController.uploadAvatar);
router.post('/vehicles', userController.addVehicle);
router.delete('/vehicles/:vehicleId', userController.removeVehicle);

module.exports = router;
