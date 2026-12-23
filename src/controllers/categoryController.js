const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex, getPagination, buildExtraQuery } = require('../utils/pagination');

async function renderForm(res, { category = null, formData, formErrors = [], status = 200 }) {
  return res.status(status).render('pages/categories/form', {
    title: category ? 'Editar categoria' : 'Nueva categoria',
    category,
    isEdit: Boolean(category),
    formData,
    formErrors
  });
}

const index = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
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
  const errors = [];

  if (!name) errors.push('El nombre de la categoria es obligatorio.');
  else if (name.length > 80) errors.push('El nombre no puede superar 80 caracteres.');
  if (description.length > 250) errors.push('La descripcion no puede superar 250 caracteres.');

  if (!errors.length) {
    const existing = await Category.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' }
    }).lean();
    if (existing) errors.push(`Ya existe una categoria llamada "${existing.name}".`);
  }

  if (errors.length) {
    return renderForm(res, { formData: { name, description }, formErrors: errors, status: 422 });
  }

  await Category.create({ name, description });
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
  const errors = [];

  if (!name) errors.push('El nombre de la categoria es obligatorio.');
  else if (name.length > 80) errors.push('El nombre no puede superar 80 caracteres.');
  if (description.length > 250) errors.push('La descripcion no puede superar 250 caracteres.');

  if (!errors.length) {
    const duplicate = await Category.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
      _id: { $ne: category._id }
    }).lean();
    if (duplicate) errors.push(`Ya existe otra categoria llamada "${duplicate.name}".`);
  }

  if (errors.length) {
    return renderForm(res, {
      category,
      formData: { name, description },
      formErrors: errors,
      status: 422
    });
  }

  category.name = name;
  category.description = description;
  await category.save();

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
