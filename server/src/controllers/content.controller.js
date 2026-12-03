const createCrudController = require('./crud.factory');
const Project = require('../models/Project.model');
const Certificate = require('../models/Certificate.model');
const Experience = require('../models/Experience.model');
const Education = require('../models/Education.model');

const projects = createCrudController({
  Model: Project,
  entity: 'Project',
  fields: [
    'title', 'slug', 'shortDescription', 'fullDescription', 'thumbnail', 'images',
    'technologies', 'githubUrl', 'liveUrl', 'featured', 'order', 'status',
  ],
  mediaFields: ['thumbnail', 'images'],
  searchFields: ['title', 'slug', 'shortDescription'],
  sort: { order: 1, createdAt: -1 },
});

const certificates = createCrudController({
  Model: Certificate,
  entity: 'Certificate',
  fields: [
    'title', 'issuer', 'issueDate', 'expirationDate', 'credentialId', 'credentialUrl',
    'file', 'description', 'skills', 'order', 'status',
  ],
  mediaFields: ['file'],
  searchFields: ['title', 'issuer', 'credentialId'],
  sort: { order: 1, issueDate: -1 },
});

const experience = createCrudController({
  Model: Experience,
  entity: 'Experience',
  fields: [
    'company', 'title', 'employmentType', 'location', 'startDate', 'endDate', 'current',
    'description', 'responsibilities', 'technologies', 'logo', 'image', 'certificate',
    'order', 'status',
  ],
  mediaFields: ['logo', 'image', 'certificate'],
  searchFields: ['company', 'title', 'location'],
  sort: { order: 1, startDate: -1 },
});

const education = createCrudController({
  Model: Education,
  entity: 'Education',
  fields: [
    'institution', 'degree', 'subject', 'location', 'startDate', 'endDate', 'current',
    'grade', 'description', 'tags', 'image', 'result', 'order', 'status',
  ],
  mediaFields: ['image', 'result'],
  searchFields: ['institution', 'degree', 'subject'],
  sort: { order: 1, startDate: -1 },
});

module.exports = { projects, certificates, experience, education };
