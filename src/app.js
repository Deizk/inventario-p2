require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const expressLayouts = require('express-ejs-layouts');

const activeTab = require('./middleware/activeTab');
const flashLocals = require('./middleware/flash');
const { requireAuth, requireRole } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errors');
const { formatCurrency, formatDate, formatNumber } = require('./utils/format');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layout');
app.set('layout extractScripts', false);
app.use(expressLayouts);
app.use(activeTab);

app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));
app.use(
  methodOverride((req) => {
    const method =
      req.body && typeof req.body._method === 'string'
        ? req.body._method
        : req.query && typeof req.query._method === 'string'
          ? req.query._method
          : '';
    const normalized = String(method).trim().toUpperCase();
    return normalized === 'PUT' || normalized === 'DELETE' ? normalized : undefined;
  })
);
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'inventario-secreto-local',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 8
    }
  })
);
app.use(flash());
app.use(flashLocals);

app.locals.formatCurrency = formatCurrency;
app.locals.formatDate = formatDate;
app.locals.formatNumber = formatNumber;
app.locals.movementMeta = {
  entrada: { label: 'Entrada', classes: 'bg-emerald-100 text-emerald-700', sign: '+' },
  salida: { label: 'Salida', classes: 'bg-rose-100 text-rose-700', sign: '-' },
  ajuste: { label: 'Ajuste', classes: 'bg-amber-100 text-amber-700', sign: '=' }
};

app.use('/', require('./routes/auth'));

app.use(requireAuth);

app.get('/', (req, res) => {
  const role = req.session.user.role;
  return res.redirect(role === 'cajero' ? '/mantenimiento' : '/productos');
});

app.get('/mantenimiento', requireRole('cajero'), (req, res) => {
  return res.render('pages/cajero/mantenimiento', {
    title: 'Mantenimiento',
    layout: false
  });
});

app.use('/productos', requireRole('admin'), require('./routes/products'));
app.use('/categorias', requireRole('admin'), require('./routes/categories'));
app.use('/proveedores', requireRole('admin'), require('./routes/suppliers'));
app.use('/movimientos', requireRole('admin'), require('./routes/movements'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
