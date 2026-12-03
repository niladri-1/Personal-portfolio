const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const routes = require('./routes');
const connectDB = require('./config/db');
const { allowedOrigins } = require('./config/env');
const AppError = require('./utils/AppError');
const { notFound, errorHandler } = require('./middleware/error.middleware');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
    referrerPolicy: { policy: 'no-referrer' },
  }),
);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins().includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 600,
  }),
);

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch {
    next(new AppError(503, 'Service temporarily unavailable'));
  }
});

app.use('/api/v1/admin', express.json({ limit: '100kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(mongoSanitize());

app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
