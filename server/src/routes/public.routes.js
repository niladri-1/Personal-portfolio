const express = require('express');
const c = require('../controllers/public.controller');
const { cachePublic } = require('../middleware/params.middleware');

const router = express.Router();

router.use(cachePublic);
router.get('/profile', c.profile);
router.get('/projects', c.projects);
router.get('/projects/:slug', c.projectBySlug);
router.get('/certificates', c.certificates);
router.get('/skills', c.skills);
router.get('/experience', c.experience);
router.get('/education', c.education);
router.get('/site', c.site);

module.exports = router;
