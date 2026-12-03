const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true, unique: true, trim: true, maxlength: 300 },
    secureUrl: { type: String, required: true, trim: true, maxlength: 600 },
    kind: { type: String, enum: ['image', 'document'], required: true },
    resourceType: { type: String, enum: ['image', 'raw', 'video'], default: 'image' },
    format: { type: String, trim: true, lowercase: true, maxlength: 10, default: '' },
    bytes: { type: Number, min: 0, default: 0 },
    width: { type: Number, min: 0, default: 0 },
    height: { type: Number, min: 0, default: 0 },
    pages: { type: Number, min: 0, default: 0 },
    folder: { type: String, trim: true, maxlength: 100, default: '' },
    purpose: {
      type: String,
      enum: ['profile', 'projects', 'certificates', 'experience', 'education', 'settings', 'misc'],
      default: 'misc',
    },
    originalFilename: { type: String, trim: true, maxlength: 255, default: '' },
    alt: { type: String, trim: true, maxlength: 200, default: '' },
    uploadedBy: { type: String, required: true, immutable: true },
    status: { type: String, enum: ['active', 'pending_delete'], default: 'active' },
  },
  { timestamps: true, versionKey: false },
);

mediaSchema.index({ kind: 1, createdAt: -1 });
mediaSchema.index({ purpose: 1, createdAt: -1 });
mediaSchema.index({ status: 1 });

module.exports = mongoose.model('Media', mediaSchema);
