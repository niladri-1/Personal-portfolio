const { Readable } = require('stream');
const mongoose = require('mongoose');
const Media = require('../models/Media.model');
const Profile = require('../models/Profile.model');
const Project = require('../models/Project.model');
const Certificate = require('../models/Certificate.model');
const Skill = require('../models/Skill.model');
const Experience = require('../models/Experience.model');
const Education = require('../models/Education.model');
const SiteSettings = require('../models/SiteSettings.model');
const { cloudinary, getRule, folderPath, isAllowedFolder } = require('../config/cloudinary');
const AppError = require('../utils/AppError');

const USAGE = [
  [Profile, 'Profile', ['profileImage', 'resume']],
  [Project, 'Project', ['thumbnail', 'images']],
  [Certificate, 'Certificate', ['file']],
  [Skill, 'Skill', ['customIcon']],
  [Experience, 'Experience', ['logo', 'image', 'certificate']],
  [Education, 'Education', ['image', 'result']],
  [SiteSettings, 'Settings', ['defaultOgImage', 'navbar.logo', 'pages.ogImage']],
];

const MEDIA_PUBLIC_SELECT = 'secureUrl kind format alt width height';
const MEDIA_ADMIN_SELECT =
  'secureUrl publicId kind format alt width height bytes originalFilename';

const assertMediaRefs = async (ids) => {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  if (!unique.length) return;
  if (unique.some((id) => !mongoose.isValidObjectId(id))) {
    throw new AppError(422, 'Invalid media reference');
  }
  const count = await Media.countDocuments({ _id: { $in: unique }, status: 'active' });
  if (count !== unique.length) throw new AppError(422, 'One or more media files do not exist');
};

const findUsage = async (mediaId) => {
  const results = await Promise.all(
    USAGE.map(async ([Model, label, paths]) => {
      const hit = await Model.exists({ $or: paths.map((p) => ({ [p]: mediaId })) });
      return hit ? label : null;
    }),
  );
  return results.filter(Boolean);
};

const destroyAsset = (publicId, resourceType) =>
  cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });

const signUpload = ({ kind, purpose }) => {
  const rule = getRule(kind);
  if (!rule) throw new AppError(422, 'Unsupported media kind');
  if (!isAllowedFolder(purpose)) throw new AppError(422, 'Unsupported folder');

  const params = {
    allowed_formats: rule.formats.join(','),
    folder: folderPath(purpose),
    timestamp: Math.round(Date.now() / 1000),
  };
  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET);

  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${rule.resourceType}/upload`,
    fields: { ...params, api_key: process.env.CLOUDINARY_API_KEY, signature },
    maxBytes: rule.maxBytes,
  };
};

const registerUpload = async ({ publicId, kind, purpose, alt = '', originalFilename = '', actorId }) => {
  const rule = getRule(kind);
  if (!rule) throw new AppError(422, 'Unsupported media kind');
  if (!isAllowedFolder(purpose)) throw new AppError(422, 'Unsupported folder');

  const prefix = `${folderPath(purpose)}/`;
  if (
    typeof publicId !== 'string' ||
    publicId.length > 300 ||
    !publicId.startsWith(prefix) ||
    !/^[\w\-./]+$/.test(publicId) ||
    publicId.includes('..')
  ) {
    throw new AppError(422, 'Invalid asset reference');
  }

  const existing = await Media.findOne({ publicId });
  if (existing) return existing;

  let asset;
  try {
    asset = await cloudinary.api.resource(publicId, { resource_type: rule.resourceType });
  } catch {
    throw new AppError(422, 'Uploaded file was not found in storage');
  }

  const format = String(asset.format || '').toLowerCase();
  if (!rule.formats.includes(format) || asset.bytes > rule.maxBytes) {
    await destroyAsset(publicId, rule.resourceType).catch(() => {});
    throw new AppError(422, 'File type or size is not allowed');
  }

  try {
    return await Media.create({
      publicId,
      secureUrl: asset.secure_url,
      kind,
      resourceType: asset.resource_type || rule.resourceType,
      format,
      bytes: asset.bytes || 0,
      width: asset.width || 0,
      height: asset.height || 0,
      pages: asset.pages || 0,
      folder: prefix.slice(0, -1),
      purpose,
      originalFilename: String(originalFilename).slice(0, 255),
      alt: String(alt).slice(0, 200),
      uploadedBy: actorId,
    });
  } catch (err) {
    if (err.code === 11000) return Media.findOne({ publicId });
    await destroyAsset(publicId, rule.resourceType).catch(() => {});
    throw err;
  }
};

const deleteMedia = async (media) => {
  const usage = await findUsage(media._id);
  if (usage.length) {
    throw new AppError(409, `File is in use by: ${usage.join(', ')}`);
  }

  media.status = 'pending_delete';
  await media.save();

  let result;
  try {
    result = await destroyAsset(media.publicId, media.resourceType);
  } catch (err) {
    console.error('[media] cloudinary delete failed:', err.message);
    throw new AppError(502, 'Storage deletion failed. The file was kept; try again later.');
  }

  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new AppError(502, 'Storage deletion failed. The file was kept; try again later.');
  }

  await media.deleteOne();
};

const UPSTREAM_TIMEOUT_MS = 15000;

const safeFilename = (name) =>
  String(name || 'document.pdf')
    .replace(/[^\w.\- ]/g, '_')
    .slice(0, 120) || 'document.pdf';

const fetchUpstreamDocument = async (media) => {
  const candidates = [];
  try {
    candidates.push(
      cloudinary.utils.private_download_url(media.publicId, media.format, {
        resource_type: media.resourceType,
        type: 'upload',
        expires_at: Math.floor(Date.now() / 1000) + 300,
      }),
    );
  } catch {
    /* fall through to the public URL */
  }
  candidates.push(media.secureUrl);

  for (const url of candidates) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
      const type = response.headers.get('content-type') || '';
      if (response.ok && response.body && !/json|html|text\//i.test(type)) return response;
    } catch {
      /* try the next candidate */
    }
  }
  return null;
};

const streamDocument = async (media, res, { cache = 'public, max-age=300' } = {}) => {
  const upstream = await fetchUpstreamDocument(media);
  if (!upstream) {
    throw new AppError(
      502,
      'Document is temporarily unavailable. Check that PDF delivery is enabled in your Cloudinary account (Settings > Security).',
    );
  }

  res.removeHeader('Content-Security-Policy');
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="${safeFilename(media.originalFilename)}"`,
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });
  const length = upstream.headers.get('content-length');
  if (length) res.set('Content-Length', length);

  const body = Readable.fromWeb(upstream.body);
  body.on('error', () => res.destroy());
  body.pipe(res);
};

module.exports = {
  streamDocument,
  MEDIA_PUBLIC_SELECT,
  MEDIA_ADMIN_SELECT,
  assertMediaRefs,
  findUsage,
  signUpload,
  registerUpload,
  deleteMedia,
};
