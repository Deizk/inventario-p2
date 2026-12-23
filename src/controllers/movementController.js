const mongoose = require('mongoose');
const StockMovement = require('../models/StockMovement');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getPagination, buildExtraQuery } = require('../utils/pagination');

const VALID_TYPES = ['entrada', 'salida', 'ajuste'];

const index = asyncHandler(async (req, res) => {
  const producto = String(req.query.producto || '').trim();
  const tipo = String(req.query.tipo || '').trim();
  const filter = {};

  if (producto && mongoose.isValidObjectId(producto)) filter.product = producto;
  if (VALID_TYPES.includes(tipo)) filter.type = tipo;

  const total = await StockMovement.countDocuments(filter);
  const pagination = getPagination(req.query, total, 10);

  const [movements, products] = await Promise.all([
    StockMovement.find(filter)
      .populate('product', 'name sku')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.perPage)
      .lean(),
    Product.find().sort({ name: 1 }).select('name sku').lean()
  ]);

  return res.render('pages/movements/index', {
    title: 'Movimientos de stock',
    movements,
    products,
    filters: { producto, tipo },
    pagination,
    baseUrl: '/movimientos',
    extraQuery: buildExtraQuery({ producto, tipo })
  });
});

const newForm = asyncHandler(async (req, res) => {
  const products = await Product.find({ active: true }).sort({ name: 1 }).select('name sku stock').lean();

  return res.render('pages/movements/form', {
    title: 'Registrar movimiento',
    products,
    formData: {
      product: String(req.query.producto || ''),
      type: 'entrada',
      quantity: '',
      reason: ''
    },
    formErrors: []
  });
});

const create = asyncHandler(async (req, res) => {
  const productId = String(req.body.product || '').trim();
  const type = String(req.body.type || '').trim();
  const reason = String(req.body.reason || '').trim();
  const quantity = Number(req.body.quantity);
  const errors = [];

  if (!mongoose.isValidObjectId(productId)) errors.push('Selecciona un producto valido.');
  if (!VALID_TYPES.includes(type)) errors.push('Selecciona un tipo de movimiento valido.');

  if (req.body.quantity === '' || req.body.quantity == null || Number.isNaN(quantity)) {
    errors.push('La cantidad es obligatoria y debe ser numerica.');
  } else if (!Number.isInteger(quantity)) {
    errors.push('La cantidad debe ser un numero entero.');
  } else if (type === 'ajuste' && quantity < 0) {
    errors.push('El nuevo stock no puede ser negativo.');
  } else if (type !== 'ajuste' && quantity < 1) {
    errors.push('La cantidad debe ser mayor o igual a 1.');
  }

  if (reason.length > 200) errors.push('El motivo no puede superar 200 caracteres.');

  const renderWithErrors = async () => {
    const products = await Product.find({ active: true }).sort({ name: 1 }).select('name sku stock').lean();
    return res.status(422).render('pages/movements/form', {
      title: 'Registrar movimiento',
      products,
      formData: { product: productId, type, quantity: req.body.quantity ?? '', reason },
      formErrors: errors
    });
  };

  if (errors.length) return renderWithErrors();

  let previousStock;
  let updatedProduct;

  if (type === 'entrada') {
    updatedProduct = await Product.findOneAndUpdate(
      { _id: productId },
      { $inc: { stock: quantity } },
      { new: true }
    );
    if (updatedProduct) previousStock = updatedProduct.stock - quantity;
  } else if (type === 'salida') {
    updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    );
    if (!updatedProduct) {
      const exists = await Product.exists({ _id: productId });
      errors.push(
        exists
          ? 'Stock insuficiente: la cantidad solicitada supera el stock disponible.'
          : 'El producto seleccionado no existe.'
      );
      return renderWithErrors();
    }
    previousStock = updatedProduct.stock + quantity;
  } else {
    const current = await Product.findById(productId);
    if (!current) {
      errors.push('El producto seleccionado no existe.');
      return renderWithErrors();
    }
    previousStock = current.stock;
    updatedProduct = await Product.findOneAndUpdate(
      { _id: productId },
      { stock: quantity },
      { new: true }
    );
  }

  if (!updatedProduct) {
    errors.push('El producto seleccionado no existe.');
    return renderWithErrors();
  }

  try {
    await StockMovement.create({
      product: productId,
      type,
      quantity,
      reason,
      previousStock,
      newStock: updatedProduct.stock
    });
  } catch (error) {
    if (type === 'entrada') {
      await Product.updateOne({ _id: productId }, { $inc: { stock: -quantity } });
    } else if (type === 'salida') {
      await Product.updateOne({ _id: productId }, { $inc: { stock: quantity } });
    } else {
      await Product.updateOne({ _id: productId }, { stock: previousStock });
    }
    throw error;
  }

  const labels = {
    entrada: `Entrada de ${quantity} unidad(es)`,
    salida: `Salida de ${quantity} unidad(es)`,
    ajuste: `Ajuste de stock a ${quantity} unidad(es)`
  };

  req.flash('success', `${labels[type]} registrada para "${updatedProduct.name}".`);
  return res.redirect('/movimientos');
});

module.exports = { index, newForm, create };
