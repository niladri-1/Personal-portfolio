const express = require('express');
const { trackVisitor, heartbeat } = require('../controllers/visitor.controller');
const { visitorTrackLimiter, heartbeatLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

router.post('/track', visitorTrackLimiter, trackVisitor);
router.post('/heartbeat', heartbeatLimiter, heartbeat);

module.exports = router;
