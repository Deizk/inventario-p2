const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const StockMovement = require('../models/StockMovement');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex, getPagination, buildExtraQuery } = require('../utils/pagination');

function parseProduct(body) {
  const data = {
    name: String(body.name || '').trim(),
    sku: String(body.sku || '').trim().toUpperCase(),
    description: String(body.description || '').trim(),
    price: body.price === '' || body.price == null ? undefined : Number(body.price),
    minStock: body.minStock === '' || body.minStock == null ? 5 : Number(body.minStock),
    category: String(body.category || '').trim(),
    supplier: String(body.supplier || '').trim(),
    active: body.active === 'on' || body.active === 'true'
  };

  if (body.stock !== undefined && body.stock !== '') {
    data.stock = Number(body.stock);
  }

  return data;
}

function validateProduct(data, { requireStock }) {
  const errors = [];

  if (!data.name) errors.push('El nombre del producto es obligatorio.');
  else if (data.name.length > 120) errors.push('El nombre no puede superar 120 caracteres.');
  if (!data.sku) errors.push('El SKU es obligatorio.');
  else if (data.sku.length > 40) errors.push('El SKU no puede superar 40 caracteres.');

  if (data.price === undefined || Number.isNaN(data.price)) {
    errors.push('El precio es obligatorio y debe ser un numero valido.');
  } else if (data.price < 0) {
    errors.push('El precio no puede ser negativo.');
  }

  if (requireStock) {
    if (data.stock === undefined || Number.isNaN(data.stock)) {
      errors.push('El stock inicial es obligatorio y debe ser un numero entero.');
    } else if (!Number.isInteger(data.stock) || data.stock < 0) {
      errors.push('El stock inicial debe ser un entero mayor o igual a 0.');
    }
  }

  if (Number.isNaN(data.minStock) || !Number.isInteger(data.minStock) || data.minStock < 0) {
    errors.push('El stock minimo debe ser un entero mayor o igual a 0.');
  }

  if (!data.category || !mongoose.isValidObjectId(data.category)) {
    errors.push('Selecciona una categoria valida.');
  }

  if (data.supplier && !mongoose.isValidObjectId(data.supplier)) {
    errors.push('El proveedor seleccionado no es valido.');
  }

  return errors;
}

function toFormData(product) {
  const categoryId = product.category && product.category._id ? product.category._id : product.category;
  const supplierId = product.supplier && product.supplier._id ? product.supplier._id : product.supplier;

  return {
    name: product.name || '',
    sku: product.sku || '',
    description: product.description || '',
    price: product.price ?? '',
    stock: product.stock ?? 0,
    minStock: product.minStock ?? 5,
    category: categoryId ? String(categoryId) : '',
    supplier: supplierId ? String(supplierId) : '',
    active: product.active !== false
  };
}

async function renderProductForm(res, { product = null, formData, formErrors = [], status = 200 }) {
  const [categories, suppliers] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Supplier.find().sort({ name: 1 }).lean()
  ]);

  return res.status(status).render('pages/products/form', {
    title: product ? 'Editar producto' : 'Nuevo producto',
    product,
    isEdit: Boolean(product),
    formData,
    formErrors,
    categories,
    suppliers
  });
}

const index = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const categoria = String(req.query.categoria || '').trim();
  const filter = {};

  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { sku: regex }];
  }
  if (categoria && mongoose.isValidObjectId(categoria)) {
    filter.category = categoria;
  }

  const total = await Product.countDocuments(filter);
  const pagination = getPagination(req.query, total);

  const [products, categories] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.perPage)
      .lean({ virtuals: true }),
    Category.find().sort({ name: 1 }).lean()
  ]);

  return res.render('pages/products/index', {
    title: 'Productos',
    products,
    categories,
    filters: { q, categoria },
    pagination,
    baseUrl: '/productos',
    extraQuery: buildExtraQuery({ q, categoria })
  });
});

const newForm = asyncHandler(async (req, res) => {
  return renderProductForm(res, {
    formData: { name: '', sku: '', description: '', price: '', stock: 0, minStock: 5, category: '', supplier: '', active: true }
  });
});

const create = asyncHandler(async (req, res) => {
  const data = parseProduct(req.body);
  const errors = validateProduct(data, { requireStock: true });
  const raw = req.body;

  const formData = {
    name: raw.name || '',
    sku: raw.sku || '',
    description: raw.description || '',
    price: raw.price ?? '',
    stock: raw.stock ?? '',
    minStock: raw.minStock ?? '',
    category: String(raw.category || ''),
    supplier: String(raw.supplier || ''),
    active: raw.active === 'on'
  };

  if (!errors.length) {
    const [categoryExists, supplierExists, skuExists] = await Promise.all([
      Category.exists({ _id: data.category }),
      data.supplier ? Supplier.exists({ _id: data.supplier }) : Promise.resolve(true),
      Product.exists({ sku: data.sku })
    ]);

    if (!categoryExists) errors.push('La categoria seleccionada no existe.');
    if (!supplierExists) errors.push('El proveedor seleccionado no existe.');
    if (skuExists) errors.push(`Ya existe un producto con el SKU ${data.sku}.`);
  }

  if (errors.length) {
    return renderProductForm(res, { formData, formErrors: errors, status: 422 });
  }

  await Product.create({
    name: data.name,
    sku: data.sku,
    description: data.description,
    price: data.price,
    stock: data.stock,
    minStock: data.minStock,
    category: data.category,
    supplier: data.supplier || null,
    active: data.active
  });

  req.flash('success', `Producto "${data.name}" creado correctamente.`);
  return res.redirect('/productos');
});

const editForm = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Producto no encontrado.');

  const product = await Product.findById(id).lean();
  if (!product) throw httpError(404, 'Producto no encontrado.');

  return renderProductForm(res, { product, formData: toFormData(product) });
});

const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Producto no encontrado.');

  const product = await Product.findById(id);
  if (!product) throw httpError(404, 'Producto no encontrado.');

  const data = parseProduct(req.body);
  const errors = validateProduct({ ...data, stock: product.stock }, { requireStock: false });
  const raw = req.body;

  const formData = {
    name: raw.name || '',
    sku: raw.sku || '',
    description: raw.description || '',
    price: raw.price ?? '',
    stock: product.stock,
    minStock: raw.minStock ?? '',
    category: String(raw.category || ''),
    supplier: String(raw.supplier || ''),
    active: raw.active === 'on'
  };

  if (!errors.length) {
    const [categoryExists, supplierExists, duplicateSku] = await Promise.all([
      Category.exists({ _id: data.category }),
      data.supplier ? Supplier.exists({ _id: data.supplier }) : Promise.resolve(true),
      Product.findOne({ sku: data.sku, _id: { $ne: product._id } }).lean()
    ]);

    if (!categoryExists) errors.push('La categoria seleccionada no existe.');
    if (!supplierExists) errors.push('El proveedor seleccionado no existe.');
    if (duplicateSku) errors.push(`Ya existe otro producto con el SKU ${data.sku}.`);
  }

  if (errors.length) {
    return renderProductForm(res, { product, formData, formErrors: errors, status: 422 });
  }

  product.name = data.name;
  product.sku = data.sku;
  product.description = data.description;
  product.price = data.price;
  product.minStock = data.minStock;
  product.category = data.category;
  product.supplier = data.supplier || null;
  product.active = data.active;

  await product.save();

  req.flash('success', `Producto "${product.name}" actualizado correctamente.`);
  return res.redirect('/productos');
});

const destroy = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Producto no encontrado.');

  const product = await Product.findByIdAndDelete(id);
  if (!product) throw httpError(404, 'Producto no encontrado.');

  await StockMovement.deleteMany({ product: product._id });

  req.flash('success', `Producto "${product.name}" eliminado junto con su historial de movimientos.`);
  return res.redirect('/productos');
});

module.exports = { index, newForm, create, editForm, update, destroy };
