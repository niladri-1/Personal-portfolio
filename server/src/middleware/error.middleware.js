const { isProd } = require('../config/env');

const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors && Array.isArray(err.errors) ? err.errors : undefined;

  if (err.name === 'ValidationError' && err.errors && !Array.isArray(err.errors)) {
    status = 422;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    const fromPattern = Object.keys(err.keyPattern || err.keyValue || {}).pop();
    const fromMessage = String(err.message || '').match(/index:\s+(?:\S+\.)?\$?([A-Za-z0-9_.]+?)_-?1\b/);
    const field = fromPattern || (fromMessage && fromMessage[1].split('_').pop());
    message = field ? `${field} already exists` : 'A record with the same unique value already exists';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  } else if (err.name === 'MongooseServerSelectionError') {
    status = 503;
    message = 'Database unavailable';
  }

  if (status >= 500) {
    console.error('[error]', req.method, req.originalUrl.split('?')[0], err.stack || err.message);
    if (isProd() && err.name !== 'AppError') {
      message = status === 503 ? message : 'Internal server error';
      errors = undefined;
    }
  }

  res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
};

module.exports = { notFound, errorHandler };
