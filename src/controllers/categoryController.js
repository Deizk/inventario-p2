const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex, getPagination, buildExtraQuery } = require('../utils/pagination');
const {
  LIMITS,
  normalizeSearchQuery,
  messagesFrom,
  fieldErrorsFrom,
  expectedFormErrors
} = require('../utils/validation');

async function renderForm(
  res,
  { category = null, formData, formErrors = [], fieldErrors = {}, status = 200 }
) {
  return res.status(status).render('pages/categories/form', {
    title: category ? 'Editar categoria' : 'Nueva categoria',
    category,
    isEdit: Boolean(category),
    formData,
    formErrors,
    fieldErrors
  });
}

function validateCategory(data) {
  const errors = [];

  if (!data.name) {
    errors.push({ field: 'name', message: 'El nombre de la categoria es obligatorio.' });
  } else if (data.name.length > LIMITS.categoryName) {
    errors.push({ field: 'name', message: 'El nombre no puede superar 80 caracteres.' });
  }

  if (data.description.length > LIMITS.categoryDescription) {
    errors.push({
      field: 'description',
      message: 'La descripcion no puede superar 250 caracteres.'
    });
  }

  return errors;
}

const index = asyncHandler(async (req, res) => {
  const q = normalizeSearchQuery(req.query.q);
  const filter = {};
  if (q) {
    filter.name = new RegExp(escapeRegex(q), 'i');
  }

  const total = await Category.countDocuments(filter);
  const pagination = getPagination(req.query, total, 10);

  const [categories, counts] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).skip(pagination.skip).limit(pagination.perPage).lean(),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
  ]);

  const countMap = Object.fromEntries(counts.map((item) => [String(item._id), item.count]));

  return res.render('pages/categories/index', {
    title: 'Categorias',
    categories,
    countMap,
    filters: { q },
    pagination,
    baseUrl: '/categorias',
    extraQuery: buildExtraQuery({ q })
  });
});

const newForm = asyncHandler(async (req, res) => {
  return renderForm(res, { formData: { name: '', description: '' } });
});

const create = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const errors = validateCategory({ name, description });

  if (!errors.length) {
    const existing = await Category.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' }
    }).lean();
    if (existing) {
      errors.push({
        field: 'name',
        message: `Ya existe una categoria llamada "${existing.name}".`
      });
    }
  }

  if (errors.length) {
    return renderForm(res, {
      formData: { name, description },
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  try {
    await Category.create({ name, description });
  } catch (error) {
    const expected = expectedFormErrors(error);
    if (!expected) throw error;
    return renderForm(res, {
      formData: { name, description },
      formErrors: messagesFrom(expected),
      fieldErrors: fieldErrorsFrom(expected),
      status: 422
    });
  }

  req.flash('success', `Categoria "${name}" creada correctamente.`);
  return res.redirect('/categorias');
});

const editForm = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Categoria no encontrada.');

  const category = await Category.findById(id).lean();
  if (!category) throw httpError(404, 'Categoria no encontrada.');

  return renderForm(res, {
    category,
    formData: { name: category.name, description: category.description || '' }
  });
});

const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Categoria no encontrada.');

  const category = await Category.findById(id);
  if (!category) throw httpError(404, 'Categoria no encontrada.');

  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();
  const errors = validateCategory({ name, description });

  if (!errors.length) {
    const duplicate = await Category.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
      _id: { $ne: category._id }
    }).lean();
    if (duplicate) {
      errors.push({
        field: 'name',
        message: `Ya existe otra categoria llamada "${duplicate.name}".`
      });
    }
  }

  if (errors.length) {
    return renderForm(res, {
      category,
      formData: { name, description },
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  category.name = name;
  category.description = description;

  try {
    await category.save();
  } catch (error) {
    const expected = expectedFormErrors(error);
    if (!expected) throw error;
    return renderForm(res, {
      category,
      formData: { name, description },
      formErrors: messagesFrom(expected),
      fieldErrors: fieldErrorsFrom(expected),
      status: 422
    });
  }

  req.flash('success', `Categoria "${category.name}" actualizada correctamente.`);
  return res.redirect('/categorias');
});

const destroy = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Categoria no encontrada.');

  const productsCount = await Product.countDocuments({ category: id });
  if (productsCount > 0) {
    req.flash(
      'error',
      `No se puede eliminar la categoria porque tiene ${productsCount} producto(s) asociado(s). Reasignalos primero.`
    );
    return res.redirect('/categorias');
  }

  const category = await Category.findByIdAndDelete(id);
  if (!category) throw httpError(404, 'Categoria no encontrada.');

  req.flash('success', `Categoria "${category.name}" eliminada correctamente.`);
  return res.redirect('/categorias');
});

module.exports = { index, newForm, create, editForm, update, destroy };
