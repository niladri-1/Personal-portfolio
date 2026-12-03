const Media = require('../models/Media.model');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { audit } = require('../utils/audit');
const { ok, created, paginated, parsePagination } = require('../utils/apiResponse');
const { cleanString, searchFilter } = require('../utils/pick');
const { FOLDERS } = require('../config/cloudinary');
const {
  signUpload,
  registerUpload,
  deleteMedia,
  findUsage,
  streamDocument,
} = require('../services/media.service');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 24, maxLimit: 60 });
  const filter = { status: 'active', ...(searchFilter(cleanString(req.query.q), ['originalFilename', 'publicId', 'alt']) || {}) };
  if (['image', 'document'].includes(req.query.kind)) filter.kind = req.query.kind;
  if (FOLDERS.includes(req.query.purpose)) filter.purpose = req.query.purpose;

  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Media.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});

const sign = asyncHandler(async (req, res) => {
  const { kind, purpose } = req.body || {};
  return ok(res, signUpload({ kind, purpose }));
});

const register = asyncHandler(async (req, res) => {
  const { publicId, kind, purpose, alt, originalFilename } = req.body || {};
  const media = await registerUpload({
    publicId,
    kind,
    purpose,
    alt,
    originalFilename,
    actorId: req.admin.userId,
  });
  await audit(req, {
    action: 'Media.upload',
    entity: 'Media',
    entityId: media._id,
    meta: { kind, purpose, bytes: media.bytes },
  });
  return created(res, media.toObject());
});

const updateAlt = asyncHandler(async (req, res) => {
  const alt = cleanString((req.body || {}).alt, 200);
  const doc = await Media.findOneAndUpdate(
    { _id: req.params.id, status: 'active' },
    { alt },
    { new: true },
  ).lean();
  if (!doc) throw new AppError(404, 'Media not found');
  return ok(res, doc);
});

const usage = asyncHandler(async (req, res) => ok(res, { usedBy: await findUsage(req.params.id) }));

const file = asyncHandler(async (req, res) => {
  const media = await Media.findOne({ _id: req.params.id, kind: 'document', status: 'active' });
  if (!media) throw new AppError(404, 'Document not found');
  await streamDocument(media, res, { cache: 'private, no-store' });
});

const remove = asyncHandler(async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) throw new AppError(404, 'Media not found');
  try {
    await deleteMedia(media);
  } catch (err) {
    await audit(req, {
      action: 'Media.delete',
      entity: 'Media',
      entityId: req.params.id,
      outcome: 'failure',
      meta: { reason: err.message },
    });
    throw err;
  }
  await audit(req, { action: 'Media.delete', entity: 'Media', entityId: req.params.id });
  return ok(res, { deleted: true });
});

module.exports = { list, sign, register, updateAlt, usage, file, remove };
