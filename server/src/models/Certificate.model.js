const mongoose = require('mongoose');
const {
  urlField,
  textField,
  mediaRef,
  stringList,
  orderField,
  statusField,
} = require('../utils/schemaHelpers');

const certificateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    issuer: { type: String, required: true, trim: true, maxlength: 150 },
    issueDate: { type: Date, required: true },
    expirationDate: { type: Date, default: null },
    credentialId: textField(150),
    credentialUrl: urlField(),
    file: mediaRef(),
    description: textField(1000),
    skills: stringList(20, 60),
    order: orderField(),
    status: statusField(),
    legacyKey: { type: String, select: false, index: { unique: true, sparse: true } },
  },
  { timestamps: true, versionKey: false },
);

certificateSchema.pre('validate', function checkDates(next) {
  if (this.issueDate && this.expirationDate && this.expirationDate < this.issueDate) {
    this.invalidate('expirationDate', 'Expiration date must be on or after issue date');
  }
  next();
});

certificateSchema.index({ status: 1, order: 1, issueDate: -1 });

module.exports = mongoose.model('Certificate', certificateSchema);
