const mongoose = require('mongoose');
const { urlField, textField, mediaRef, stringList } = require('../utils/schemaHelpers');

const ACHIEVEMENT_ICONS = ['code', 'briefcase', 'graduation', 'award', 'globe', 'users', 'star'];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidTimezone = (value) => {
  if (!value) return true;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

const profileSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', immutable: true, unique: true },
    name: textField(100),
    title: textField(150),
    heroHeadline: textField(150),
    shortIntro: textField(500),
    footerBlurb: textField(300),
    aboutParagraphs: stringList(10, 2000),
    quickFacts: stringList(12, 200),
    interests: stringList(20, 100),
    achievements: {
      type: [
        {
          _id: false,
          icon: { type: String, enum: ACHIEVEMENT_ICONS, default: 'code' },
          title: { type: String, required: true, trim: true, maxlength: 100 },
          description: textField(200),
        },
      ],
      default: [],
      validate: { validator: (a) => a.length <= 12, message: 'Maximum 12 achievements' },
    },
    profileImage: mediaRef(),
    resume: mediaRef(),
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: '',
      validate: { validator: (v) => !v || emailRegex.test(v), message: 'Invalid email address' },
    },
    phone: textField(30),
    phoneRaw: textField(30),
    whatsapp: textField(30),
    location: textField(150),
    timezone: textField(60, {
      validate: { validator: isValidTimezone, message: 'Invalid timezone' },
    }),
    officeHours: {
      weekday: textField(100),
      saturday: textField(100),
      sunday: textField(100),
    },
    social: {
      github: urlField(),
      linkedin: urlField(),
      facebook: urlField(),
      instagram: urlField(),
      youtube: urlField(),
      linkedInFollowers: textField(20),
      twitterHandle: {
        type: String,
        trim: true,
        default: '',
        validate: {
          validator: (v) => !v || /^@?[A-Za-z0-9_]{1,15}$/.test(v),
          message: 'Invalid handle',
        },
      },
      others: {
        type: [{ _id: false, label: textField(40, { required: true }), url: urlField() }],
        default: [],
        validate: { validator: (a) => a.length <= 10, message: 'Maximum 10 links' },
      },
    },
  },
  { timestamps: true, versionKey: false },
);

profileSchema.pre('validate', function normalizePhone(next) {
  this.phoneRaw = (this.phone || '').replace(/[^\d+]/g, '');
  if (!this.whatsapp) this.whatsapp = this.phoneRaw;
  next();
});

module.exports = mongoose.model('Profile', profileSchema);
