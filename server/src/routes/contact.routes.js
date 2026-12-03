const express = require('express');
const { submitContact } = require('../controllers/contact.controller');
const { contactRateLimiter } = require('../middleware/rateLimiter.middleware');
const {
  contactValidators,
  runContentFilter,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

const router = express.Router();

router.post(
  '/',
  contactRateLimiter,
  contactValidators,
  handleValidationErrors,
  runContentFilter,
  submitContact,
);

module.exports = router;
