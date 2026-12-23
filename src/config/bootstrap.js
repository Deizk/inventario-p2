const bcrypt = require('bcryptjs');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const User = require('../models/User');
const { categories, suppliers, products, movements, users } = require('../data/initialData');

const BCRYPT_ROUNDS = 12;

/**
 * Carga los datos iniciales del sistema solo cuando las cuatro colecciones
 * de inventario estan vacias. Si existe cualquier informacion, no modifica nada.
 */
async function ensureInitialData() {
  const models = [Category, Supplier, Product, StockMovement];

  const existingCounts = await Promise.all(models.map((model) => model.countDocuments()));
  if (existingCounts.some((count) => count > 0)) {
    return { initialized: false };
  }

  // Asegura que las colecciones y los indices existan antes de insertar.
  await Promise.all(models.map((model) => model.init()));

  const createdCategories = await Category.insertMany(categories);
  const createdSuppliers = await Supplier.insertMany(suppliers);

  const categoryMap = new Map(createdCategories.map((category) => [category.name, category._id]));
  const supplierMap = new Map(createdSuppliers.map((supplier) => [supplier.name, supplier._id]));

  const productDocs = products.map((product) => ({
    name: product.name,
    sku: product.sku,
    description: product.description,
    price: product.price,
    stock: product.stock,
    minStock: product.minStock,
    category: categoryMap.get(product.categoryName),
    supplier: supplierMap.get(product.supplierName),
    active: true
  }));

  const createdProducts = await Product.insertMany(productDocs);
  const productMap = new Map(createdProducts.map((product) => [product.sku, product._id]));

  const now = Date.now();
  const movementDocs = movements.map((movement) => ({
    product: productMap.get(movement.productSku),
    type: movement.type,
    quantity: movement.quantity,
    reason: movement.reason,
    previousStock: movement.previousStock,
    newStock: movement.newStock,
    createdAt: new Date(now - movement.daysAgo * 86400000)
  }));

  await StockMovement.insertMany(movementDocs);

  return {
    initialized: true,
    counts: {
      categories: createdCategories.length,
      suppliers: createdSuppliers.length,
      products: createdProducts.length,
      movements: movementDocs.length
    }
  };
}

/**
 * Crea los usuarios iniciales que no existan. No modifica usuarios ya
 * registrados ni depende del estado de las colecciones de inventario.
 */
async function ensureInitialUsers() {
  await User.init();

  const created = [];
  for (const user of users) {
    const existing = await User.findOne({ username: user.username }).lean();
    if (existing) continue;

    const passwordHash = await bcrypt.hash(user.password, BCRYPT_ROUNDS);
    await User.create({
      username: user.username,
      name: user.name,
      passwordHash,
      role: user.role,
      active: true
    });
    created.push(user.username);
  }

  return { created };
}

module.exports = { ensureInitialData, ensureInitialUsers };
