const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter, sensitiveLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/logout', authController.logout);
router.get('/me', protect, authController.getMe);
router.post('/forgot-password', sensitiveLimiter, authController.forgotPassword);
router.post('/reset-password', sensitiveLimiter, authController.resetPassword);
router.post('/verify-email', sensitiveLimiter, authController.verifyEmail);

module.exports = router;
