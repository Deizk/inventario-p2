const test = require('node:test');
const assert = require('node:assert/strict');
const { categories, suppliers, products, movements, users } = require('../src/data/initialData');

test('datos iniciales: cantidades esperadas', () => {
  assert.equal(categories.length, 4);
  assert.equal(suppliers.length, 3);
  assert.equal(products.length, 10);
  assert.equal(movements.length, 13);
  assert.equal(users.length, 2);
});

test('datos iniciales: usuarios admin y cajero con roles validos', () => {
  assert.deepEqual(users.map((user) => user.role).sort(), ['admin', 'cajero']);
  for (const user of users) {
    assert.ok(user.username);
    assert.ok(user.name);
    assert.ok(user.password);
  }
});

test('datos iniciales: nombres y SKU unicos', () => {
  assert.equal(new Set(categories.map((item) => item.name)).size, categories.length);
  assert.equal(new Set(suppliers.map((item) => item.name)).size, suppliers.length);
  assert.equal(new Set(products.map((item) => item.sku)).size, products.length);
});

test('datos iniciales: relaciones validas', () => {
  const categoryNames = new Set(categories.map((item) => item.name));
  const supplierNames = new Set(suppliers.map((item) => item.name));
  const productSkus = new Set(products.map((item) => item.sku));

  for (const product of products) {
    assert.ok(categoryNames.has(product.categoryName), `Categoria inexistente: ${product.categoryName}`);
    assert.ok(supplierNames.has(product.supplierName), `Proveedor inexistente: ${product.supplierName}`);
  }

  for (const movement of movements) {
    assert.ok(productSkus.has(movement.productSku), `Producto inexistente: ${movement.productSku}`);
  }
});

test('datos iniciales: el historial es coherente con el stock final', () => {
  for (const product of products) {
    const history = movements
      .filter((movement) => movement.productSku === product.sku)
      .sort((a, b) => b.daysAgo - a.daysAgo);

    let runningStock = 0;
    for (const movement of history) {
      assert.equal(movement.previousStock, runningStock, `Stock anterior inconsistente en ${product.sku}`);
      const expected =
        movement.type === 'entrada'
          ? runningStock + movement.quantity
          : movement.type === 'salida'
            ? runningStock - movement.quantity
            : movement.quantity;
      assert.equal(movement.newStock, expected, `Stock nuevo inconsistente en ${product.sku}`);
      runningStock = movement.newStock;
    }

    assert.equal(runningStock, product.stock, `El stock final no coincide en ${product.sku}`);
  }
});
