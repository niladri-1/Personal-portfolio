const express = require('express');
const { requireAdmin } = require('../middleware/auth.middleware');
const { adminLimiter, mediaSignLimiter } = require('../middleware/rateLimiter.middleware');
const { validateObjectId, noStore } = require('../middleware/params.middleware');
const admin = require('../controllers/admin.controller');
const content = require('../controllers/content.controller');
const singleton = require('../controllers/singleton.controller');
const skill = require('../controllers/skill.controller');
const message = require('../controllers/message.controller');
const media = require('../controllers/media.controller');

const router = express.Router();

router.param('id', validateObjectId);
router.use(noStore, adminLimiter, requireAdmin);

router.get('/me', admin.me);
router.get('/dashboard', admin.dashboard);
router.get('/analytics/visitors', admin.visitors);

router.get('/profile', singleton.getProfile);
router.put('/profile', singleton.updateProfile);
router.get('/settings', singleton.getSettings);
router.put('/settings', singleton.updateSettings);

['projects', 'certificates', 'experience', 'education'].forEach((name) => {
  const ctrl = content[name];
  router.get(`/${name}`, ctrl.list);
  router.post(`/${name}`, ctrl.create);
  router.get(`/${name}/:id`, ctrl.getOne);
  router.patch(`/${name}/:id`, ctrl.update);
  router.delete(`/${name}/:id`, ctrl.remove);
});

router.get('/skills', skill.list);
router.post('/skills', skill.createSkill);
router.patch('/skills/:id', skill.updateSkill);
router.delete('/skills/:id', skill.deleteSkill);
router.post('/skill-categories', skill.createCategory);
router.patch('/skill-categories/:id', skill.updateCategory);
router.delete('/skill-categories/:id', skill.deleteCategory);

router.get('/messages', message.list);
router.patch('/messages/:id', message.updateStatus);
router.delete('/messages/:id', message.remove);

router.get('/media', media.list);
router.post('/media/sign', mediaSignLimiter, media.sign);
router.post('/media/register', mediaSignLimiter, media.register);
router.get('/media/:id/usage', media.usage);
router.get('/media/:id/file', media.file);
router.patch('/media/:id', media.updateAlt);
router.delete('/media/:id', media.remove);

module.exports = router;
