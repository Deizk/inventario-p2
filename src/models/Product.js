const { Schema, model } = require('mongoose');

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre del producto es obligatorio'],
      trim: true,
      maxlength: [120, 'El nombre no puede superar 120 caracteres']
    },
    sku: {
      type: String,
      required: [true, 'El SKU es obligatorio'],
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: [40, 'El SKU no puede superar 40 caracteres']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [400, 'La descripcion no puede superar 400 caracteres'],
      default: ''
    },
    price: {
      type: Number,
      required: [true, 'El precio es obligatorio'],
      min: [0, 'El precio no puede ser negativo']
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'El stock no puede ser negativo']
    },
    minStock: {
      type: Number,
      default: 5,
      min: [0, 'El stock minimo no puede ser negativo']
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
