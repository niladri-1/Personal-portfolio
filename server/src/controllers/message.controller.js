const Contact = require('../models/Contact.model');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { audit } = require('../utils/audit');
const { ok, paginated, parsePagination } = require('../utils/apiResponse');
const { cleanString, searchFilter } = require('../utils/pick');

const STATUSES = ['unread', 'read', 'replied'];

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 15 });
  const filter =
    searchFilter(cleanString(req.query.q), ['name', 'email', 'subject', 'message']) || {};
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const [items, total] = await Promise.all([
    Contact.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Contact.countDocuments(filter),
  ]);
  return paginated(res, items, { page, limit, total });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw new AppError(422, 'Invalid status');

  const { matchedCount } = await Contact.updateOne(
    { _id: req.params.id },
    { status, readAt: status === 'unread' ? null : new Date() },
    { runValidators: true },
  );
  if (!matchedCount) throw new AppError(404, 'Message not found');
  const doc = await Contact.findById(req.params.id).lean();

  await audit(req, { action: 'Message.status', entity: 'Contact', entityId: doc._id, meta: { status } });
  return ok(res, doc);
});

const remove = asyncHandler(async (req, res) => {
  const { deletedCount } = await Contact.deleteOne({ _id: req.params.id });
  if (!deletedCount) throw new AppError(404, 'Message not found');
  await audit(req, { action: 'Message.delete', entity: 'Contact', entityId: req.params.id });
  return ok(res, { deleted: true });
});

module.exports = { list, updateStatus, remove };
