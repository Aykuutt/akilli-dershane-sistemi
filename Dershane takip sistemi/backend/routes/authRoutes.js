const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, requireRole } = require('../middleware/auth');

router.post('/register', authController.register);
router.get('/verify/:token', authController.verify);
router.post('/login', authController.login);
router.post('/change-password', requireAuth, authController.changePassword);
router.get('/users', requireAuth, requireRole('admin'), authController.getAllUsers);

module.exports = router;
