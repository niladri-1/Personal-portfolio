const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { audit } = require('../utils/audit');
const { ok, created, paginated, parsePagination } = require('../utils/apiResponse');
const { pick, cleanString, searchFilter } = require('../utils/pick');
const { assertMediaRefs, MEDIA_ADMIN_SELECT } = require('../services/media.service');

const mediaIdsFrom = (body, mediaFields) =>
  mediaFields.flatMap((field) => {
    const value = body[field];
    if (Array.isArray(value)) return value;
    return value ? [value] : [];
  });

const createCrudController = ({ Model, entity, fields, mediaFields = [], searchFields, sort }) => {
  const populate = mediaFields.map((path) => ({ path, select: MEDIA_ADMIN_SELECT }));
  const load = (id) => Model.findById(id).populate(populate).lean();

  const list = asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
    const filter = searchFilter(cleanString(req.query.q), searchFields) || {};
    if (['draft', 'published'].includes(req.query.status)) filter.status = req.query.status;

    const [items, total] = await Promise.all([
      Model.find(filter).sort(sort).skip(skip).limit(limit).populate(populate).lean(),
      Model.countDocuments(filter),
    ]);
    return paginated(res, items, { page, limit, total });
  });

  const getOne = asyncHandler(async (req, res) => {
    const item = await load(req.params.id);
    if (!item) throw new AppError(404, `${entity} not found`);
    return ok(res, item);
  });

  const create = asyncHandler(async (req, res) => {
    const body = pick(req.body, fields);
    await assertMediaRefs(mediaIdsFrom(body, mediaFields));
    const doc = await Model.create(body);
    await audit(req, { action: `${entity}.create`, entity, entityId: doc._id });
    return created(res, await load(doc._id));
  });

  const update = asyncHandler(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new AppError(404, `${entity} not found`);
    const body = pick(req.body, fields);
    await assertMediaRefs(mediaIdsFrom(body, mediaFields));
    doc.set(body);
    await doc.save();
    await audit(req, {
      action: `${entity}.update`,
      entity,
      entityId: doc._id,
      meta: { fields: Object.keys(body) },
    });
    return ok(res, await load(doc._id));
  });

  const remove = asyncHandler(async (req, res) => {
    const { deletedCount } = await Model.deleteOne({ _id: req.params.id });
    if (!deletedCount) throw new AppError(404, `${entity} not found`);
    await audit(req, { action: `${entity}.delete`, entity, entityId: req.params.id });
    return ok(res, { deleted: true });
  });

  return { list, getOne, create, update, remove };
};

module.exports = createCrudController;
