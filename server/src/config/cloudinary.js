const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const ROOT_FOLDER = 'portfolio';

const FOLDERS = [
  'profile',
  'projects',
  'certificates',
  'experience',
  'education',
  'settings',
  'misc',
];

const MEDIA_RULES = {
  image: {
    resourceType: 'image',
    formats: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'],
    maxBytes: 5 * 1024 * 1024,
  },
  document: {
    resourceType: 'image',
    formats: ['pdf'],
    maxBytes: 10 * 1024 * 1024,
  },
};

const getRule = (kind) => MEDIA_RULES[kind] || null;
const isAllowedFolder = (folder) => FOLDERS.includes(folder);
const folderPath = (folder) => `${ROOT_FOLDER}/${folder}`;

module.exports = {
  cloudinary,
  ROOT_FOLDER,
  FOLDERS,
  MEDIA_RULES,
  getRule,
  isAllowedFolder,
  folderPath,
};
