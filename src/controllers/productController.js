const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const StockMovement = require('../models/StockMovement');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { escapeRegex, getPagination, buildExtraQuery } = require('../utils/pagination');
const {
  LIMITS,
  MAX_PRICE,
  MAX_STOCK,
  isValidSku,
  normalizeSearchQuery,
  isFiniteNumber,
  isIntegerInRange,
  numberFromInput,
  messagesFrom,
  fieldErrorsFrom,
  expectedFormErrors
} = require('../utils/validation');

function parseProduct(body) {
  const data = {
    name: String(body.name || '').trim(),
    sku: String(body.sku || '').trim().toUpperCase(),
    description: String(body.description || '').trim(),
    price: numberFromInput(body.price),
    minStock: body.minStock === '' || body.minStock == null ? 5 : numberFromInput(body.minStock),
    category: String(body.category || '').trim(),
    supplier: String(body.supplier || '').trim(),
    active: body.active === 'on' || body.active === 'true'
  };

  if (body.stock !== undefined && body.stock !== '') {
    data.stock = numberFromInput(body.stock);
  }

  return data;
}

function validateProduct(data, { requireStock }) {
  const errors = [];

  if (!data.name) {
    errors.push({ field: 'name', message: 'El nombre del producto es obligatorio.' });
  } else if (data.name.length > LIMITS.productName) {
    errors.push({ field: 'name', message: 'El nombre no puede superar 120 caracteres.' });
  }

  if (!data.sku) {
    errors.push({ field: 'sku', message: 'El Codigo es obligatorio.' });
  } else if (data.sku.length > LIMITS.productSku) {
    errors.push({ field: 'sku', message: 'El Codigo no puede superar 40 caracteres.' });
  } else if (!isValidSku(data.sku)) {
    errors.push({
      field: 'sku',
      message: 'El Codigo solo puede contener letras, numeros, puntos, guiones y guiones bajos.'
    });
  }

  if (data.description.length > LIMITS.productDescription) {
    errors.push({ field: 'description', message: 'La descripcion no puede superar 400 caracteres.' });
  }

  if (data.price === undefined || !isFiniteNumber(data.price)) {
    errors.push({
      field: 'price',
      message: 'El precio es obligatorio y debe ser un numero valido.'
    });
  } else if (data.price < 0) {
    errors.push({ field: 'price', message: 'El precio no puede ser negativo.' });
  } else if (data.price > MAX_PRICE) {
    errors.push({ field: 'price', message: 'El precio supera el maximo permitido.' });
  }

  if (requireStock) {
    if (data.stock === undefined || !isFiniteNumber(data.stock)) {
      errors.push({
        field: 'stock',
        message: 'El stock inicial es obligatorio y debe ser un numero entero.'
      });
    } else if (!isIntegerInRange(data.stock, 0, MAX_STOCK)) {
      errors.push({
        field: 'stock',
        message: 'El stock inicial debe ser un entero entre 0 y 1.000.000.'
      });
    }
  }

  if (!isFiniteNumber(data.minStock) || !Number.isInteger(data.minStock) || data.minStock < 0) {
    errors.push({
      field: 'minStock',
      message: 'El stock minimo debe ser un entero mayor o igual a 0.'
    });
  } else if (data.minStock > MAX_STOCK) {
    errors.push({
      field: 'minStock',
      message: 'El stock minimo no puede superar 1.000.000.'
    });
  }

  if (!data.category || !mongoose.isValidObjectId(data.category)) {
    errors.push({ field: 'category', message: 'Selecciona una categoria valida.' });
  }

  if (data.supplier && !mongoose.isValidObjectId(data.supplier)) {
    errors.push({ field: 'supplier', message: 'El proveedor seleccionado no es valido.' });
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

function formDataFromBody(body, { productStock } = {}) {
  return {
    name: body.name || '',
    sku: body.sku || '',
    description: body.description || '',
    price: body.price ?? '',
    stock: productStock ?? (body.stock ?? ''),
    minStock: body.minStock ?? '',
    category: String(body.category || ''),
    supplier: String(body.supplier || ''),
    active: body.active === 'on'
  };
}

async function renderProductForm(
  res,
  { product = null, formData, formErrors = [], fieldErrors = {}, status = 200 }
) {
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
    fieldErrors,
    categories,
    suppliers
  });
}

const index = asyncHandler(async (req, res) => {
  const q = normalizeSearchQuery(req.query.q);
  const categoriaRaw = String(req.query.categoria || '').trim();
  const categoria = categoriaRaw && mongoose.isValidObjectId(categoriaRaw) ? categoriaRaw : '';
  const filter = {};

  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { sku: regex }];
  }
  if (categoria) {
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
    formData: {
      name: '',
      sku: '',
      description: '',
      price: '',
      stock: 0,
      minStock: 5,
      category: '',
      supplier: '',
      active: true
    }
  });
});

const create = asyncHandler(async (req, res) => {
  const data = parseProduct(req.body);
  const errors = validateProduct(data, { requireStock: true });
  const formData = formDataFromBody(req.body);

  if (!errors.length) {
    const [categoryExists, supplierExists, skuExists] = await Promise.all([
      Category.exists({ _id: data.category }),
      data.supplier ? Supplier.exists({ _id: data.supplier }) : Promise.resolve(true),
      Product.exists({ sku: data.sku })
    ]);

    if (!categoryExists) {
      errors.push({ field: 'category', message: 'La categoria seleccionada no existe.' });
    }
    if (!supplierExists) {
      errors.push({ field: 'supplier', message: 'El proveedor seleccionado no existe.' });
    }
    if (skuExists) {
      errors.push({
        field: 'sku',
        message: `Ya existe un producto con el Codigo ${data.sku}.`
      });
    }
  }

  if (errors.length) {
    return renderProductForm(res, {
      formData,
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  try {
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
  } catch (error) {
    const expected = expectedFormErrors(error);
    if (!expected) throw error;
    return renderProductForm(res, {
      formData,
      formErrors: messagesFrom(expected),
      fieldErrors: fieldErrorsFrom(expected),
      status: 422
    });
  }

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
  const formData = formDataFromBody(req.body, { productStock: product.stock });

  if (!errors.length) {
    const [categoryExists, supplierExists, duplicateSku] = await Promise.all([
      Category.exists({ _id: data.category }),
      data.supplier ? Supplier.exists({ _id: data.supplier }) : Promise.resolve(true),
      Product.findOne({ sku: data.sku, _id: { $ne: product._id } }).lean()
    ]);

    if (!categoryExists) {
      errors.push({ field: 'category', message: 'La categoria seleccionada no existe.' });
    }
    if (!supplierExists) {
      errors.push({ field: 'supplier', message: 'El proveedor seleccionado no existe.' });
    }
    if (duplicateSku) {
      errors.push({
        field: 'sku',
        message: `Ya existe otro producto con el Codigo ${data.sku}.`
      });
    }
  }

  if (errors.length) {
    return renderProductForm(res, {
      product,
      formData,
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors),
      status: 422
    });
  }

  product.name = data.name;
  product.sku = data.sku;
  product.description = data.description;
  product.price = data.price;
  product.minStock = data.minStock;
  product.category = data.category;
  product.supplier = data.supplier || null;
  product.active = data.active;

  try {
    await product.save();
  } catch (error) {
    const expected = expectedFormErrors(error);
    if (!expected) throw error;
    return renderProductForm(res, {
      product,
      formData,
      formErrors: messagesFrom(expected),
      fieldErrors: fieldErrorsFrom(expected),
      status: 422
    });
  }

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
