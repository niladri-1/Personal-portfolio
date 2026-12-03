const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const validateObjectId = (req, res, next, value) => {
  if (!mongoose.isValidObjectId(value) || String(value).length !== 24) {
    return next(new AppError(400, 'Invalid id'));
  }
  return next();
};

const noStore = (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
};

const cachePublic = (req, res, next) => {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  next();
};

module.exports = { validateObjectId, noStore, cachePublic };
