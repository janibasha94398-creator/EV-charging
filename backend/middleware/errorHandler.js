const AppError = require('../utils/AppError');
const env = require('../config/env');

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {});
    const fieldLabel = fields.length ? fields.join(', ') : 'value';
    message = `A record with this ${fieldLabel} already exists.`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details.length ? details[0].message : 'Validation failed.';
    errors = details;
  }

  // Multer file upload error
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `File exceeds maximum allowed size (${env.maxFileSizeMB} MB).`;
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded at once.';
    } else {
      message = err.message;
    }
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token.';
  }

  const payload = {
    success: false,
    message: statusCode >= 500 && env.nodeEnv === 'production' ? 'Something went wrong on the server.' : message,
  };

  if (errors) payload.errors = errors;
  if (env.nodeEnv !== 'production' && statusCode >= 500) {
    payload.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json(payload);
};

module.exports = { notFoundHandler, errorHandler };
