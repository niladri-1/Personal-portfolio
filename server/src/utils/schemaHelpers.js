const mongoose = require('mongoose');

const STATUS = ['draft', 'published'];

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const isHttpUrl = (value) => {
  if (!value) return true;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const urlField = (max = 500) => ({
  type: String,
  trim: true,
  maxlength: max,
  default: '',
  validate: { validator: isHttpUrl, message: 'Must be a valid http(s) URL' },
});

const textField = (max, extra = {}) => ({
  type: String,
  trim: true,
  maxlength: max,
  default: '',
  ...extra,
});

const mediaRef = () => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Media',
  default: null,
});

const stringList = (maxItems, maxLen) => ({
  type: [{ type: String, trim: true, maxlength: maxLen }],
  default: [],
  validate: {
    validator: (arr) => arr.length <= maxItems,
    message: `Maximum ${maxItems} items allowed`,
  },
});

const orderField = () => ({ type: Number, default: 0, min: 0, max: 100000 });

const statusField = () => ({ type: String, enum: STATUS, default: 'published' });

const addDateRangeCheck = (schema, startPath = 'startDate', endPath = 'endDate') => {
  schema.pre('validate', function checkRange(next) {
    if (this.current) this.set(endPath, null);
    const start = this.get(startPath);
    const end = this.get(endPath);
    if (start && end && end < start) {
      this.invalidate(endPath, 'End date must be on or after start date');
    }
    next();
  });
};

module.exports = {
  STATUS,
  slugify,
  isHttpUrl,
  urlField,
  textField,
  mediaRef,
  stringList,
  orderField,
  statusField,
  addDateRangeCheck,
};
