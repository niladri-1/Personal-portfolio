const mongoose = require('mongoose');
const { urlField, textField, mediaRef } = require('../utils/schemaHelpers');

const HIDEABLE_PAGES = [
  '/about',
  '/education',
  '/experience',
  '/skills',
  '/projects',
  '/certificates',
  '/contact',
];

const pageSeoSchema = new mongoose.Schema(
  {
    path: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      match: [/^\/[a-zA-Z0-9\-/]*$/, 'Invalid path'],
    },
    title: textField(120),
    description: textField(320),
    ogTitle: textField(120),
    ogDescription: textField(320),
    ogImage: mediaRef(),
    canonicalUrl: urlField(),
    noindex: { type: Boolean, default: false },
  },
  { _id: false },
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', immutable: true, unique: true },
    siteName: textField(100),
    baseUrl: urlField(),
    twitterHandle: textField(40),
    defaultOgImage: mediaRef(),
    navbar: {
      brandName: textField(40),
      logo: mediaRef(),
      hiddenPages: {
        type: [{ type: String, enum: HIDEABLE_PAGES }],
        default: [],
      },
    },
    pages: {
      type: [pageSeoSchema],
      default: [],
      validate: [
        { validator: (a) => a.length <= 30, message: 'Maximum 30 pages' },
        {
          validator: (a) => new Set(a.map((p) => p.path)).size === a.length,
          message: 'Duplicate page path',
        },
      ],
    },
  },
  { timestamps: true, versionKey: false },
);

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
module.exports.HIDEABLE_PAGES = HIDEABLE_PAGES;
