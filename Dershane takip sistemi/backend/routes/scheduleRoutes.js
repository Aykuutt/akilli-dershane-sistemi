const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');

// TODO: Daha sonra buraya Admin yetkisi kontrolü eklenecek
router.post('/', scheduleController.createSchedule);
router.get('/', scheduleController.getSchedules);

module.exports = router;
