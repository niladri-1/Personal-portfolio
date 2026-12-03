const Profile = require('../models/Profile.model');
const Project = require('../models/Project.model');
const Certificate = require('../models/Certificate.model');
const Skill = require('../models/Skill.model');
const SkillCategory = require('../models/SkillCategory.model');
const Experience = require('../models/Experience.model');
const Education = require('../models/Education.model');
const SiteSettings = require('../models/SiteSettings.model');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/apiResponse');
const { MEDIA_PUBLIC_SELECT } = require('../services/media.service');

const pop = (...paths) => paths.map((path) => ({ path, select: MEDIA_PUBLIC_SELECT }));
const HIDDEN = '-legacyKey -createdAt';

const profile = asyncHandler(async (req, res) => {
  const doc = await Profile.findOne({ key: 'main' })
    .select('-key -createdAt')
    .populate(pop('profileImage', 'resume'))
    .lean();
  return ok(res, doc || {});
});

const projects = asyncHandler(async (req, res) => {
  const docs = await Project.find({ status: 'published' })
    .select(`${HIDDEN} -fullDescription -status`)
    .sort({ order: 1, createdAt: -1 })
    .populate(pop('thumbnail', 'images'))
    .lean();
  return ok(res, docs);
});

const projectBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new AppError(404, 'Project not found');
  const doc = await Project.findOne({ slug, status: 'published' })
    .select(`${HIDDEN} -status`)
    .populate(pop('thumbnail', 'images'))
    .lean();
  if (!doc) throw new AppError(404, 'Project not found');
  return ok(res, doc);
});

const certificates = asyncHandler(async (req, res) => {
  const docs = await Certificate.find({ status: 'published' })
    .select(`${HIDDEN} -status`)
    .sort({ order: 1, issueDate: -1 })
    .populate(pop('file'))
    .lean();
  return ok(res, docs);
});

const skills = asyncHandler(async (req, res) => {
  const [categories, items] = await Promise.all([
    SkillCategory.find({ visible: true }).select('name iconKey').sort({ order: 1, name: 1 }).lean(),
    Skill.find({ visible: true })
      .select('name category iconKey customIcon')
      .sort({ order: 1, name: 1 })
      .populate(pop('customIcon'))
      .lean(),
  ]);

  const grouped = new Map(categories.map((c) => [String(c._id), { ...c, items: [] }]));
  items.forEach((s) => {
    const group = grouped.get(String(s.category));
    if (group) group.items.push({ _id: s._id, name: s.name, iconKey: s.iconKey, customIcon: s.customIcon });
  });

  return ok(res, [...grouped.values()].filter((g) => g.items.length));
});

const experience = asyncHandler(async (req, res) => {
  const docs = await Experience.find({ status: 'published' })
    .select(`${HIDDEN} -status`)
    .sort({ order: 1, startDate: -1 })
    .populate(pop('logo', 'image', 'certificate'))
    .lean();
  return ok(res, docs);
});

const education = asyncHandler(async (req, res) => {
  const docs = await Education.find({ status: 'published' })
    .select(`${HIDDEN} -status`)
    .sort({ order: 1, startDate: -1 })
    .populate(pop('image', 'result'))
    .lean();
  return ok(res, docs);
});

const site = asyncHandler(async (req, res) => {
  const doc = await SiteSettings.findOne({ key: 'main' })
    .select('-key -createdAt')
    .populate(pop('defaultOgImage', 'navbar.logo', 'pages.ogImage'))
    .lean();
  return ok(res, doc || {});
});

module.exports = { profile, projects, projectBySlug, certificates, skills, experience, education, site };
