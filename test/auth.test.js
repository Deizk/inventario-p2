const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const {
  homeForRole,
  requireAuth,
  redirectIfAuthenticated,
  requireRole
} = require('../src/middleware/auth');

function createResponse() {
  return {
    redirectLocation: null,
    locals: {},
    redirect(location) {
      this.redirectLocation = location;
      return this;
    }
  };
}

test('homeForRole: admin va a productos y cajero a mantenimiento', () => {
  assert.equal(homeForRole('admin'), '/productos');
  assert.equal(homeForRole('cajero'), '/mantenimiento');
  assert.equal(homeForRole(undefined), '/productos');
});

test('requireAuth: sin sesion redirige al login', () => {
  const req = { session: {} };
  const res = createResponse();
  let called = false;

  requireAuth(req, res, () => {
    called = true;
  });

  assert.equal(called, false);
  assert.equal(res.redirectLocation, '/login');
});

test('requireAuth: con sesion expone currentUser y continua', () => {
  const user = { id: '1', username: 'admin', name: 'Administrador', role: 'admin' };
  const req = { session: { user } };
  const res = createResponse();
  let called = false;

  requireAuth(req, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.deepEqual(res.locals.currentUser, user);
});

test('redirectIfAuthenticated: redirige segun el rol', () => {
  const adminRes = createResponse();
  redirectIfAuthenticated({ session: { user: { role: 'admin' } } }, adminRes, () => {
    assert.fail('no debe llamar next');
  });
  assert.equal(adminRes.redirectLocation, '/productos');

  const cajeroRes = createResponse();
  redirectIfAuthenticated({ session: { user: { role: 'cajero' } } }, cajeroRes, () => {
    assert.fail('no debe llamar next');
  });
  assert.equal(cajeroRes.redirectLocation, '/mantenimiento');
});

test('redirectIfAuthenticated: sin sesion continua al login', () => {
  const res = createResponse();
  let called = false;

  redirectIfAuthenticated({ session: {} }, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(res.redirectLocation, null);
});

test('requireRole: cajero no puede acceder a rutas de admin', () => {
  const req = { session: { user: { username: 'cajero', role: 'cajero' } } };
  const res = createResponse();
  let called = false;

  requireRole('admin')(req, res, () => {
    called = true;
  });

  assert.equal(called, false);
  assert.equal(res.redirectLocation, '/mantenimiento');
});

test('requireRole: admin no puede acceder a la vista de cajero', () => {
  const req = { session: { user: { username: 'admin', role: 'admin' } } };
  const res = createResponse();
  let called = false;

  requireRole('cajero')(req, res, () => {
    called = true;
  });

  assert.equal(called, false);
  assert.equal(res.redirectLocation, '/productos');
});

test('requireRole: admin accede a rutas de admin', () => {
  const req = { session: { user: { username: 'admin', role: 'admin' } } };
  const res = createResponse();
  let called = false;

  requireRole('admin')(req, res, () => {
    called = true;
  });

  assert.equal(called, true);
});

test('User: rechaza un rol invalido', () => {
  const user = new User({
    username: 'prueba',
    name: 'Prueba',
    passwordHash: 'hash',
    role: 'supervisor'
  });

  const error = user.validateSync();
  assert.ok(error);
  assert.ok(error.errors.role);
});

test('bcrypt: una contrasena se verifica solo con su hash', async () => {
  const hash = await bcrypt.hash('Admin123*', 4);
  assert.notEqual(hash, 'Admin123*');
  assert.equal(await bcrypt.compare('Admin123*', hash), true);
  assert.equal(await bcrypt.compare('otra', hash), false);
});
