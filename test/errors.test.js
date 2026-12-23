const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeError, errorHandler } = require('../src/middleware/errors');

function captureConsole(fn) {
  const logs = { warn: [], error: [] };
  const originalWarn = console.warn;
  const originalError = console.error;

  console.warn = (...args) => logs.warn.push(args.join(' '));
  console.error = (...args) => logs.error.push(args.join(' '));

  try {
    fn();
  } finally {
    console.warn = originalWarn;
    console.error = originalError;
  }

  return logs;
}

function createResponse() {
  return {
    headersSent: false,
    statusCode: null,
    rendered: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    render(view, locals) {
      this.rendered = { view, locals };
      return this;
    }
  };
}

test('normalizeError: E11000 con SKU responde 409 con mensaje claro', () => {
  const result = normalizeError({ code: 11000, keyValue: { sku: 'TEC-001' } });

  assert.equal(result.status, 409);
  assert.equal(result.title, 'Registro duplicado');
  assert.equal(result.message, 'Ya existe un registro con ese Codigo (TEC-001).');
  assert.deepEqual(result.errors, []);
});

test('normalizeError: E11000 con nombre responde 409 sin exponer detalles internos', () => {
  const result = normalizeError({ code: 11000, keyValue: { name: 'Electronica' } });

  assert.equal(result.status, 409);
  assert.equal(result.message, 'Ya existe un registro con ese nombre (Electronica).');
});

test('normalizeError: E11000 sin keyValue usa mensaje generico', () => {
  assert.equal(normalizeError({ code: 11000 }).message, 'Ya existe un registro con los mismos datos.');
});

test('normalizeError: ValidationError responde 422 y traduce CastError anidado', () => {
  const error = Object.assign(new Error('Supplier validation failed'), {
    name: 'ValidationError',
    errors: {
      email: { name: 'ValidatorError', message: 'El correo electronico no tiene un formato valido.' },
      price: { name: 'CastError', path: 'price' }
    }
  });

  const result = normalizeError(error);

  assert.equal(result.status, 422);
  assert.equal(result.title, 'Datos invalidos');
  assert.equal(result.message, 'Revisa la informacion enviada.');
  assert.deepEqual(result.errors, [
    'El correo electronico no tiene un formato valido.',
    'El campo "precio" tiene un valor no valido.'
  ]);
});

test('normalizeError: CastError responde 400 con el campo afectado', () => {
  const result = normalizeError({ name: 'CastError', path: '_id' });

  assert.equal(result.status, 400);
  assert.equal(result.title, 'Solicitud invalida');
  assert.equal(result.message, 'El valor enviado para "identificador" no es valido.');
});

test('normalizeError: JSON mal formado responde 400', () => {
  const result = normalizeError({ type: 'entity.parse.failed' });

  assert.equal(result.status, 400);
  assert.equal(result.message, 'El cuerpo de la solicitud no tiene un formato JSON valido.');
});

test('normalizeError: payload demasiado grande responde 413', () => {
  const result = normalizeError({ type: 'entity.too.large' });

  assert.equal(result.status, 413);
  assert.equal(result.title, 'Solicitud demasiado grande');
});

test('normalizeError: error de conexion a MongoDB responde 503', () => {
  const result = normalizeError({ name: 'MongooseServerSelectionError', message: 'connect ECONNREFUSED' });

  assert.equal(result.status, 503);
  assert.equal(result.title, 'Servicio no disponible');
  assert.equal(result.message, 'El servicio no esta disponible temporalmente. Intenta de nuevo en unos minutos.');
});

test('normalizeError: error desconocido responde 500 sin filtrar el mensaje interno', () => {
  const result = normalizeError(new Error('detalle interno sensible'));

  assert.equal(result.status, 500);
  assert.equal(result.title, 'Error interno');
  assert.equal(result.message, 'Ocurrio un error inesperado. Intenta nuevamente en unos segundos.');
});

test('normalizeError: estado fuera de rango cae a 500', () => {
  assert.equal(normalizeError({ status: 999, message: 'raro' }).status, 500);
});

test('normalizeError: error 404 de controlador conserva su mensaje', () => {
  const result = normalizeError(Object.assign(new Error('Producto no encontrado.'), { status: 404 }));

  assert.equal(result.status, 404);
  assert.equal(result.title, 'Recurso no encontrado');
  assert.equal(result.message, 'Producto no encontrado.');
});

test('errorHandler: 4xx registra una sola linea sin stack y no envia detalle tecnico', () => {
  const res = createResponse();
  const error = Object.assign(new Error('Producto no encontrado.'), {
    status: 404,
    stack: 'Error: Producto no encontrado.\n    at productController.js:195'
  });
  const req = { method: 'GET', originalUrl: '/productos/abc/editar' };

  const logs = captureConsole(() => errorHandler(error, req, res, () => {}));

  assert.equal(res.statusCode, 404);
  assert.equal(res.rendered.view, 'pages/error');
  assert.equal(res.rendered.locals.title, 'Recurso no encontrado');
  assert.equal(res.rendered.locals.detail, '');
  assert.deepEqual(res.rendered.locals.errors, []);
  assert.deepEqual(logs.warn, ['[404] GET /productos/abc/editar - Producto no encontrado.']);
  assert.deepEqual(logs.error, []);
});

test('errorHandler: 400 por JSON invalido registra una linea y no envia stack', () => {
  const res = createResponse();
  const error = Object.assign(new SyntaxError('Unexpected end of JSON input'), {
    type: 'entity.parse.failed',
    status: 400
  });
  const req = { method: 'POST', originalUrl: '/proveedores' };

  const logs = captureConsole(() => errorHandler(error, req, res, () => {}));

  assert.equal(res.statusCode, 400);
  assert.equal(res.rendered.locals.message, 'El cuerpo de la solicitud no tiene un formato JSON valido.');
  assert.equal(res.rendered.locals.detail, '');
  assert.equal(logs.warn.length, 1);
  assert.deepEqual(logs.error, []);
});

test('errorHandler: 5xx registra stack en servidor y lo envia solo fuera de produccion', () => {
  const originalEnv = process.env.NODE_ENV;
  delete process.env.NODE_ENV;

  try {
    const error = new Error('fallo interno sensible');
    const req = { method: 'GET', originalUrl: '/productos' };

    const devRes = createResponse();
    const devLogs = captureConsole(() => errorHandler(error, req, devRes, () => {}));

    assert.equal(devRes.statusCode, 500);
    assert.equal(devRes.rendered.locals.message, 'Ocurrio un error inesperado. Intenta nuevamente en unos segundos.');
    assert.equal(devRes.rendered.locals.detail, error.stack);
    assert.equal(devLogs.error[0], '[500] GET /productos - fallo interno sensible');
    assert.equal(devLogs.error[1], error.stack);
    assert.deepEqual(devLogs.warn, []);

    process.env.NODE_ENV = 'production';
    const prodRes = createResponse();
    const prodLogs = captureConsole(() => errorHandler(error, req, prodRes, () => {}));

    assert.equal(prodRes.statusCode, 500);
    assert.equal(prodRes.rendered.locals.detail, '');
    assert.equal(prodLogs.error[0], '[500] GET /productos - fallo interno sensible');
    assert.equal(prodLogs.error[1], error.stack);
  } finally {
    if (originalEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalEnv;
    }
  }
});

test('errorHandler: si la respuesta ya fue enviada delega al siguiente middleware', () => {
  const error = new Error('tarde');
  const res = createResponse();
  res.headersSent = true;
  const nextCalls = [];

  errorHandler(error, { method: 'GET', originalUrl: '/x' }, res, (err) => nextCalls.push(err));

  assert.deepEqual(nextCalls, [error]);
  assert.equal(res.rendered, null);
});
