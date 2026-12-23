const mongoose = require('mongoose');
const Message = require('../models/Message');
const Supplier = require('../models/Supplier');
const asyncHandler = require('../utils/asyncHandler');
const { LIMITS } = require('../utils/validation');
const { normalizePhoneForWhatsApp, buildWhatsAppUrl } = require('../utils/whatsapp');

function serializeMessage(message, fallbackUser = null) {
  const hasPopulatedUser =
    message.sentBy &&
    typeof message.sentBy === 'object' &&
    !(message.sentBy instanceof mongoose.Types.ObjectId);
  const sender = hasPopulatedUser ? message.sentBy : fallbackUser;

  return {
    id: String(message._id),
    message: message.message,
    template: message.template || 'personalizado',
    phone: message.phone,
    createdAt: message.createdAt,
    user: {
      name: (sender && (sender.name || sender.username)) || 'Usuario',
      username: (sender && sender.username) || ''
    }
  };
}

const list = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ error: 'Proveedor no encontrado.' });
  }

  const supplier = await Supplier.findById(id).select('name contactName phone').lean();
  if (!supplier) {
    return res.status(404).json({ error: 'Proveedor no encontrado.' });
  }

  const messages = await Message.find({ supplier: supplier._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('sentBy', 'name username')
    .lean();

  return res.json({
    supplier: {
      id: String(supplier._id),
      name: supplier.name,
      contactName: supplier.contactName || '',
      phone: supplier.phone || ''
    },
    messages: messages.map((message) => serializeMessage(message))
  });
});

const create = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ error: 'Proveedor no encontrado.' });
  }

  const supplier = await Supplier.findById(id).lean();
  if (!supplier) {
    return res.status(404).json({ error: 'Proveedor no encontrado.' });
  }

  const text = String((req.body && req.body.message) || '').trim();
  const template = String((req.body && req.body.template) || 'personalizado').trim().toLowerCase();
  const errors = [];

  if (!text) errors.push('El mensaje es obligatorio.');
  else if (text.length > LIMITS.message) errors.push('El mensaje no puede superar 1000 caracteres.');
  if (!Message.templates.includes(template)) errors.push('Plantilla de mensaje invalida.');
  if (!normalizePhoneForWhatsApp(supplier.phone)) {
    errors.push('El proveedor no tiene un telefono valido registrado.');
  }

  if (errors.length) {
    return res.status(422).json({ error: errors[0], errors });
  }

  const saved = await Message.create({
    supplier: supplier._id,
    phone: supplier.phone,
    message: text,
    template,
    sentBy: req.session.user.id
  });

  return res.status(201).json({
    message: serializeMessage(saved.toObject(), {
      name: req.session.user.name,
      username: req.session.user.username
    }),
    whatsappUrl: buildWhatsAppUrl(supplier.phone, text)
  });
});

module.exports = { list, create };
