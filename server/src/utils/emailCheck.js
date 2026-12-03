const dns = require('dns').promises;

const NOT_FOUND = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN']);
const LOOKUP_TIMEOUT_MS = 3000;

const withTimeout = (promise) =>
  Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'ETIMEOUT' })), LOOKUP_TIMEOUT_MS);
    }),
  ]);

const hasRecords = async (resolver, domain) => {
  try {
    const records = await withTimeout(resolver(domain));
    return Array.isArray(records) && records.length > 0;
  } catch (err) {
    if (NOT_FOUND.has(err.code)) return false;
    throw err;
  }
};

/**
 * Returns false only when the domain definitely cannot receive email
 * (no MX and no A/AAAA records). Network problems never block a visitor.
 */
const canReceiveEmail = async (email) => {
  if (process.env.EMAIL_DNS_CHECK === 'off') return true;
  const domain = String(email).split('@')[1];
  if (!domain || !domain.includes('.')) return false;

  try {
    if (await hasRecords((d) => dns.resolveMx(d), domain)) return true;
    if (await hasRecords((d) => dns.resolve4(d), domain)) return true;
    return await hasRecords((d) => dns.resolve6(d), domain);
  } catch {
    return true;
  }
};

module.exports = { canReceiveEmail };
