const Project = require('../models/Project.model');
const Certificate = require('../models/Certificate.model');
const Skill = require('../models/Skill.model');
const Experience = require('../models/Experience.model');
const Education = require('../models/Education.model');
const Contact = require('../models/Contact.model');
const Visitor = require('../models/Visitor.model');
const AuditLog = require('../models/AuditLog.model');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/apiResponse');

const MAX_VISITORS = 10000;

const me = asyncHandler(async (req, res) => ok(res, { admin: true, userId: req.admin.userId }));

const dashboard = asyncHandler(async (req, res) => {
  const [projects, certificates, skills, experience, education, messages, unreadMessages, visitors, recentActivity] =
    await Promise.all([
      Project.countDocuments(),
      Certificate.countDocuments(),
      Skill.countDocuments(),
      Experience.countDocuments(),
      Education.countDocuments(),
      Contact.countDocuments(),
      Contact.countDocuments({ status: 'unread' }),
      Visitor.countDocuments(),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).select('action entity outcome createdAt').lean(),
    ]);

  return ok(res, {
    counts: { projects, certificates, skills, experience, education, messages, unreadMessages, visitors },
    recentActivity,
  });
});

const visitors = asyncHandler(async (req, res) => {
  const data = await Visitor.find().sort({ firstVisitDate: -1 }).limit(MAX_VISITORS).lean();
  return res.json({ success: true, total: data.length, data });
});

module.exports = { me, dashboard, visitors };
