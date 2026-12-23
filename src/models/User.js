const { Schema, model } = require('mongoose');

const roles = ['admin', 'cajero'];

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: [true, 'El nombre de usuario es obligatorio'],
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: [40, 'El usuario no puede superar 40 caracteres']
    },
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
      maxlength: [100, 'El nombre no puede superar 100 caracteres']
    },
    passwordHash: {
      type: String,
      required: [true, 'La contrasena es obligatoria']
    },
    role: {
      type: String,
      enum: { values: roles, message: 'Rol de usuario invalido' },
      default: 'cajero',
      required: true
    },
    active: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash;
    return ret;
  }
});

module.exports = model('User', userSchema);
module.exports.roles = roles;
