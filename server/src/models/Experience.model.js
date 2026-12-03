const mongoose = require('mongoose');
const {
  textField,
  mediaRef,
  stringList,
  orderField,
  statusField,
  addDateRangeCheck,
} = require('../utils/schemaHelpers');

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, required: true, trim: true, maxlength: 150 },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    employmentType: {
      type: String,
      enum: ['Internship', 'Full-time', 'Part-time', 'Contract', 'Freelance', 'Other'],
      default: 'Internship',
    },
    location: textField(150),
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    current: { type: Boolean, default: false },
    description: textField(2000),
    responsibilities: stringList(20, 500),
    technologies: stringList(30, 50),
    logo: mediaRef(),
    image: mediaRef(),
    certificate: mediaRef(),
    order: orderField(),
    status: statusField(),
    legacyKey: { type: String, select: false, index: { unique: true, sparse: true } },
  },
  { timestamps: true, versionKey: false },
);

addDateRangeCheck(experienceSchema);
experienceSchema.index({ status: 1, order: 1, startDate: -1 });

module.exports = mongoose.model('Experience', experienceSchema);
