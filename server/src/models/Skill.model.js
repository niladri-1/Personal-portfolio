const mongoose = require('mongoose');
const { mediaRef } = require('../utils/schemaHelpers');

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'SkillCategory', required: true },
    iconKey: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
      match: [/^[a-z0-9-]*$/, 'Invalid icon key'],
    },
    customIcon: mediaRef(),
    order: { type: Number, default: 0, min: 0, max: 100000 },
    visible: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

skillSchema.index({ category: 1, name: 1 }, { unique: true });
skillSchema.index({ visible: 1, category: 1, order: 1 });

module.exports = mongoose.model('Skill', skillSchema);
