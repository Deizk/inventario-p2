const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Product = require('../src/models/Product');
const Supplier = require('../src/models/Supplier');
const StockMovement = require('../src/models/StockMovement');
const {
  LIMITS,
  MAX_PRICE,
  MAX_STOCK,
  MAX_QUANTITY,
  isValidPhone,
  isValidSku,
  normalizeSearchQuery,
  numberFromInput,
  messagesFrom,
  fieldErrorsFrom,
  expectedFormErrors
} = require('../src/utils/validation');

test('validation: isValidPhone acepta formatos validos y rechaza invalidos', () => {
  assert.equal(isValidPhone('+57 300 123 4567'), true);
  assert.equal(isValidPhone('(601) 555-0142'), true);
  assert.equal(isValidPhone('3001234567'), true);
  assert.equal(isValidPhone(''), true);

  assert.equal(isValidPhone('abc12345'), false);
  assert.equal(isValidPhone('123'), false);
  assert.equal(isValidPhone('1234567890123456'), false);
  assert.equal(isValidPhone('+57 300 123 4567 8901'), false);
  assert.equal(isValidPhone('300-123-4567 ext 9'), false);
});

test('validation: isValidSku acepta codigos validos y rechaza espacios o simbolos', () => {
  assert.equal(isValidSku('TEC-001'), true);
  assert.equal(isValidSku('A_1.2'), true);
  assert.equal(isValidSku('-TEC'), false);
  assert.equal(isValidSku('TEC 001'), false);
  assert.equal(isValidSku('TEC/001'), false);
  assert.equal(isValidSku(''), false);
  assert.equal(isValidSku('A'.repeat(LIMITS.productSku + 1)), false);
});

test('validation: normalizeSearchQuery recorta, limpia y limita la busqueda', () => {
  assert.equal(normalizeSearchQuery('  teclado  '), 'teclado');
  assert.equal(normalizeSearchQuery(undefined), '');
  assert.equal(normalizeSearchQuery('x'.repeat(250)).length, LIMITS.searchQuery);
});

test('validation: numberFromInput distingue vacios de numeros invalidos', () => {
  assert.equal(numberFromInput(''), undefined);
  assert.equal(numberFromInput('   '), undefined);
  assert.equal(numberFromInput(null), undefined);
  assert.equal(numberFromInput('12.5'), 12.5);
  assert.equal(Number.isNaN(numberFromInput('abc')), true);
});

test('validation: helpers de errores separan mensajes y errores por campo', () => {
  const items = [
    { field: 'name', message: 'El nombre es obligatorio.' },
    { field: 'name', message: 'Otro mensaje para el mismo campo.' },
    { field: 'sku', message: 'El Codigo es obligatorio.' }
  ];

  assert.deepEqual(messagesFrom(items), [
    'El nombre es obligatorio.',
    'Otro mensaje para el mismo campo.',
    'El Codigo es obligatorio.'
  ]);
  assert.deepEqual(fieldErrorsFrom(items), {
    name: 'El nombre es obligatorio.',
    sku: 'El Codigo es obligatorio.'
  });
});

test('validation: expectedFormErrors traduce duplicados y errores de Mongoose', () => {
  const duplicate = expectedFormErrors({ code: 11000, keyValue: { sku: 'TEC-001' } });
  assert.equal(duplicate[0].field, 'sku');
  assert.equal(duplicate[0].message, 'Ya existe un registro con ese Codigo.');

  const validation = expectedFormErrors({
    name: 'ValidationError',
    errors: {
      phone: { name: 'ValidatorError', message: 'El telefono no es valido.' },
      price: { name: 'CastError', path: 'price' }
    }
  });
  assert.equal(validation[0].field, 'phone');
  assert.equal(validation[0].message, 'El telefono no es valido.');
  assert.equal(validation[1].message, 'El campo "precio" tiene un valor no valido.');
  assert.equal(expectedFormErrors(new Error('otro')), null);
});

test('Product: valida limites de precio, stock, descripcion y Codigo', () => {
  const base = {
    name: 'Producto valido',
    sku: 'PRO-001',
    description: 'Descripcion',
    price: 1000,
    stock: 5,
    minStock: 2,
    category: new mongoose.Types.ObjectId()
  };

  assert.equal(new Product(base).validateSync(), undefined);

  assert.ok(new Product({ ...base, price: -1 }).validateSync().errors.price);
  assert.ok(new Product({ ...base, price: MAX_PRICE + 1 }).validateSync().errors.price);
  assert.ok(new Product({ ...base, stock: 1.5 }).validateSync().errors.stock);
  assert.ok(new Product({ ...base, stock: MAX_STOCK + 1 }).validateSync().errors.stock);
  assert.ok(new Product({ ...base, minStock: -1 }).validateSync().errors.minStock);
  assert.ok(new Product({ ...base, description: 'a'.repeat(LIMITS.productDescription + 1) }).validateSync().errors.description);
  assert.ok(new Product({ ...base, sku: 'PRO 001' }).validateSync().errors.sku);
});

test('Supplier: valida el formato del telefono sin exigirlo', () => {
  assert.equal(new Supplier({ name: 'Proveedor Vacio', phone: '' }).validateSync(), undefined);
  assert.equal(new Supplier({ name: 'Proveedor Valido', phone: '+57 300 123 4567' }).validateSync(), undefined);

  const error = new Supplier({ name: 'Proveedor Invalido', phone: 'abc123' }).validateSync();
  assert.ok(error);
  assert.ok(error.errors.phone);
});

test('StockMovement: exige cantidad entera dentro de rango', () => {
  const base = {
    product: new mongoose.Types.ObjectId(),
    type: 'entrada',
    quantity: 10,
    previousStock: 0,
    newStock: 10
  };

  assert.equal(new StockMovement(base).validateSync(), undefined);
  assert.ok(new StockMovement({ ...base, quantity: 1.5 }).validateSync().errors.quantity);
  assert.ok(new StockMovement({ ...base, quantity: -1 }).validateSync().errors.quantity);
  assert.ok(new StockMovement({ ...base, quantity: MAX_QUANTITY + 1 }).validateSync().errors.quantity);
  assert.ok(new StockMovement({ ...base, reason: 'a'.repeat(LIMITS.movementReason + 1) }).validateSync().errors.reason);
});
