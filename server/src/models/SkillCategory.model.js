const mongoose = require('mongoose');

const skillCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    iconKey: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'code',
      match: [/^[a-z0-9-]+$/, 'Invalid icon key'],
    },
    order: { type: Number, default: 0, min: 0, max: 100000 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

skillCategorySchema.index({ visible: 1, order: 1 });

module.exports = mongoose.model('SkillCategory', skillCategorySchema);
