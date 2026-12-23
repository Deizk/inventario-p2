const mongoose = require('mongoose');
const StockMovement = require('../models/StockMovement');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getPagination, buildExtraQuery } = require('../utils/pagination');
const {
  LIMITS,
  MAX_STOCK,
  MAX_QUANTITY,
  isFiniteNumber,
  numberFromInput,
  messagesFrom,
  fieldErrorsFrom
} = require('../utils/validation');

const VALID_TYPES = ['entrada', 'salida', 'ajuste'];

const index = asyncHandler(async (req, res) => {
  const productoRaw = String(req.query.producto || '').trim();
  const producto =
    productoRaw && mongoose.isValidObjectId(productoRaw) ? productoRaw : '';
  const tipoRaw = String(req.query.tipo || '').trim();
  const tipo = VALID_TYPES.includes(tipoRaw) ? tipoRaw : '';
  const filter = {};

  if (producto) filter.product = producto;
  if (tipo) filter.type = tipo;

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
  const requested = String(req.query.producto || '').trim();
  const productId =
    requested && mongoose.isValidObjectId(requested) && (await Product.exists({ _id: requested, active: true }))
      ? requested
      : '';
  const products = await Product.find({ active: true }).sort({ name: 1 }).select('name sku stock').lean();

  return res.render('pages/movements/form', {
    title: 'Registrar movimiento',
    products,
    formData: {
      product: productId,
      type: 'entrada',
      quantity: '',
      reason: ''
    },
    formErrors: [],
    fieldErrors: {}
  });
});

const create = asyncHandler(async (req, res) => {
  const productId = String(req.body.product || '').trim();
  const type = String(req.body.type || '').trim();
  const reason = String(req.body.reason || '').trim();
  const quantity = numberFromInput(req.body.quantity);
  const errors = [];

  if (!productId || !mongoose.isValidObjectId(productId)) {
    errors.push({ field: 'product', message: 'Selecciona un producto valido.' });
  }
  if (!VALID_TYPES.includes(type)) {
    errors.push({ field: 'type', message: 'Selecciona un tipo de movimiento valido.' });
  }

  if (quantity === undefined || !isFiniteNumber(quantity)) {
    errors.push({
      field: 'quantity',
      message: 'La cantidad es obligatoria y debe ser numerica.'
    });
  } else if (!Number.isInteger(quantity)) {
    errors.push({ field: 'quantity', message: 'La cantidad debe ser un numero entero.' });
  } else if (quantity > MAX_QUANTITY) {
    errors.push({
      field: 'quantity',
      message: 'La cantidad no puede superar 1.000.000 de unidades.'
    });
  } else if (type === 'ajuste' && quantity < 0) {
    errors.push({ field: 'quantity', message: 'El nuevo stock no puede ser negativo.' });
  } else if (type !== 'ajuste' && quantity < 1) {
    errors.push({ field: 'quantity', message: 'La cantidad debe ser mayor o igual a 1.' });
  }

  if (reason.length > LIMITS.movementReason) {
    errors.push({ field: 'reason', message: 'El motivo no puede superar 200 caracteres.' });
  }

  const renderWithErrors = async () => {
    const products = await Product.find({ active: true })
      .sort({ name: 1 })
      .select('name sku stock')
      .lean();
    return res.status(422).render('pages/movements/form', {
      title: 'Registrar movimiento',
      products,
      formData: { product: productId, type, quantity: req.body.quantity ?? '', reason },
      formErrors: messagesFrom(errors),
      fieldErrors: fieldErrorsFrom(errors)
    });
  };

  if (errors.length) return renderWithErrors();

  const currentProduct = await Product.findById(productId).select('name active stock').lean();
  if (!currentProduct) {
    errors.push({ field: 'product', message: 'El producto seleccionado no existe.' });
    return renderWithErrors();
  }
  if (!currentProduct.active) {
    errors.push({
      field: 'product',
      message: 'El producto seleccionado esta inactivo y no admite movimientos.'
    });
    return renderWithErrors();
  }

  if (type === 'entrada' && currentProduct.stock + quantity > MAX_STOCK) {
    errors.push({
      field: 'quantity',
      message: 'La entrada supera el stock maximo permitido de 1.000.000 de unidades.'
    });
    return renderWithErrors();
  }

  let previousStock;
  let updatedProduct;

  if (type === 'entrada') {
    updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, active: true, stock: { $lte: MAX_STOCK - quantity } },
      { $inc: { stock: quantity } },
      { new: true }
    );
    if (!updatedProduct) {
      const stillAvailable = await Product.exists({ _id: productId, active: true });
      errors.push({
        field: 'quantity',
        message: stillAvailable
          ? 'No se pudo registrar la entrada porque el stock superaria el maximo permitido.'
          : 'El producto seleccionado ya no existe o esta inactivo.'
      });
      return renderWithErrors();
    }
    previousStock = updatedProduct.stock - quantity;
  } else if (type === 'salida') {
    updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, active: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    );
    if (!updatedProduct) {
      const stillAvailable = await Product.exists({ _id: productId, active: true });
      errors.push({
        field: 'quantity',
        message: stillAvailable
          ? 'Stock insuficiente: la cantidad solicitada supera el stock disponible.'
          : 'El producto seleccionado ya no existe o esta inactivo.'
      });
      return renderWithErrors();
    }
    previousStock = updatedProduct.stock + quantity;
  } else {
    updatedProduct = await Product.findOneAndUpdate(
      { _id: productId, active: true },
      { stock: quantity },
      { new: true }
    );
    if (!updatedProduct) {
      errors.push({
        field: 'product',
        message: 'El producto seleccionado ya no existe o esta inactivo.'
      });
      return renderWithErrors();
    }
    previousStock = currentProduct.stock;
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
