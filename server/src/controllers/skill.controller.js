const Skill = require('../models/Skill.model');
const SkillCategory = require('../models/SkillCategory.model');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { audit } = require('../utils/audit');
const { ok, created } = require('../utils/apiResponse');
const { pick } = require('../utils/pick');
const { assertMediaRefs, MEDIA_ADMIN_SELECT } = require('../services/media.service');

const SKILL_FIELDS = ['name', 'category', 'iconKey', 'customIcon', 'order', 'visible'];
const CATEGORY_FIELDS = ['name', 'iconKey', 'order', 'visible'];
const iconPopulate = { path: 'customIcon', select: MEDIA_ADMIN_SELECT };

const list = asyncHandler(async (req, res) => {
  const [categories, skills] = await Promise.all([
    SkillCategory.find().sort({ order: 1, name: 1 }).lean(),
    Skill.find().sort({ order: 1, name: 1 }).populate(iconPopulate).lean(),
  ]);
  return ok(res, { categories, skills });
});

const assertCategory = async (id) => {
  if (!id || !(await SkillCategory.exists({ _id: id }))) {
    throw new AppError(422, 'Category does not exist');
  }
};

const createSkill = asyncHandler(async (req, res) => {
  const body = pick(req.body, SKILL_FIELDS);
  await assertCategory(body.category);
  await assertMediaRefs([body.customIcon]);
  const doc = await Skill.create(body);
  await audit(req, { action: 'Skill.create', entity: 'Skill', entityId: doc._id });
  return created(res, await Skill.findById(doc._id).populate(iconPopulate).lean());
});

const updateSkill = asyncHandler(async (req, res) => {
  const doc = await Skill.findById(req.params.id);
  if (!doc) throw new AppError(404, 'Skill not found');
  const body = pick(req.body, SKILL_FIELDS);
  if (body.category) await assertCategory(body.category);
  await assertMediaRefs([body.customIcon]);
  doc.set(body);
  await doc.save();
  await audit(req, { action: 'Skill.update', entity: 'Skill', entityId: doc._id });
  return ok(res, await Skill.findById(doc._id).populate(iconPopulate).lean());
});

const deleteSkill = asyncHandler(async (req, res) => {
  const { deletedCount } = await Skill.deleteOne({ _id: req.params.id });
  if (!deletedCount) throw new AppError(404, 'Skill not found');
  await audit(req, { action: 'Skill.delete', entity: 'Skill', entityId: req.params.id });
  return ok(res, { deleted: true });
});

const createCategory = asyncHandler(async (req, res) => {
  const doc = await SkillCategory.create(pick(req.body, CATEGORY_FIELDS));
  await audit(req, { action: 'SkillCategory.create', entity: 'SkillCategory', entityId: doc._id });
  return created(res, doc.toObject());
});

const updateCategory = asyncHandler(async (req, res) => {
  const doc = await SkillCategory.findById(req.params.id);
  if (!doc) throw new AppError(404, 'Category not found');
  doc.set(pick(req.body, CATEGORY_FIELDS));
  await doc.save();
  await audit(req, { action: 'SkillCategory.update', entity: 'SkillCategory', entityId: doc._id });
  return ok(res, doc.toObject());
});

const deleteCategory = asyncHandler(async (req, res) => {
  if (await Skill.exists({ category: req.params.id })) {
    throw new AppError(409, 'Category still contains skills. Move or delete them first.');
  }
  const { deletedCount } = await SkillCategory.deleteOne({ _id: req.params.id });
  if (!deletedCount) throw new AppError(404, 'Category not found');
  await audit(req, { action: 'SkillCategory.delete', entity: 'SkillCategory', entityId: req.params.id });
  return ok(res, { deleted: true });
});

module.exports = {
  list,
  createSkill,
  updateSkill,
  deleteSkill,
  createCategory,
  updateCategory,
  deleteCategory,
};
