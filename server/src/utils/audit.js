const AuditLog = require('../models/AuditLog.model');

const SENSITIVE_KEY = /token|secret|password|authorization|api[-_]?key|cookie|signature|credential(?!Id|Url)/i;

const scrub = (value, depth = 0) => {
  if (value === null || value === undefined) return value;
  if (depth > 4) return undefined;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value._bsontype) return String(value);
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => scrub(v, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY.test(k)) continue;
      out[k] = scrub(v, depth + 1);
    }
    return out;
  }
  if (typeof value === 'string') return value.slice(0, 500);
  return value;
};

const audit = async (req, { action, entity = '', entityId = '', outcome = 'success', actorId, meta }) => {
  try {
    await AuditLog.create({
      action,
      entity,
      entityId: entityId ? String(entityId) : '',
      outcome,
      actorId: actorId || req.admin?.userId || '',
      ip: req.ip || '',
      userAgent: String(req.headers?.['user-agent'] || '').slice(0, 300),
      meta: meta ? scrub(meta) : undefined,
    });
  } catch (err) {
    console.error('[audit] failed to write log:', err.message);
  }
};

module.exports = { audit, scrub };
