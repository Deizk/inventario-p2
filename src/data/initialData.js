// Datos iniciales propios del sistema de inventario.
// Se cargan automaticamente al iniciar el servidor solo si la base de datos
// se encuentra completamente vacia.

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

// Movimientos iniciales coherentes con el stock actual de cada producto.
// daysAgo se usa para distribuir las fechas del historial.
const movements = [
  { productSku: 'TEC-001', type: 'entrada', quantity: 26, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 26, daysAgo: 5 },
  { productSku: 'TEC-001', type: 'salida', quantity: 2, reason: 'Venta de mostrador', previousStock: 26, newStock: 24, daysAgo: 1 },
  { productSku: 'MOU-001', type: 'entrada', quantity: 42, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 42, daysAgo: 6 },
  { productSku: 'MOU-001', type: 'salida', quantity: 2, reason: 'Venta de mostrador', previousStock: 42, newStock: 40, daysAgo: 2 },
  { productSku: 'MON-001', type: 'entrada', quantity: 10, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 10, daysAgo: 7 },
  { productSku: 'MON-001', type: 'salida', quantity: 2, reason: 'Venta de mostrador', previousStock: 10, newStock: 8, daysAgo: 3 },
  { productSku: 'PAP-001', type: 'entrada', quantity: 60, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 60, daysAgo: 8 },
  { productSku: 'BOL-001', type: 'entrada', quantity: 5, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 5, daysAgo: 9 },
  { productSku: 'ASE-001', type: 'entrada', quantity: 18, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 18, daysAgo: 10 },
  { productSku: 'ASE-002', type: 'entrada', quantity: 4, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 4, daysAgo: 11 },
  { productSku: 'ALI-001', type: 'entrada', quantity: 30, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 30, daysAgo: 12 },
  { productSku: 'ALI-002', type: 'entrada', quantity: 12, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 12, daysAgo: 13 },
  { productSku: 'PAP-002', type: 'entrada', quantity: 75, reason: 'Carga inicial de inventario', previousStock: 0, newStock: 75, daysAgo: 14 }
];

// Usuarios iniciales del sistema. Las contrasenas se leen de .env y se
// almacenan en la base de datos unicamente como hash bcrypt.
const users = [
  {
    username: (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase(),
    name: (process.env.ADMIN_NAME || 'Administrador').trim(),
    role: 'admin',
    password: process.env.ADMIN_PASSWORD || 'Admin123*'
  },
  {
    username: (process.env.CASHIER_USERNAME || 'cajero').trim().toLowerCase(),
    name: (process.env.CASHIER_NAME || 'Cajero').trim(),
    role: 'cajero',
    password: process.env.CASHIER_PASSWORD || 'Cajero123*'
  }
];

module.exports = { categories, suppliers, products, movements, users };
