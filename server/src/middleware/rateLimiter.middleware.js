const rateLimit = require('express-rate-limit');

const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.CONTACT_RATE_LIMIT) || 3,
  message: {
    success: false,
    message: 'Too many submissions. Please wait 15 minutes and try again.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

const githubRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 120,
  message: { success: false, message: 'Rate limit exceeded.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const visitorTrackLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.VISITOR_RATE_LIMIT) || 30,
  message: { success: false, message: 'Too many tracking requests.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

const heartbeatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many heartbeat requests.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.ADMIN_RATE_LIMIT) || 120,
  message: { success: false, message: 'Too many admin requests.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

const mediaSignLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many upload requests.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

const fileLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { success: false, message: 'Too many file requests.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

module.exports = {
  fileLimiter,
  contactRateLimiter,
  githubRateLimiter,
  globalRateLimiter,
  visitorTrackLimiter,
  heartbeatLimiter,
  adminLimiter,
  mediaSignLimiter,
};
