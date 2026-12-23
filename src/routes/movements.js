const express = require('express');
const controller = require('../controllers/movementController');

const router = express.Router();

router.get('/', controller.index);
router.get('/nuevo', controller.newForm);
router.post('/', controller.create);

module.exports = router;
