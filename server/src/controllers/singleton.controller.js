const Profile = require('../models/Profile.model');
const SiteSettings = require('../models/SiteSettings.model');
const asyncHandler = require('../utils/asyncHandler');
const { audit } = require('../utils/audit');
const { ok } = require('../utils/apiResponse');
const { pick } = require('../utils/pick');
const { assertMediaRefs, MEDIA_ADMIN_SELECT } = require('../services/media.service');

const PROFILE_FIELDS = [
  'name', 'title', 'heroHeadline', 'shortIntro', 'footerBlurb', 'aboutParagraphs',
  'quickFacts', 'interests', 'achievements', 'profileImage', 'resume', 'email', 'phone',
  'whatsapp', 'location', 'timezone', 'officeHours', 'social',
];

const SETTINGS_FIELDS = ['siteName', 'baseUrl', 'twitterHandle', 'defaultOgImage', 'navbar', 'pages'];

const applyBody = (doc, body, nestedKeys) => {
  Object.entries(body).forEach(([key, value]) => {
    if (nestedKeys.includes(key) && value && typeof value === 'object' && !Array.isArray(value)) {
      Object.entries(value).forEach(([subKey, subValue]) => {
        if (/^[A-Za-z]+$/.test(subKey)) doc.set(`${key}.${subKey}`, subValue);
      });
    } else {
      doc.set(key, value);
    }
  });
};

const profilePopulate = ['profileImage', 'resume'].map((path) => ({
  path,
  select: MEDIA_ADMIN_SELECT,
}));

const settingsPopulate = ['defaultOgImage', 'navbar.logo', 'pages.ogImage'].map((path) => ({
  path,
  select: MEDIA_ADMIN_SELECT,
}));

const getProfile = asyncHandler(async (req, res) => {
  const profile = await Profile.findOne({ key: 'main' }).populate(profilePopulate).lean();
  return ok(res, profile || {});
});

const updateProfile = asyncHandler(async (req, res) => {
  const body = pick(req.body, PROFILE_FIELDS);
  await assertMediaRefs([body.profileImage, body.resume]);

  const doc = (await Profile.findOne({ key: 'main' })) || new Profile({ key: 'main' });
  applyBody(doc, body, ['social', 'officeHours']);
  await doc.save();

  await audit(req, { action: 'Profile.update', entity: 'Profile', entityId: doc._id });
  return ok(res, await Profile.findById(doc._id).populate(profilePopulate).lean());
});

const getSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.findOne({ key: 'main' }).populate(settingsPopulate).lean();
  return ok(res, settings || {});
});

const updateSettings = asyncHandler(async (req, res) => {
  const body = pick(req.body, SETTINGS_FIELDS);
  const pageImages = Array.isArray(body.pages) ? body.pages.map((p) => p && p.ogImage) : [];
  await assertMediaRefs([body.defaultOgImage, body.navbar && body.navbar.logo, ...pageImages]);

  const doc = (await SiteSettings.findOne({ key: 'main' })) || new SiteSettings({ key: 'main' });
  applyBody(doc, body, ['navbar']);
  await doc.save();

  await audit(req, {
    action: 'Settings.update',
    entity: 'SiteSettings',
    entityId: doc._id,
    meta: { fields: Object.keys(body) },
  });
  return ok(res, await SiteSettings.findById(doc._id).populate(settingsPopulate).lean());
});

module.exports = { getProfile, updateProfile, getSettings, updateSettings };
