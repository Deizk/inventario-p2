const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SKU_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PHONE_REGEX = /^\+?[0-9()\-\s]+$/;

const LIMITS = Object.freeze({
  productName: 120,
  productSku: 40,
  productDescription: 400,
  categoryName: 80,
  categoryDescription: 250,
  supplierName: 100,
  supplierContact: 100,
  supplierPhone: 30,
  supplierEmail: 120,
  supplierAddress: 200,
  movementReason: 200,
  message: 1000,
  username: 40,
  password: 200,
  searchQuery: 100
});

const MAX_PRICE = 999999999.99;
const MAX_STOCK = 1000000;
const MAX_QUANTITY = 1000000;

const FIELD_LABELS = Object.freeze({
  sku: 'Codigo',
  name: 'nombre',
  description: 'descripcion',
  email: 'correo electronico',
  category: 'categoria',
  supplier: 'proveedor',
  product: 'producto',
  type: 'tipo',
  quantity: 'cantidad',
  price: 'precio',
  stock: 'stock',
  minStock: 'stock minimo',
  reason: 'motivo',
  phone: 'telefono',
  contactName: 'contacto',
  address: 'direccion',
  username: 'usuario',
  password: 'contrasena',
  message: 'mensaje',
  template: 'plantilla',
  _id: 'identificador'
});

function isValidEmail(value) {
  const email = String(value || '').trim();
  return email.length <= LIMITS.supplierEmail && EMAIL_REGEX.test(email);
}

function isValidSku(value) {
  const sku = String(value || '').trim();
  return sku.length > 0 && sku.length <= LIMITS.productSku && SKU_REGEX.test(sku);
}

function isValidPhone(value) {
  const phone = String(value || '').trim();
  if (!phone) return true;
  if (phone.length > LIMITS.supplierPhone) return false;
  if (!PHONE_REGEX.test(phone)) return false;

  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function normalizeSearchQuery(value) {
  return String(value || '').trim().slice(0, LIMITS.searchQuery);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIntegerInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function numberFromInput(value) {
  if (value === undefined || value === null) return undefined;
  const text = String(value).trim();
  if (!text) return undefined;
  return Number(text);
}

function messagesFrom(items) {
  return items.map((item) => (typeof item === 'string' ? item : item.message));
}

function fieldErrorsFrom(items) {
  const map = {};

  items.forEach((item) => {
    if (item && typeof item === 'object' && item.field && !map[item.field]) {
      map[item.field] = item.message;
    }
  });

  return map;
}

function expectedFormErrors(error) {
  if (!error) return null;

  if (error.code === 11000) {
    const source = error.keyValue && typeof error.keyValue === 'object' ? error.keyValue : {};
    let keys = Object.keys(source);

    if (!keys.length && error.keyPattern && typeof error.keyPattern === 'object') {
      keys = Object.keys(error.keyPattern);
    }

    if (!keys.length) {
      return [{ field: null, message: 'Ya existe un registro con los mismos datos.' }];
    }

    return keys.map((key) => ({
      field: key,
      message: `Ya existe un registro con ese ${FIELD_LABELS[key] || key}.`
    }));
  }

  if (error.name === 'ValidationError' && error.errors && typeof error.errors === 'object') {
    return Object.entries(error.errors).map(([field, entry]) => {
      if (entry && entry.name === 'CastError') {
        return {
          field,
          message: `El campo "${FIELD_LABELS[field] || field}" tiene un valor no valido.`
        };
      }

      return {
        field,
        message: (entry && entry.message) || 'Uno de los campos enviados no es valido.'
      };
    });
  }

  return null;
}

module.exports = {
  EMAIL_REGEX,
  SKU_REGEX,
  PHONE_REGEX,
  LIMITS,
  MAX_PRICE,
  MAX_STOCK,
  MAX_QUANTITY,
  FIELD_LABELS,
  isValidEmail,
  isValidSku,
  isValidPhone,
  normalizeSearchQuery,
  isFiniteNumber,
  isIntegerInRange,
  numberFromInput,
  messagesFrom,
  fieldErrorsFrom,
  expectedFormErrors
};
