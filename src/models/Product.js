const { Schema, model } = require('mongoose');
const {
  LIMITS,
  MAX_PRICE,
  MAX_STOCK,
  SKU_REGEX
} = require('../utils/validation');

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del producto es obligatorio'],
      trim: true,
      maxlength: [LIMITS.productName, 'El nombre no puede superar 120 caracteres']
    },
    sku: {
      type: String,
      required: [true, 'El Codigo es obligatorio'],
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: [LIMITS.productSku, 'El Codigo no puede superar 40 caracteres'],
      match: [
        SKU_REGEX,
        'El Codigo solo puede contener letras, numeros, puntos, guiones y guiones bajos.'
      ]
    },
    description: {
      type: String,
      trim: true,
      maxlength: [LIMITS.productDescription, 'La descripcion no puede superar 400 caracteres'],
      default: ''
    },
    price: {
      type: Number,
      required: [true, 'El precio es obligatorio'],
      min: [0, 'El precio no puede ser negativo'],
      max: [MAX_PRICE, 'El precio supera el maximo permitido']
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'El stock no puede ser negativo'],
      max: [MAX_STOCK, 'El stock supera el maximo permitido'],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'El stock debe ser un numero entero'
      }
    },
    minStock: {
      type: Number,
      default: 5,
      min: [0, 'El stock minimo no puede ser negativo'],
      max: [MAX_STOCK, 'El stock minimo supera el maximo permitido'],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'El stock minimo debe ser un numero entero'
      }
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'La categoria es obligatoria']
    },
    supplier: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null
    },
    active: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

productSchema.virtual('lowStock').get(function lowStock() {
  return this.stock <= this.minStock;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = model('Product', productSchema);
