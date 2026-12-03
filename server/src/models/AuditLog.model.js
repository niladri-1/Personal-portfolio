const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, maxlength: 80, index: true },
    entity: { type: String, trim: true, maxlength: 60, default: '' },
    entityId: { type: String, trim: true, maxlength: 80, default: '' },
    outcome: { type: String, enum: ['success', 'denied', 'failure'], default: 'success' },
    actorId: { type: String, trim: true, maxlength: 80, default: '' },
    ip: { type: String, trim: true, maxlength: 64, default: '' },
    userAgent: { type: String, trim: true, maxlength: 300, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: undefined },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
