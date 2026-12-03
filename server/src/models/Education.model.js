const mongoose = require('mongoose');
const {
  textField,
  mediaRef,
  stringList,
  orderField,
  statusField,
  addDateRangeCheck,
} = require('../utils/schemaHelpers');

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true, maxlength: 200 },
    degree: { type: String, required: true, trim: true, maxlength: 200 },
    subject: textField(150),
    location: textField(150),
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    current: { type: Boolean, default: false },
    grade: textField(80),
    description: textField(2000),
    tags: stringList(30, 60),
    image: mediaRef(),
    result: mediaRef(),
    order: orderField(),
    status: statusField(),
    legacyKey: { type: String, select: false, index: { unique: true, sparse: true } },
  },
  { timestamps: true, versionKey: false },
);

addDateRangeCheck(educationSchema);
educationSchema.index({ status: 1, order: 1, startDate: -1 });

module.exports = mongoose.model('Education', educationSchema);
