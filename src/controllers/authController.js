const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { users: initialUsers } = require('../data/initialData');
const asyncHandler = require('../utils/asyncHandler');
const { homeForRole } = require('../middleware/auth');
const { LIMITS, messagesFrom, fieldErrorsFrom } = require('../utils/validation');

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

function renderLogin(
  res,
  { formData = { username: '' }, formErrors = [], fieldErrors = {}, status = 200 } = {}
) {
  return res.status(status).render('pages/auth/login', {
    title: 'Iniciar sesion',
    layout: false,
    formData,
    formErrors,
    fieldErrors,
    demoUsers: initialUsers.map((user) => ({
      username: user.username,
      password: user.password,
      name: user.name,
      role: user.role
    }))
  });
}

const showLogin = (req, res) => renderLogin(res);

const login = asyncHandler(async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const formData = { username };
  const errors = [];

  if (!username) {
    errors.push({ field: 'username', message: 'El usuario es obligatorio.' });
  } else if (username.length > LIMITS.username) {
    errors.push({
      field: 'username',
      message: 'El usuario no puede superar 40 caracteres.'
    });
  }

  if (!password) {
    errors.push({ field: 'password', message: 'La contrasena es obligatoria.' });
  } else if (password.length > LIMITS.password) {
    errors.push({
      field: 'password',
      message: 'La contrasena no puede superar 200 caracteres.'
    });
  }

  if (errors.length) {
    return renderLogin(res, {
      formData,
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  const user = await User.findOne({ username, active: true });
  const passwordValid = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !passwordValid) {
    return renderLogin(res, {
      formData,
      formErrors: ['Usuario o contrasena incorrectos.'],
      status: 401
    });
  }

  await regenerateSession(req);
  req.session.user = {
    id: String(user._id),
    username: user.username,
    name: user.name,
    role: user.role
  };
  req.flash('success', `Bienvenido, ${user.name}.`);
  await saveSession(req);

  return res.redirect(homeForRole(user.role));
});

const logout = asyncHandler(async (req, res) => {
  if (req.session) {
    await destroySession(req);
  }
  res.clearCookie('connect.sid');
  return res.redirect('/login');
});

module.exports = { showLogin, login, logout };
