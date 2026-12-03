const express = require('express');
const contactRoutes = require('./contact.routes');
const visitorRoutes = require('./visitor.routes');
const publicRoutes = require('./public.routes');
const adminRoutes = require('./admin.routes');
const fileRoutes = require('./file.routes');
const { globalRateLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

router.use(globalRateLimiter);

router.get('/health', (req, res) =>
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  }),
);

router.use('/contact', contactRoutes);
router.use('/visitors', visitorRoutes);
router.use('/admin', adminRoutes);
router.use('/files', fileRoutes);
router.use('/', publicRoutes);

module.exports = router;
