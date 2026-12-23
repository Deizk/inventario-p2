const express = require('express');
const controller = require('../controllers/supplierController');
const messageController = require('../controllers/messageController');

const router = express.Router();

router.get('/', controller.index);
router.get('/nuevo', controller.newForm);
router.post('/', controller.create);
router.get('/:id/mensajes', messageController.list);
router.post('/:id/mensajes', messageController.create);
router.get('/:id/editar', controller.editForm);
router.put('/:id', controller.update);
router.delete('/:id', controller.destroy);

module.exports = router;
