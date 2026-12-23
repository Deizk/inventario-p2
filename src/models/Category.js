const { Schema, model } = require('mongoose');
const { LIMITS } = require('../utils/validation');

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre de la categoria es obligatorio'],
      trim: true,
      unique: true,
      maxlength: [LIMITS.categoryName, 'El nombre no puede superar 80 caracteres']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [LIMITS.categoryDescription, 'La descripcion no puede superar 250 caracteres'],
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = model('Category', categorySchema);
