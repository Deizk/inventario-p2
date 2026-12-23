const { Schema, model } = require('mongoose');
const { EMAIL_REGEX, LIMITS, isValidPhone } = require('../utils/validation');

const supplierSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del proveedor es obligatorio'],
      trim: true,
      unique: true,
      maxlength: [LIMITS.supplierName, 'El nombre no puede superar 100 caracteres']
    },
    contactName: {
      type: String,
      trim: true,
      maxlength: [LIMITS.supplierContact, 'El contacto no puede superar 100 caracteres'],
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [LIMITS.supplierPhone, 'El telefono no puede superar 30 caracteres'],
      validate: {
        validator: (value) => isValidPhone(value),
        message:
          'El telefono debe tener entre 7 y 15 digitos y solo puede incluir numeros, espacios, +, - y parentesis.'
      },
      default: ''
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [LIMITS.supplierEmail, 'El correo no puede superar 120 caracteres'],
      match: [EMAIL_REGEX, 'El correo electronico no tiene un formato valido.'],
      default: ''
    },
    address: {
      type: String,
      trim: true,
      maxlength: [LIMITS.supplierAddress, 'La direccion no puede superar 200 caracteres'],
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = model('Supplier', supplierSchema);
