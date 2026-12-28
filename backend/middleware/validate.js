const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const handleValidation = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return next(new AppError(errors[0].message, 400, errors));
  }
  next();
};

module.exports = handleValidation;
