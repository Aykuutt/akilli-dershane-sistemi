const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');
const { requireAuth, requireRole } = require('../middleware/auth');

// Ders programını sadece yönetici ekler; giriş yapmış herkes görebilir
router.post('/', requireAuth, requireRole('admin'), scheduleController.createSchedule);
router.get('/', requireAuth, scheduleController.getSchedules);

module.exports = router;
