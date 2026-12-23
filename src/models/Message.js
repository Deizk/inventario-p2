const { Schema, model } = require('mongoose');
const { LIMITS, isValidPhone } = require('../utils/validation');

const templates = ['pedido', 'cotizacion', 'recordatorio', 'personalizado'];

const messageSchema = new Schema(
  {
    supplier: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'El proveedor es obligatorio']
    },
    phone: {
      type: String,
      required: [true, 'El telefono es obligatorio'],
      trim: true,
      maxlength: [LIMITS.supplierPhone, 'El telefono no puede superar 30 caracteres'],
      validate: {
        validator: (value) => isValidPhone(value) && String(value || '').replace(/\D/g, '').length > 0,
        message: 'El telefono del mensaje no es valido'
      }
    },
    message: {
      type: String,
      required: [true, 'El mensaje es obligatorio'],
      trim: true,
      maxlength: [LIMITS.message, 'El mensaje no puede superar 1000 caracteres']
    },
    template: {
      type: String,
      enum: { values: templates, message: 'Plantilla de mensaje invalida' },
      default: 'personalizado'
    },
    sentBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'El usuario es obligatorio']
    }
  },
  { timestamps: true }
);

messageSchema.index({ supplier: 1, createdAt: -1 });

module.exports = model('Message', messageSchema);
module.exports.templates = templates;
