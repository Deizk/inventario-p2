const { Schema, model } = require('mongoose');
const { EMAIL_REGEX } = require('../utils/validators');

const supplierSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del proveedor es obligatorio'],
      trim: true,
      unique: true,
      maxlength: [100, 'El nombre no puede superar 100 caracteres']
    },
    contactName: {
      type: String,
      trim: true,
      maxlength: [100, 'El contacto no puede superar 100 caracteres'],
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'El telefono no puede superar 30 caracteres'],
      default: ''
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [120, 'El correo no puede superar 120 caracteres'],
      match: [EMAIL_REGEX, 'El correo electronico no tiene un formato valido.'],
      default: ''
    },
    address: {
      type: String,
      trim: true,
      maxlength: [200, 'La direccion no puede superar 200 caracteres'],
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = model('Supplier', supplierSchema);
