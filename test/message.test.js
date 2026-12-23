const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Message = require('../src/models/Message');
const { normalizePhoneForWhatsApp, buildWhatsAppUrl } = require('../src/utils/whatsapp');

const validData = () => ({
  supplier: new mongoose.Types.ObjectId(),
  phone: '+57 301 482 7615',
  message: 'Hola, queremos realizar un pedido.',
  template: 'pedido',
  sentBy: new mongoose.Types.ObjectId()
});

test('Message: acepta un mensaje valido con sus campos obligatorios', () => {
  const message = new Message(validData());

  assert.equal(message.validateSync(), undefined);
  assert.equal(message.template, 'pedido');
});

test('Message: exige proveedor, telefono, mensaje y usuario', () => {
  const error = new Message({}).validateSync();

  assert.ok(error);
  assert.ok(error.errors.supplier);
  assert.ok(error.errors.phone);
  assert.ok(error.errors.message);
  assert.ok(error.errors.sentBy);
});

test('Message: rechaza plantillas no permitidas', () => {
  const message = new Message({ ...validData(), template: 'promocion' });
  const error = message.validateSync();

  assert.ok(error);
  assert.ok(error.errors.template);
  assert.equal(error.errors.template.message, 'Plantilla de mensaje invalida');
});

test('Message: rechaza un mensaje de mas de 1000 caracteres', () => {
  const message = new Message({ ...validData(), message: 'a'.repeat(1001) });
  const error = message.validateSync();

  assert.ok(error);
  assert.ok(error.errors.message);
});

test('Message: usa personalizado como plantilla por defecto', () => {
  const data = validData();
  delete data.template;
  const message = new Message(data);

  assert.equal(message.template, 'personalizado');
  assert.deepEqual(Message.templates, ['pedido', 'cotizacion', 'recordatorio', 'personalizado']);
});

test('whatsapp: normaliza telefonos colombianos con y sin indicativo', () => {
  assert.equal(normalizePhoneForWhatsApp('+57 301 482 7615'), '573014827615');
  assert.equal(normalizePhoneForWhatsApp('300 123 4567'), '573001234567');
  assert.equal(normalizePhoneForWhatsApp('(601) 555-0142'), '576015550142');
  assert.equal(normalizePhoneForWhatsApp(''), '');
});

test('whatsapp: construye la URL con el mensaje codificado', () => {
  const url = buildWhatsAppUrl('+57 301 482 7615', 'Hola, ¿hay disponibilidad?');

  assert.ok(url.startsWith('https://wa.me/573014827615?text='));
  assert.ok(url.includes(encodeURIComponent('Hola, ¿hay disponibilidad?')));
});

test('whatsapp: devuelve cadena vacia si no hay telefono', () => {
  assert.equal(buildWhatsAppUrl('', 'Hola'), '');
  assert.equal(buildWhatsAppUrl('---', 'Hola'), '');
});
