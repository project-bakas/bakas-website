const express = require('express');
const authMiddleware = require('../../middlewares/authMiddleware');
const authController = require('../../controllers/authController');

const router = express.Router();

router.post('/login', authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.get('/session', authMiddleware, authController.getSession);

module.exports = router;