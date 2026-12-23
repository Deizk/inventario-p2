const mongoose = require('mongoose');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex, getPagination, buildExtraQuery } = require('../utils/pagination');
const {
  EMAIL_REGEX,
  LIMITS,
  isValidPhone,
  normalizeSearchQuery,
  messagesFrom,
  fieldErrorsFrom,
  expectedFormErrors
} = require('../utils/validation');

async function renderForm(
  res,
  { supplier = null, formData, formErrors = [], fieldErrors = {}, status = 200 }
) {
  return res.status(status).render('pages/suppliers/form', {
    title: supplier ? 'Editar proveedor' : 'Nuevo proveedor',
    supplier,
    isEdit: Boolean(supplier),
    formData,
    formErrors,
    fieldErrors
  });
}

function parseSupplier(body) {
  return {
    name: String(body.name || '').trim(),
    contactName: String(body.contactName || '').trim(),
    phone: String(body.phone || '').trim(),
    email: String(body.email || '').trim().toLowerCase(),
    address: String(body.address || '').trim()
  };
}

function validateSupplier(data) {
  const errors = [];

  if (!data.name) {
    errors.push({ field: 'name', message: 'El nombre del proveedor es obligatorio.' });
  } else if (data.name.length > LIMITS.supplierName) {
    errors.push({ field: 'name', message: 'El nombre no puede superar 100 caracteres.' });
  }

  if (data.contactName.length > LIMITS.supplierContact) {
    errors.push({ field: 'contactName', message: 'El contacto no puede superar 100 caracteres.' });
  }

  if (data.phone.length > LIMITS.supplierPhone) {
    errors.push({
      field: 'phone',
      message: 'El telefono no puede superar 30 caracteres.'
    });
  } else if (data.phone && !isValidPhone(data.phone)) {
    errors.push({
      field: 'phone',
      message:
        'El telefono debe tener entre 7 y 15 digitos y solo puede incluir numeros, espacios, +, - y parentesis.'
    });
  }

  if (data.email.length > LIMITS.supplierEmail) {
    errors.push({ field: 'email', message: 'El correo no puede superar 120 caracteres.' });
  } else if (data.email && !EMAIL_REGEX.test(data.email)) {
    errors.push({
      field: 'email',
      message: 'El correo electronico no tiene un formato valido.'
    });
  }

  if (data.address.length > LIMITS.supplierAddress) {
    errors.push({ field: 'address', message: 'La direccion no puede superar 200 caracteres.' });
  }

  return errors;
}

const index = asyncHandler(async (req, res) => {
  const q = normalizeSearchQuery(req.query.q);
  const filter = {};
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { contactName: regex }, { email: regex }];
  }

  const total = await Supplier.countDocuments(filter);
  const pagination = getPagination(req.query, total, 10);

  const [suppliers, counts] = await Promise.all([
    Supplier.find(filter).sort({ name: 1 }).skip(pagination.skip).limit(pagination.perPage).lean(),
    Product.aggregate([
      { $match: { supplier: { $ne: null } } },
      { $group: { _id: '$supplier', count: { $sum: 1 } } }
    ])
  ]);

  const countMap = Object.fromEntries(counts.map((item) => [String(item._id), item.count]));

  return res.render('pages/suppliers/index', {
    title: 'Proveedores',
    suppliers,
    countMap,
    filters: { q },
    pagination,
    baseUrl: '/proveedores',
    extraQuery: buildExtraQuery({ q })
  });
});

const newForm = asyncHandler(async (req, res) => {
  return renderForm(res, {
    formData: { name: '', contactName: '', phone: '', email: '', address: '' }
  });
});

const create = asyncHandler(async (req, res) => {
  const data = parseSupplier(req.body);
  const errors = validateSupplier(data);

  if (!errors.length) {
    const existing = await Supplier.findOne({
      name: { $regex: `^${escapeRegex(data.name)}$`, $options: 'i' }
    }).lean();
    if (existing) {
      errors.push({
        field: 'name',
        message: `Ya existe un proveedor llamado "${existing.name}".`
      });
    }
  }

  if (errors.length) {
    return renderForm(res, {
      formData: data,
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  try {
    await Supplier.create(data);
  } catch (error) {
    const expected = expectedFormErrors(error);
    if (!expected) throw error;
    return renderForm(res, {
      formData: data,
      formErrors: messagesFrom(expected),
      fieldErrors: fieldErrorsFrom(expected),
      status: 422
    });
  }

  req.flash('success', `Proveedor "${data.name}" creado correctamente.`);
  return res.redirect('/proveedores');
});

const editForm = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Proveedor no encontrado.');

  const supplier = await Supplier.findById(id).lean();
  if (!supplier) throw httpError(404, 'Proveedor no encontrado.');

  return renderForm(res, {
    supplier,
    formData: {
      name: supplier.name,
      contactName: supplier.contactName || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || ''
    }
  });
});

const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Proveedor no encontrado.');

  const supplier = await Supplier.findById(id);
  if (!supplier) throw httpError(404, 'Proveedor no encontrado.');

  const data = parseSupplier(req.body);
  const errors = validateSupplier(data);

  if (!errors.length) {
    const duplicate = await Supplier.findOne({
      name: { $regex: `^${escapeRegex(data.name)}$`, $options: 'i' },
      _id: { $ne: supplier._id }
    }).lean();
    if (duplicate) {
      errors.push({
        field: 'name',
        message: `Ya existe otro proveedor llamado "${duplicate.name}".`
      });
    }
  }

  if (errors.length) {
    return renderForm(res, {
      supplier,
      formData: data,
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  supplier.name = data.name;
  supplier.contactName = data.contactName;
  supplier.phone = data.phone;
  supplier.email = data.email;
  supplier.address = data.address;

  try {
    await supplier.save();
  } catch (error) {
    const expected = expectedFormErrors(error);
    if (!expected) throw error;
    return renderForm(res, {
      supplier,
      formData: data,
      formErrors: messagesFrom(expected),
      fieldErrors: fieldErrorsFrom(expected),
      status: 422
    });
  }

  req.flash('success', `Proveedor "${supplier.name}" actualizado correctamente.`);
  return res.redirect('/proveedores');
});

const destroy = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Proveedor no encontrado.');

  const productsCount = await Product.countDocuments({ supplier: id });
  if (productsCount > 0) {
    req.flash(
      'error',
      `No se puede eliminar el proveedor porque tiene ${productsCount} producto(s) asociado(s). Reasignalos primero.`
    );
    return res.redirect('/proveedores');
  }

  const supplier = await Supplier.findByIdAndDelete(id);
  if (!supplier) throw httpError(404, 'Proveedor no encontrado.');

  req.flash('success', `Proveedor "${supplier.name}" eliminado correctamente.`);
  return res.redirect('/proveedores');
});

module.exports = { index, newForm, create, editForm, update, destroy };
