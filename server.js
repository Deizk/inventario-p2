require('dotenv').config();

const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Servidor disponible en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el sistema:', error.message);
    console.error('Verifica que MongoDB este corriendo o ajusta MONGODB_URI en el archivo .env');
    process.exit(1);
  }
})();
