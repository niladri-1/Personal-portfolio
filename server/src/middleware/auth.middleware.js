const { clerkMiddleware, getAuth, clerkClient } = require('@clerk/express');
const AppError = require('../utils/AppError');
const { audit } = require('../utils/audit');

const EMAIL_CACHE_MS = 5 * 60 * 1000;
const emailCache = { userId: null, ok: false, expires: 0 };

const verifyAdminEmail = async (userId) => {
  const expected = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (!expected) return true;

  if (emailCache.userId === userId && emailCache.expires > Date.now()) {
    return emailCache.ok;
  }

  const user = await clerkClient.users.getUser(userId);
  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
  const ok =
    !!primary &&
    primary.verification?.status === 'verified' &&
    primary.emailAddress.toLowerCase() === expected;

  Object.assign(emailCache, { userId, ok, expires: Date.now() + EMAIL_CACHE_MS });
  return ok;
};

const deny = async (req, next, status, reason, actorId) => {
  await audit(req, {
    action: 'auth.denied',
    outcome: 'denied',
    actorId,
    meta: { reason, method: req.method, path: req.originalUrl.split('?')[0] },
  });
  next(new AppError(status, status === 401 ? 'Authentication required' : 'Forbidden'));
};

const adminGuard = async (req, res, next) => {
  try {
    if (!/^Bearer\s+\S+$/i.test(req.headers.authorization || '')) {
      return deny(req, next, 401, 'missing_bearer_token');
    }

    const { userId, sessionId } = getAuth(req);
    if (!userId) return deny(req, next, 401, 'invalid_or_expired_token');

    if (userId !== process.env.ADMIN_CLERK_USER_ID) {
      return deny(req, next, 403, 'not_admin', userId);
    }

    if (!(await verifyAdminEmail(userId))) {
      return deny(req, next, 403, 'admin_email_mismatch', userId);
    }

    req.admin = { userId, sessionId };
    return next();
  } catch (err) {
    console.error('[auth] verification error:', err.message);
    return next(new AppError(503, 'Authentication service unavailable'));
  }
};

const clerkAuth = clerkMiddleware({
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  secretKey: process.env.CLERK_SECRET_KEY,
});

const attachAuth = (req, res, next) =>
  clerkAuth(req, res, (err) => (err ? deny(req, next, 401, 'invalid_token') : next()));

const requireAdmin = [attachAuth, adminGuard];

module.exports = { requireAdmin, adminGuard };
