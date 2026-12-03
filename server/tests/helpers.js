const mongoose = require('mongoose');

const MODELS = [
  'Profile', 'Project', 'Certificate', 'Skill', 'SkillCategory', 'Experience',
  'Education', 'Media', 'SiteSettings', 'Contact', 'Visitor', 'AuditLog',
];

let memoryServer = null;

const loadModels = () => MODELS.map((name) => require(`../src/models/${name}.model`));

const connect = async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('portfolio_test');
    process.env.MONGODB_URI = uri;
  }
  await mongoose.connect(uri);
  await Promise.allSettled(loadModels().map((m) => m.init()));
};

const clear = async () => {
  await Promise.all(loadModels().map((m) => m.deleteMany({})));
};

const disconnect = async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
};

const ADMIN = { 'x-test-user': 'admin' };
const OTHER = { 'x-test-user': 'someone-else' };

const mkMedia = (overrides = {}) =>
  require('../src/models/Media.model').create({
    publicId: `portfolio/projects/${Math.random().toString(36).slice(2)}`,
    secureUrl: 'https://res.cloudinary.com/democloud/image/upload/v1/portfolio/projects/x.jpg',
    kind: 'image',
    format: 'jpg',
    bytes: 1000,
    purpose: 'projects',
    uploadedBy: 'user_admin',
    ...overrides,
  });

const mkDoc = (overrides = {}) =>
  mkMedia({
    kind: 'document',
    format: 'pdf',
    originalFilename: 'My CV (final).pdf',
    purpose: 'profile',
    publicId: `portfolio/profile/${Math.random().toString(36).slice(2)}`,
    secureUrl: 'https://res.cloudinary.com/democloud/image/upload/v1/portfolio/profile/cv.pdf',
    ...overrides,
  });

const binaryParser = (res, cb) => {
  const chunks = [];
  res.on('data', (c) => chunks.push(c));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
};

module.exports = { connect, clear, disconnect, ADMIN, OTHER, mkMedia, mkDoc, binaryParser, MODELS };
