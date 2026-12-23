const FIELD_LABELS = {
  sku: 'Codigo',
  name: 'nombre',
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
  _id: 'identificador'
};

const STATUS_TITLES = {
  400: 'Solicitud invalida',
  401: 'No autorizado',
  403: 'Acceso denegado',
  404: 'Recurso no encontrado',
  409: 'Registro duplicado',
  413: 'Solicitud demasiado grande',
  422: 'Datos invalidos',
  500: 'Error interno',
  503: 'Servicio no disponible'
};

const SERVICE_UNAVAILABLE_NAMES = new Set([
  'MongooseServerSelectionError',
  'MongoServerSelectionError',
  'MongoNetworkError',
  'MongoNetworkTimeoutError',
  'MongoNotConnectedError',
  'MongoTopologyClosedError'
]);

function fieldLabel(field) {
  const key = String(field || '').split('.').pop();
  return FIELD_LABELS[key] || key || 'campo';
}

function duplicateMessage(error) {
  const source = error.keyValue && typeof error.keyValue === 'object' ? error.keyValue : {};
  let keys = Object.keys(source);

  if (!keys.length && error.keyPattern && typeof error.keyPattern === 'object') {
    keys = Object.keys(error.keyPattern);
  }

  if (!keys.length) return 'Ya existe un registro con los mismos datos.';

  const parts = keys.map((key) => {
    const label = fieldLabel(key);
    const value = source[key];
    return value === undefined || value === null || value === ''
      ? `ese ${label}`
      : `ese ${label} (${String(value)})`;
  });

  return `Ya existe un registro con ${parts.join(' y ')}.`;
}

function validationMessages(error) {
  const entries = error.errors && typeof error.errors === 'object' ? Object.values(error.errors) : [];
  const messages = entries.map((entry) => {
    if (entry && entry.name === 'CastError') {
      return `El campo "${fieldLabel(entry.path)}" tiene un valor no valido.`;
    }
    if (entry && entry.message) return entry.message;
    return 'Uno de los campos enviados no es valido.';
  });

  return messages.length ? messages : ['Los datos enviados no son validos.'];
}

function normalizeError(error) {
  const err = error || {};

  if (err.code === 11000) {
    return {
      status: 409,
      title: STATUS_TITLES[409],
      message: duplicateMessage(err),
      errors: []
    };
  }

  if (err.name === 'ValidationError') {
    return {
      status: 422,
      title: STATUS_TITLES[422],
      message: 'Revisa la informacion enviada.',
      errors: validationMessages(err)
    };
  }

  if (err.name === 'CastError') {
    return {
      status: 400,
      title: STATUS_TITLES[400],
      message: `El valor enviado para "${fieldLabel(err.path)}" no es valido.`,
      errors: []
    };
  }

  if (err.type === 'entity.parse.failed') {
    return {
      status: 400,
      title: STATUS_TITLES[400],
      message: 'El cuerpo de la solicitud no tiene un formato JSON valido.',
      errors: []
    };
  }

  if (err.type === 'entity.too.large') {
    return {
      status: 413,
      title: STATUS_TITLES[413],
      message: 'La solicitud es demasiado grande para ser procesada.',
      errors: []
    };
  }

  if (SERVICE_UNAVAILABLE_NAMES.has(err.name)) {
    return {
      status: 503,
      title: STATUS_TITLES[503],
      message: 'El servicio no esta disponible temporalmente. Intenta de nuevo en unos minutos.',
      errors: []
    };
  }

  const rawStatus = Number(err.status || err.statusCode);
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;

  if (status >= 500) {
    return {
      status,
      title: status === 503 ? STATUS_TITLES[503] : STATUS_TITLES[500],
      message:
        status === 503
          ? 'El servicio no esta disponible temporalmente. Intenta de nuevo en unos minutos.'
          : 'Ocurrio un error inesperado. Intenta nuevamente en unos segundos.',
      errors: []
    };
  }

  return {
    status,
    title: STATUS_TITLES[status] || 'Solicitud invalida',
    message: err.message || 'La solicitud no pudo ser procesada.',
    errors: []
  };
}

function logError(status, req, error) {
  const method = req && req.method ? req.method : 'GET';
  const url = req && (req.originalUrl || req.url) ? req.originalUrl || req.url : '';
  const message = error && error.message ? error.message : 'Error desconocido';
  const prefix = `[${status}] ${method} ${url}`.trim();

  if (status >= 500) {
    console.error(`${prefix} - ${message}`);
    if (error && error.stack) console.error(error.stack);
    return;
  }

  console.warn(`${prefix} - ${message}`);
}

function notFound(req, res) {
  res.status(404).render('pages/error', {
    title: 'Pagina no encontrada',
    code: 404,
    message: 'La pagina que buscas no existe o fue movida.',
    errors: [],
    detail: ''
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const normalized = normalizeError(error);
  const isProduction = process.env.NODE_ENV === 'production';
  const detail = !isProduction && normalized.status >= 500 && error && error.stack ? error.stack : '';

  logError(normalized.status, req, error);

  res.status(normalized.status).render('pages/error', {
    title: normalized.title,
    code: normalized.status,
    message: normalized.message,
    errors: normalized.errors,
    detail
  });
}

module.exports = { notFound, errorHandler, normalizeError };
