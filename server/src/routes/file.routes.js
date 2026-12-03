const express = require('express');
const Media = require('../models/Media.model');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { fileLimiter } = require('../middleware/rateLimiter.middleware');
const { validateObjectId } = require('../middleware/params.middleware');
const { findUsage, streamDocument } = require('../services/media.service');

const router = express.Router();

router.param('id', validateObjectId);

router.get(
  '/:id',
  fileLimiter,
  asyncHandler(async (req, res) => {
    const media = await Media.findOne({ _id: req.params.id, kind: 'document', status: 'active' });
    if (!media || (await findUsage(media._id)).length === 0) {
      throw new AppError(404, 'Document not found');
    }
    await streamDocument(media, res);
  }),
);

module.exports = router;
