const test = require('node:test');
const assert = require('node:assert/strict');
const Supplier = require('../src/models/Supplier');
const { isValidEmail } = require('../src/utils/validators');

test('Supplier: rechaza correo con formato invalido', () => {
  const supplier = new Supplier({ name: 'Proveedor Prueba', email: 'correo-invalido' });
  const error = supplier.validateSync();

  assert.ok(error);
  assert.ok(error.errors.email);
  assert.equal(error.errors.email.message, 'El correo electronico no tiene un formato valido.');
});

test('Supplier: rechaza correos con espacios o sin dominio', () => {
  assert.ok(new Supplier({ name: 'Proveedor Prueba', email: 'a b@proveedor.com' }).validateSync());
  assert.ok(new Supplier({ name: 'Proveedor Prueba', email: 'ventas@proveedor' }).validateSync());
});

test('Supplier: acepta correo vacio u omitido', () => {
  assert.equal(new Supplier({ name: 'Proveedor Vacio', email: '' }).validateSync(), undefined);
  assert.equal(new Supplier({ name: 'Proveedor Sin Correo' }).validateSync(), undefined);
});

test('Supplier: acepta correo valido y lo normaliza a minusculas', () => {
  const supplier = new Supplier({ name: 'Proveedor Valido', email: 'Ventas@Proveedor.COM' });

  assert.equal(supplier.validateSync(), undefined);
  assert.equal(supplier.email, 'ventas@proveedor.com');
});

test('Supplier: sigue exigiendo el nombre', () => {
  const error = new Supplier({ name: '', email: 'ventas@proveedor.com' }).validateSync();

  assert.ok(error);
  assert.ok(error.errors.name);
});

test('validators: isValidEmail coincide con la validacion del modelo', () => {
  assert.equal(isValidEmail('ventas@proveedor.com'), true);
  assert.equal(isValidEmail('correo-invalido'), false);
});
