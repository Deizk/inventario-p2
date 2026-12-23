const express = require('express');
const controller = require('../controllers/categoryController');

const router = express.Router();

router.get('/', controller.index);
router.get('/nueva', controller.newForm);
router.post('/', controller.create);
router.get('/:id/editar', controller.editForm);
router.put('/:id', controller.update);
router.delete('/:id', controller.destroy);

module.exports = router;
