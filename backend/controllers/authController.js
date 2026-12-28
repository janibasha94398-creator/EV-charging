const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Provider = require('../models/Provider');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const { normalizePhone, isValidEmail } = require('../utils/phone');
const { sendEmail } = require('../services/emailService');
const env = require('../config/env');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// POST /api/auth/register
// Security rule: public registration can ONLY create 'customer' or 'provider' accounts, NEVER 'admin'.
const register = asyncHandler(async (req, res, next) => {
  const { name, email, phone, password, role } = req.body;

  if (!name || name.trim().length < 2) {
    return next(new AppError('Please provide your full name (at least 2 characters).', 400));
  }
  if (!isValidEmail(email)) {
    return next(new AppError('Please provide a valid email address.', 400));
  }
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return next(new AppError('Please provide a valid 10-digit Indian mobile number.', 400));
  }
  if (!password || String(password).length < 8) {
    return next(new AppError('Password must be at least 8 characters long.', 400));
  }

  // Strictly block admin self-registration
  if (role && role === 'admin') {
    return next(new AppError('Administrator accounts cannot be created via public registration.', 403));
  }
  const assignedRole = role === 'provider' ? 'provider' : 'customer';

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const verifyToken = crypto.randomBytes(24).toString('hex');

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    role: assignedRole,
    emailVerificationToken: hashToken(verifyToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    isEmailVerified: false,
    lastLoginAt: new Date(),
  });

  // Optionally send verification email if SMTP is configured
  const verifyUrl = `${env.clientUrl}/login?verifyToken=${verifyToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your ChargeShare account',
    text: `Welcome to ChargeShare, ${user.name}! Verify your email here: ${verifyUrl}`,
    html: `<p>Welcome to <strong>ChargeShare</strong>, ${user.name}!</p><p><a href="${verifyUrl}">Click here to verify your email</a>.</p>`,
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      token,
      user: user.toSafeObject(),
      providerProfile: null,
    },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return next(new AppError('Email and password are required.', 400));
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been suspended. Please contact the administrator.', 403));
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  let providerProfile = null;
  if (user.role === 'provider') {
    providerProfile = await Provider.findOne({ userId: user._id });
  }

  res.json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      token,
      user: user.toSafeObject(),
      providerProfile,
    },
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully. Please clear your session token on the client.',
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  let providerProfile = null;
  if (req.user.role === 'provider') {
    providerProfile = await Provider.findOne({ userId: req.user._id });
  }

  res.json({
    success: true,
    data: {
      user: req.user.toSafeObject(),
      providerProfile,
    },
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;
  if (!isValidEmail(email)) {
    return next(new AppError('Please provide a valid email address.', 400));
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  // Always respond neutrally to prevent email enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account with that email exists, password reset instructions have been sent.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = hashToken(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  const emailResult = await sendEmail({
    to: user.email,
    subject: 'ChargeShare — Password Reset Request',
    text: `Reset your ChargeShare password within 30 minutes: ${resetUrl}`,
    html: `<p>You requested a password reset for ChargeShare.</p><p><a href="${resetUrl}">Reset Password</a> (expires in 30 minutes).</p>`,
  });

  const responsePayload = {
    success: true,
    message: 'If an account with that email exists, password reset instructions have been sent.',
  };

  // In non-production when SMTP isn't configured, return dev preview link for academic testing
  if (env.nodeEnv !== 'production' && !emailResult.sent) {
    responsePayload.devResetInfo = {
      note: 'SMTP is not configured. In development mode only, use this token/URL to test password reset.',
      resetUrl,
      token: rawToken,
    };
  }

  res.json(responsePayload);
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password } = req.body;
  if (!token || !password) {
    return next(new AppError('Reset token and new password are required.', 400));
  }
  if (String(password).length < 8) {
    return next(new AppError('New password must be at least 8 characters long.', 400));
  }

  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    return next(new AppError('Password reset token is invalid or has expired.', 400));
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password reset successful. You can now log in with your new password.',
  });
});

// POST /api/auth/verify-email
const verifyEmail = asyncHandler(async (req, res, next) => {
  const { token } = req.body;
  if (!token) {
    return next(new AppError('Verification token is required.', 400));
  }

  const user = await User.findOne({
    emailVerificationToken: hashToken(token),
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    return next(new AppError('Verification link is invalid or has expired.', 400));
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email verified successfully.',
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  verifyEmail,
};
