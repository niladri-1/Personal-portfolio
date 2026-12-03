const REQUIRED = [
  'MONGODB_URI',
  'FRONTEND_URL',
  'CLERK_SECRET_KEY',
  'CLERK_PUBLISHABLE_KEY',
  'ADMIN_CLERK_USER_ID',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

const validateEnv = () => {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }
};

const isProd = () => process.env.NODE_ENV === 'production';

const allowedOrigins = () => [
  ...(process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  ...(isProd() ? [] : ['http://localhost:5173', 'http://localhost:4173']),
];

module.exports = { REQUIRED, validateEnv, isProd, allowedOrigins };
