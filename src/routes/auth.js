const express = require('express');
const controller = require('../controllers/authController');
const { redirectIfAuthenticated } = require('../middleware/auth');

const router = express.Router();

router.get('/login', redirectIfAuthenticated, controller.showLogin);
router.post('/login', redirectIfAuthenticated, controller.login);
router.post('/logout', controller.logout);

module.exports = router;
