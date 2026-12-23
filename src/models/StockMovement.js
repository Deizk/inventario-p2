const { Schema, model } = require('mongoose');
const { LIMITS, MAX_QUANTITY } = require('../utils/validation');

const movementTypes = ['entrada', 'salida', 'ajuste'];

const stockMovementSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'El producto es obligatorio']
    },
    type: {
      type: String,
      enum: { values: movementTypes, message: 'Tipo de movimiento invalido' },
      required: [true, 'El tipo de movimiento es obligatorio']
    },
    quantity: {
      type: Number,
      required: [true, 'La cantidad es obligatoria'],
      min: [0, 'La cantidad no puede ser negativa'],
      max: [MAX_QUANTITY, 'La cantidad supera el maximo permitido'],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: 'La cantidad debe ser un numero entero'
      }
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [LIMITS.movementReason, 'El motivo no puede superar 200 caracteres'],
      default: ''
    },
    previousStock: {
      type: Number,
      required: true
    },
    newStock: {
      type: Number,
      required: true
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false }
  }
);

stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ product: 1, createdAt: -1 });

module.exports = model('StockMovement', stockMovementSchema);
module.exports.movementTypes = movementTypes;
