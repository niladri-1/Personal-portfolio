const mongoose = require('mongoose');
const {
  slugify,
  urlField,
  textField,
  mediaRef,
  stringList,
  orderField,
  statusField,
} = require('../utils/schemaHelpers');

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug'],
    },
    shortDescription: { type: String, required: true, trim: true, maxlength: 600 },
    fullDescription: textField(10000),
    thumbnail: mediaRef(),
    images: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Media' }],
      default: [],
      validate: { validator: (a) => a.length <= 20, message: 'Maximum 20 images' },
    },
    technologies: stringList(30, 50),
    githubUrl: urlField(),
    liveUrl: urlField(),
    featured: { type: Boolean, default: false },
    order: orderField(),
    status: statusField(),
    legacyKey: { type: String, select: false, index: { unique: true, sparse: true } },
  },
  { timestamps: true, versionKey: false },
);

projectSchema.pre('validate', function setSlug(next) {
  if (!this.slug && this.title) this.slug = slugify(this.title);
  next();
});

projectSchema.index({ status: 1, order: 1 });
projectSchema.index({ featured: -1, order: 1 });

module.exports = mongoose.model('Project', projectSchema);
