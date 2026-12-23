require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Category = require('../src/models/Category');
const Supplier = require('../src/models/Supplier');
const Product = require('../src/models/Product');
const StockMovement = require('../src/models/StockMovement');

const categories = [
  { name: 'Electronica', description: 'Equipos, perifericos y accesorios tecnologicos.' },
  { name: 'Papeleria', description: 'Articulos de oficina, escritura y papel.' },
  { name: 'Aseo', description: 'Productos de limpieza e higiene.' },
  { name: 'Alimentos', description: 'Bebidas y productos de consumo.' }
];

const suppliers = [
  {
    name: 'Distribuidora Andina S.A.S.',
    contactName: 'Maria Gomez',
    phone: '+57 300 123 4567',
    email: 'ventas@andina.com',
    address: 'Bogota, Colombia'
  },
  {
    name: 'Suministros Global',
    contactName: 'Carlos Perez',
    phone: '+57 310 987 6543',
    email: 'contacto@suministrosglobal.com',
    address: 'Medellin, Colombia'
  },
  {
    name: 'Comercial La Estrella',
    contactName: 'Ana Torres',
    phone: '+57 320 456 7890',
    email: 'pedidos@laestrella.com',
    address: 'Cali, Colombia'
  }
];

const products = [
  {
    name: 'Teclado mecanico RGB',
    sku: 'TEC-001',
    description: 'Teclado mecanico con iluminacion RGB y switches azules.',
    price: 185000,
    stock: 24,
    minStock: 5,
    categoryName: 'Electronica',
    supplierName: 'Distribuidora Andina S.A.S.'
  },
  {
    name: 'Mouse inalambrico',
    sku: 'MOU-001',
    description: 'Mouse inalambrico ergonomico de 2.4 GHz.',
    price: 85000,
    stock: 40,
    minStock: 10,
    categoryName: 'Electronica',
    supplierName: 'Distribuidora Andina S.A.S.'
  },
  {
    name: 'Monitor 24 pulgadas',
    sku: 'MON-001',
    description: 'Monitor LED Full HD de 24 pulgadas con HDMI.',
    price: 720000,
    stock: 8,
    minStock: 3,
    categoryName: 'Electronica',
    supplierName: 'Suministros Global'
  },
  {
    name: 'Resma papel carta',
    sku: 'PAP-001',
    description: 'Resma de papel bond carta de 500 hojas.',
    price: 18500,
    stock: 60,
    minStock: 15,
    categoryName: 'Papeleria',
    supplierName: 'Comercial La Estrella'
  },
  {
    name: 'Boligrafo azul x12',
    sku: 'BOL-001',
    description: 'Caja de 12 boligrafos de tinta azul.',
    price: 12000,
    stock: 5,
    minStock: 20,
    categoryName: 'Papeleria',
    supplierName: 'Comercial La Estrella'
  },
  {
    name: 'Jabon liquido 1L',
    sku: 'ASE-001',
    description: 'Jabon liquido para manos con aroma a lavanda.',
    price: 14500,
    stock: 18,
    minStock: 6,
    categoryName: 'Aseo',
    supplierName: 'Suministros Global'
  },
  {
    name: 'Papel higienico x12',
    sku: 'ASE-002',
    description: 'Paquete de 12 rollos doble hoja.',
    price: 32000,
    stock: 4,
    minStock: 10,
    categoryName: 'Aseo',
    supplierName: 'Suministros Global'
  },
  {
    name: 'Cafe molido 500g',
    sku: 'ALI-001',
    description: 'Cafe molido tostado de origen colombiano.',
    price: 21000,
    stock: 30,
    minStock: 8,
    categoryName: 'Alimentos',
    supplierName: 'Comercial La Estrella'
  },
  {
    name: 'Agua botella 600ml x24',
    sku: 'ALI-002',
    description: 'Paquete de 24 botellas de agua sin gas.',
    price: 28000,
    stock: 12,
    minStock: 5,
    categoryName: 'Alimentos',
    supplierName: 'Distribuidora Andina S.A.S.'
  },
  {
    name: 'Cuaderno 100 hojas',
    sku: 'PAP-002',
    description: 'Cuaderno universitario cosido de 100 hojas.',
    price: 7500,
    stock: 75,
    minStock: 20,
    categoryName: 'Papeleria',
    supplierName: 'Comercial La Estrella'
  }
];

async function seed() {
  await connectDB();

  console.log('Eliminando datos anteriores...');
  await Promise.all([
    StockMovement.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    Supplier.deleteMany({})
  ]);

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

  const movements = [];
  createdProducts.forEach((product, index) => {
    const sold = index < 3 ? 2 : 0;
    const initialStock = product.stock + sold;

    movements.push({
      product: product._id,
      type: 'entrada',
      quantity: initialStock,
      reason: 'Carga inicial de inventario',
      previousStock: 0,
      newStock: initialStock,
      createdAt: new Date(Date.now() - (index + 5) * 86400000)
    });

    if (sold > 0) {
      movements.push({
        product: product._id,
        type: 'salida',
        quantity: sold,
        reason: 'Venta de mostrador',
        previousStock: initialStock,
        newStock: product.stock,
        createdAt: new Date(Date.now() - (index + 1) * 86400000)
      });
    }
  });

  await StockMovement.insertMany(movements);

  console.log('Datos de ejemplo cargados correctamente:');
  console.log(`- ${createdCategories.length} categorias`);
  console.log(`- ${createdSuppliers.length} proveedores`);
  console.log(`- ${createdProducts.length} productos`);
  console.log(`- ${movements.length} movimientos de stock`);
}

seed()
  .catch((error) => {
    console.error('Error al cargar los datos de ejemplo:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
