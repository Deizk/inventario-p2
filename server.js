require('dotenv').config();

const app = require('./src/app');
const connectDB = require('./src/config/db');
const { ensureInitialData, ensureInitialUsers } = require('./src/config/bootstrap');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await connectDB();

    const dataResult = await ensureInitialData();
    if (dataResult.initialized) {
      const { categories, suppliers, products, movements } = dataResult.counts;
      console.log(
        `Datos iniciales cargados: ${categories} categorias, ${suppliers} proveedores, ${products} productos y ${movements} movimientos.`
      );
    } else {
      console.log('La base de datos ya contiene informacion; no se cargaron datos iniciales.');
    }

    const usersResult = await ensureInitialUsers();
    if (usersResult.created.length) {
      console.log(`Usuarios iniciales creados: ${usersResult.created.join(', ')}.`);
    } else {
      console.log('Los usuarios del sistema ya existen; no se crearon cuentas nuevas.');
    }

    app.listen(PORT, () => {
      console.log(`Servidor disponible en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el sistema:', error.message);
    console.error('Verifica que MongoDB este corriendo o ajusta MONGODB_URI en el archivo .env');
    process.exit(1);
  }
})();
