require('dotenv').config();

const fs = require('fs');
const path = require('path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ShadingType,
  PageBreak,
  Header,
  Footer,
  PageNumber
} = require('docx');

const pkg = require('../package.json');
const { categories, suppliers, products, movements, users } = require('../src/data/initialData');

const OUTPUT = path.join(__dirname, '..', 'docInven.docx');

const COLORS = {
  primary: '3730A3',
  heading: '312E81',
  slate: '1E293B',
  muted: '475569',
  border: 'CBD5E1',
  headerFill: 'E0E7FF',
  soft: 'F8FAFC',
  codeBg: '0F172A',
  codeText: 'E2E8F0',
  noteBg: 'FEF3C7',
  noteText: '78350F'
};

const BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 1, color: COLORS.border },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: COLORS.border },
  left: { style: BorderStyle.SINGLE, size: 1, color: COLORS.border },
  right: { style: BorderStyle.SINGLE, size: 1, color: COLORS.border },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: COLORS.border },
  insideVertical: { style: BorderStyle.SINGLE, size: 1, color: COLORS.border }
};

function paragraph(text, options = {}) {
  const {
    bold = false,
    italics = false,
    size = 22,
    color = COLORS.slate,
    alignment,
    spacing = { after: 120 },
    font = 'Calibri'
  } = options;

  return new Paragraph({
    alignment,
    spacing,
    children: [new TextRun({ text, bold, italics, size, color, font })]
  });
}

function heading(text, level = 1) {
  const levels = {
    1: HeadingLevel.HEADING_1,
    2: HeadingLevel.HEADING_2,
    3: HeadingLevel.HEADING_3
  };
  const sizes = { 1: 32, 2: 26, 3: 23 };

  return new Paragraph({
    heading: levels[level],
    spacing: { before: level === 1 ? 320 : 220, after: 120 },
    children: [new TextRun({ text, bold: true, size: sizes[level], color: COLORS.heading })]
  });
}

function bullet(text, level = 0) {
  return new Paragraph({
    text,
    bullet: { level },
    spacing: { after: 60 }
  });
}

function codeBlock(lines) {
  return lines.map(
    (line) =>
      new Paragraph({
        spacing: { after: 0 },
        shading: { fill: COLORS.codeBg, type: ShadingType.CLEAR, color: 'auto' },
        children: [
          new TextRun({ text: line || ' ', font: 'Consolas', size: 18, color: COLORS.codeText })
        ]
      })
  );
}

function note(text) {
  return new Paragraph({
    spacing: { before: 100, after: 160 },
    shading: { fill: COLORS.noteBg, type: ShadingType.CLEAR, color: 'auto' },
    children: [new TextRun({ text, size: 20, color: COLORS.noteText, bold: true })]
  });
}

function cell(text, options = {}) {
  const {
    bold = false,
    fill,
    width,
    font = 'Calibri',
    size = 20,
    color = COLORS.slate,
    align
  } = options;

  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    shading: fill ? { fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 80, bottom: 80, left: 110, right: 110 },
    children: [
      new Paragraph({
        alignment: align,
        spacing: { after: 0 },
        children: [new TextRun({ text: String(text), bold, size, font, color })]
      })
    ]
  });
}

function table(headers, rows, widths = []) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((header, index) =>
      cell(header, {
        bold: true,
        fill: COLORS.headerFill,
        width: widths[index],
        color: COLORS.primary
      })
    )
  });

  const bodyRows = rows.map(
    (row, rowIndex) =>
      new TableRow({
        children: row.map((value, index) =>
          cell(value, {
            width: widths[index],
            fill: rowIndex % 2 === 1 ? COLORS.soft : undefined
          })
        )
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: BORDERS,
    rows: [headerRow, ...bodyRows]
  });
}

function spacer(after = 160) {
  return new Paragraph({ spacing: { after }, children: [] });
}

function buildDocument() {
  const date = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long' }).format(new Date());

  const children = [
    new Paragraph({
      spacing: { before: 1600, after: 80 },
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: 'Sistema de Inventario', bold: true, size: 64, color: COLORS.heading })]
    }),
    new Paragraph({
      spacing: { after: 360 },
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: 'Documentacion tecnica y manual de usuario',
          size: 28,
          color: COLORS.muted
        })
      ]
    }),
    table(
      ['Aspecto', 'Detalle'],
      [
        ['Documento', 'docInven.docx'],
        ['Version', pkg.version],
        ['Fecha de generacion', date],
        ['Tecnologias', 'Node.js · Express · MongoDB · Mongoose · EJS · Tailwind CSS'],
        ['Base de datos', 'MongoDB local (mongodb://127.0.0.1:27017/inventario)'],
        ['Modulos', 'Acceso (login) · Productos · Categorias · Proveedores · Mensajes a proveedores · Movimientos de stock'],
        ['Autor', 'Equipo de desarrollo']
      ],
      [28, 72]
    ),
    spacer(240),
    paragraph(
      'Este documento describe la arquitectura, el modelo de datos, las rutas, la interfaz por pestanas y el procedimiento de uso del sistema de inventariado. Se genera automaticamente desde el proyecto con el comando npm run docs.',
      { color: COLORS.muted }
    ),
    new Paragraph({ children: [new PageBreak()] }),

    heading('Contenido', 1),
    ...[
      '1. Objetivo y alcance',
      '2. Requisitos del sistema',
      '3. Tecnologias utilizadas',
      '4. Arquitectura y estructura del proyecto',
      '5. Instalacion y configuracion',
      '6. Modelo de datos',
      '7. Rutas y funcionalidades',
      '8. Interfaz y navegacion por pestanas',
      '9. Logica de movimientos de stock',
      '10. Validaciones y manejo de errores',
      '11. Manual de usuario',
      '12. Mantenimiento y mejoras futuras',
      '13. Solucion de problemas',
      '14. Glosario'
    ].map((item) => paragraph(item, { spacing: { after: 40 } })),
    new Paragraph({ children: [new PageBreak()] }),

    heading('1. Objetivo y alcance', 1),
    paragraph(
      'El sistema de inventario centraliza la administracion del catalogo de productos, las categorias, los proveedores y los movimientos que afectan el stock. Esta construido con Node.js y Express en el backend, MongoDB como base de datos y plantillas EJS con Tailwind CSS en el frontend.'
    ),
    heading('1.1 Objetivo general', 2),
    paragraph(
      'Ofrecer una aplicacion web sencilla y funcional para registrar, consultar y actualizar el inventario, manteniendo un historial confiable de cada cambio de stock y alertando cuando un producto esta por debajo de su nivel minimo.'
    ),
    heading(`1.2 Alcance de la version ${pkg.version}`, 2),
    bullet('CRUD completo de productos con busqueda por nombre o Codigo, filtro por categoria y paginacion.'),
    bullet('CRUD de categorias con proteccion de borrado cuando existen productos asociados.'),
    bullet('CRUD de proveedores con datos de contacto y conteo de productos asociados.'),
    bullet('Panel de mensajes a proveedores con plantillas rapidas, envio por WhatsApp e historial persistente en MongoDB.'),
    bullet('Registro de movimientos de stock de tipo entrada, salida y ajuste, con historial filtrable.'),
    bullet('Actualizacion atomica del stock y registro de stock anterior y nuevo en cada movimiento.'),
    bullet('Interfaz responsive compacta y consistente con layout unico, navegacion por pestanas, mensajes flash y dialogos de confirmacion.'),
    bullet('Sistema de diseno reutilizable con clases de componente Tailwind (botones, tarjetas, campos, badges, chips, tablas y filtros) y botones mas compactos en todas las vistas.'),
    bullet('Validacion en el navegador con mensajes por campo, resumen de errores, contadores de caracteres, estados de carga y proteccion contra doble envio.'),
    bullet('Reglas de validacion centralizadas en src/utils/validation.js y compartidas entre modelos y controladores, con limites de longitud, rangos numericos y formatos de Codigo, telefono y correo.'),
    bullet('Inicio de sesion obligatorio como vista principal del sistema, con sesiones firmadas y contrasenas cifradas con bcrypt.'),
    bullet('Control de acceso por rol: el administrador gestiona todo el inventario y el cajero ve una vista de mantenimiento.'),
    bullet('Datos iniciales y usuarios propios del sistema que se cargan automaticamente al iniciar, sin comandos manuales.'),
    bullet('Documentacion tecnica generada automaticamente.'),
    bullet('Pruebas automatizadas de normalizacion de errores, autenticacion, modelos (Supplier, Message, Product y StockMovement), validaciones, utilidades de WhatsApp y coherencia de los datos iniciales con node:test.'),
    heading('1.3 Fuera del alcance de esta version', 2),
    bullet('Gestion de usuarios y cambio de contrasena desde la interfaz (los usuarios iniciales se crean automaticamente).'),
    bullet('Dashboard con graficos y reportes exportables a PDF o Excel.'),
    bullet('Gestion de ordenes de compra, ventas y facturacion.'),
    bullet('Envio desatendido mediante la API oficial de WhatsApp Business o pasarelas SMS (el panel abre wa.me con el mensaje precargado).'),
    bullet('Auditoria detallada de usuarios y concurrencia multiusuario avanzada.'),
    new Paragraph({ children: [new PageBreak()] }),

    heading('2. Requisitos del sistema', 1),
    table(
      ['Componente', 'Requisito', 'Observacion'],
      [
        ['Node.js', 'Version 18 o superior', 'Probado con Node.js v26.14.0'],
        ['npm', 'Version 9 o superior', 'Incluido con Node.js'],
        ['MongoDB', 'MongoDB Community 6 o superior', 'Corriendo en 127.0.0.1:27017'],
        ['Puerto', '3000 libre', 'Configurable con la variable PORT'],
        ['Navegador', 'Chrome, Edge o Firefox reciente', 'Compatible con dialog y Grid'],
        ['Internet', 'Opcional pero recomendado', 'Tailwind y la fuente Inter se cargan por CDN; WhatsApp se abre mediante wa.me']
      ],
      [22, 33, 45]
    ),
    note(
      'Si no hay conexion a internet, los estilos de Tailwind no se cargaran porque el proyecto usa el CDN. Para uso sin conexion se puede compilar Tailwind localmente y servir el CSS desde public/css.'
    ),

    heading('3. Tecnologias utilizadas', 1),
    table(
      ['Capa', 'Tecnologia', 'Uso en el proyecto'],
      [
        ['Backend', 'Node.js + Express 5', 'Servidor HTTP, rutas y middlewares'],
        ['Base de datos', 'MongoDB + Mongoose 8', 'Persistencia, esquemas, validaciones e indices'],
        ['Vistas', 'EJS 3 + express-ejs-layouts', 'Renderizado del lado del servidor con layout compartido'],
        ['Estilos', 'Tailwind CSS (CDN)', 'Diseno responsive y componentes visuales'],
        ['Sesion y mensajes', 'express-session + connect-flash', 'Sesiones de usuario y mensajes de exito y error entre peticiones'],
        ['Autenticacion', 'bcryptjs', 'Hash seguro de las contrasenas almacenadas en la coleccion users'],
        ['Mensajeria', 'wa.me + Fetch API', 'Panel de mensajes con historial en MongoDB y apertura de WhatsApp con el texto precargado'],
        ['Formularios', 'method-override', 'Soporte de PUT y DELETE desde formularios HTML'],
        ['Utilidades', 'dotenv', 'Variables de entorno'],
        ['Pruebas', 'node:test', 'Pruebas unitarias con el runner integrado de Node.js'],
        ['Desarrollo', 'nodemon', 'Recarga automatica del servidor'],
        ['Documentacion', 'docx', 'Generacion de este documento Word']
      ],
      [20, 34, 46]
    ),

    heading('4. Arquitectura y estructura del proyecto', 1),
    paragraph(
      'El proyecto sigue una arquitectura MVC ligera. Las rutas reciben la peticion, los controladores ejecutan la logica y consultan los modelos de Mongoose, y las vistas EJS generan el HTML. Todas las pestanas comparten un unico layout y un conjunto de partials, de modo que la cabecera, el menu lateral, los mensajes y los dialogos se definen una sola vez.'
    ),
    heading('4.1 Estructura de carpetas', 2),
    ...codeBlock([
      'P.2-entragar/',
      '├─ server.js',
      '├─ package.json',
      '├─ .env / .env.example',
      '├─ docInven.docx',
      '├─ public/',
      '│  └─ js/',
      '│     ├─ app.js',
      '│     └─ validation.js',
      '├─ scripts/',
      '│  └─ generate-doc.js',
      '├─ test/',
      '│  ├─ auth.test.js',
      '│  ├─ errors.test.js',
      '│  ├─ initial-data.test.js',
      '│  ├─ message.test.js',
      '│  ├─ supplier-model.test.js',
      '│  └─ validation.test.js',
      '└─ src/',
      '   ├─ app.js',
      '   ├─ config/',
      '   │  ├─ db.js',
      '   │  └─ bootstrap.js',
      '   ├─ data/',
      '   │  └─ initialData.js',
      '   ├─ controllers/',
      '   │  ├─ authController.js',
      '   │  ├─ messageController.js',
      '   │  ├─ productController.js',
      '   │  ├─ categoryController.js',
      '   │  ├─ supplierController.js',
      '   │  └─ movementController.js',
      '   ├─ middleware/',
      '   │  ├─ activeTab.js',
      '   │  ├─ auth.js',
      '   │  ├─ flash.js',
      '   │  └─ errors.js',
      '   ├─ models/',
      '   │  ├─ User.js',
      '   │  ├─ Message.js',
      '   │  ├─ Product.js',
      '   │  ├─ Category.js',
      '   │  ├─ Supplier.js',
      '   │  └─ StockMovement.js',
      '   ├─ routes/',
      '   │  ├─ auth.js',
      '   │  ├─ products.js',
      '   │  ├─ categories.js',
      '   │  ├─ suppliers.js',
      '   │  └─ movements.js',
      '   ├─ utils/',
      '   │  ├─ asyncHandler.js',
      '   │  ├─ httpError.js',
      '   │  ├─ pagination.js',
      '   │  ├─ format.js',
      '   │  ├─ validation.js',
      '   │  ├─ validators.js',
      '   │  └─ whatsapp.js',
      '   └─ views/',
      '      ├─ layout.ejs',
      '      ├─ partials/',
      '      └─ pages/',
      '         ├─ auth/login.ejs',
      '         └─ cajero/mantenimiento.ejs'
    ]),
    spacer(),
    heading('4.2 Responsabilidades de los archivos principales', 2),
    table(
      ['Archivo', 'Responsabilidad'],
      [
        ['server.js', 'Carga variables de entorno, conecta a MongoDB, asegura datos y usuarios iniciales e inicia Express.'],
        ['src/app.js', 'Configura vistas, layout, middlewares, rutas de acceso, proteccion por rol y manejo de errores.'],
        ['src/config/db.js', 'Establece la conexion con MongoDB usando MONGODB_URI.'],
        ['src/config/bootstrap.js', 'Carga los datos iniciales si el inventario esta vacio y crea los usuarios iniciales con hash bcrypt.'],
        ['src/data/initialData.js', 'Define categorias, proveedores, productos, movimientos y usuarios iniciales del sistema.'],
        ['src/models', 'Definen esquemas, validaciones, indices y relaciones, incluidos los modelos User y Message.'],
        ['src/controllers', 'Implementan la logica de negocio de cada modulo, la autenticacion y los mensajes a proveedores.'],
        ['src/routes', 'Declaran las rutas HTTP y las conectan con los controladores.'],
        ['src/middleware', 'Calculan la pestana activa, protegen rutas por sesion y rol, exponen flash y normalizan errores.'],
        ['src/utils', 'Utilidades compartidas: formato, paginacion, errores HTTP, validacion centralizada (limites, formatos y conversion de errores) y enlaces de WhatsApp.'],
        ['src/views/layout.ejs', 'Estructura HTML unica compartida por todas las pestanas y carga de validation.js y app.js.'],
        ['src/views/partials', 'Bloques reutilizables: head con capa de componentes, menu, cabecera, flash, formularios, tabla vacia, paginacion y panel de mensajes.'],
        ['public/js/app.js', 'Menu movil, cierre de mensajes, dialogo de confirmacion, ayuda de stock y panel de mensajes con historial.'],
        ['public/js/validation.js', 'Validacion progresiva de formularios: errores por campo, resumen accesible, contadores, mensajes de formato, estado de carga y bloqueo de doble envio.'],
        ['scripts/generate-doc.js', 'Genera el archivo docInven.docx con esta documentacion.'],
        ['test', 'Pruebas automatizadas con node:test para errores, autenticacion, modelos, validaciones, WhatsApp y datos iniciales.']
      ],
      [30, 70]
    ),
    heading('4.3 Flujo de una peticion', 2),
    bullet('El navegador solicita una ruta, por ejemplo GET /productos.'),
    bullet('Si no existe una sesion activa, el middleware requireAuth redirige a /login.'),
    bullet('Si hay sesion, requireRole verifica el rol: admin accede al panel y cajero a /mantenimiento.'),
    bullet('El middleware activeTab calcula la pestana activa y la expone a la vista.'),
    bullet('El controlador valida parametros, consulta Mongoose y prepara los datos.'),
    bullet('EJS renderiza la pagina y el layout compartido inyecta el contenido en el body.'),
    bullet('Express devuelve el HTML final con el menu, la cabecera y la pestana resaltada.'),
    new Paragraph({ children: [new PageBreak()] }),

    heading('5. Instalacion y configuracion', 1),
    heading('5.1 Pasos de instalacion', 2),
    paragraph('1. Ubicarse en la carpeta del proyecto e instalar las dependencias:'),
    ...codeBlock(['cd P.2-entragar', 'npm install']),
    spacer(),
    paragraph('2. Crear el archivo .env a partir de .env.example y ajustar los valores:'),
    ...codeBlock([
      'PORT=3000',
      'MONGODB_URI=mongodb://127.0.0.1:27017/inventario',
      'SESSION_SECRET=una-clave-segura',
      'CURRENCY=COP',
      'LOCALE=es-CO',
      'ADMIN_USERNAME=admin',
      'ADMIN_PASSWORD=Admin123*',
      'ADMIN_NAME=Administrador',
      'CASHIER_USERNAME=cajero',
      'CASHIER_PASSWORD=Cajero123*',
      'CASHIER_NAME=Cajero'
    ]),
    spacer(),
    paragraph('3. Verificar que MongoDB este corriendo en el puerto 27017.'),
    paragraph('4. Iniciar el servidor en modo desarrollo:'),
    ...codeBlock(['npm run dev']),
    spacer(),
    paragraph('5. Abrir http://localhost:3000 en el navegador. La raiz muestra el login; tras ingresar, el admin va a /productos y el cajero a /mantenimiento.'),
    note('No es necesario ejecutar ningun comando de carga de datos ni de creacion de usuarios. En el primer arranque, si las colecciones de inventario estan vacias, el sistema carga los datos iniciales; ademas crea los usuarios admin y cajero si no existen. En arranques posteriores no modifica ni duplica la informacion existente.'),
    heading('5.2 Variables de entorno', 2),
    table(
      ['Variable', 'Valor por defecto', 'Descripcion'],
      [
        ['PORT', '3000', 'Puerto del servidor Express.'],
        ['MONGODB_URI', 'mongodb://127.0.0.1:27017/inventario', 'Cadena de conexion a MongoDB.'],
        ['SESSION_SECRET', 'inventario-secreto-local', 'Clave para firmar la cookie de sesion.'],
        ['CURRENCY', 'COP', 'Moneda usada para formatear precios.'],
        ['LOCALE', 'es-CO', 'Configuracion regional de numeros y fechas.'],
        ['ADMIN_USERNAME', 'admin', 'Usuario inicial del rol administrador.'],
        ['ADMIN_PASSWORD', 'Admin123*', 'Contrasena inicial del administrador (se guarda como hash bcrypt).'],
        ['ADMIN_NAME', 'Administrador', 'Nombre visible del administrador.'],
        ['CASHIER_USERNAME', 'cajero', 'Usuario inicial del rol cajero.'],
        ['CASHIER_PASSWORD', 'Cajero123*', 'Contrasena inicial del cajero (se guarda como hash bcrypt).'],
        ['CASHIER_NAME', 'Cajero', 'Nombre visible del cajero.']
      ],
      [25, 30, 45]
    ),
    heading('5.3 Comandos disponibles', 2),
    table(
      ['Comando', 'Accion'],
      [
        ['npm start', 'Inicia el servidor en modo produccion y asegura los datos iniciales.'],
        ['npm run dev', 'Inicia el servidor con nodemon y recarga automatica.'],
        ['npm run docs', 'Genera o actualiza docInven.docx.'],
        ['npm test', 'Ejecuta las pruebas automatizadas con el runner integrado de Node.js.']
      ],
      [30, 70]
    ),
    note('La carga de datos es automatica e idempotente: los datos de inventario solo se insertan cuando categories, suppliers, products y stockmovements estan vacias; los usuarios se crean por nombre de usuario si no existen. Si ya hay informacion, el sistema no la modifica ni la duplica.'),

    heading('6. Modelo de datos', 1),
    paragraph(
      'La base de datos utilizada es inventario. Se compone de seis colecciones: categories, suppliers, products, stockmovements, users y messages. Las relaciones se implementan con referencias ObjectId y populate de Mongoose.'
    ),
    heading('6.1 Coleccion categories', 2),
    table(
      ['Campo', 'Tipo', 'Descripcion'],
      [
        ['_id', 'ObjectId', 'Identificador unico generado por MongoDB.'],
        ['name', 'String', 'Nombre unico de la categoria (obligatorio, maximo 80 caracteres).'],
        ['description', 'String', 'Descripcion opcional (maximo 250 caracteres).'],
        ['createdAt', 'Date', 'Fecha de creacion (timestamps).'],
        ['updatedAt', 'Date', 'Fecha de ultima actualizacion (timestamps).']
      ],
      [22, 16, 62]
    ),
    heading('6.2 Coleccion suppliers', 2),
    table(
      ['Campo', 'Tipo', 'Descripcion'],
      [
        ['_id', 'ObjectId', 'Identificador unico del proveedor.'],
        ['name', 'String', 'Nombre unico del proveedor (obligatorio).'],
        ['contactName', 'String', 'Persona de contacto.'],
        ['phone', 'String', 'Telefono de contacto.'],
        ['email', 'String', 'Correo electronico validado en el modelo y en el controlador, almacenado en minusculas.'],
        ['address', 'String', 'Direccion o ciudad.'],
        ['createdAt / updatedAt', 'Date', 'Marcas de tiempo automaticas.']
      ],
      [28, 16, 56]
    ),
    heading('6.3 Coleccion products', 2),
    table(
      ['Campo', 'Tipo', 'Descripcion'],
      [
        ['_id', 'ObjectId', 'Identificador unico del producto.'],
        ['name', 'String', 'Nombre del producto (obligatorio, maximo 120 caracteres).'],
        ['sku', 'String', 'Codigo unico en mayusculas (obligatorio, indice unico). Es el campo interno que la interfaz muestra como Codigo.'],
        ['description', 'String', 'Descripcion opcional (maximo 400 caracteres).'],
        ['price', 'Number', 'Precio unitario mayor o igual a 0 (obligatorio).'],
        ['stock', 'Number', 'Cantidad disponible, entero mayor o igual a 0.'],
        ['minStock', 'Number', 'Umbral de alerta de stock bajo (por defecto 5).'],
        ['category', 'ObjectId', 'Referencia obligatoria a Category.'],
        ['supplier', 'ObjectId', 'Referencia opcional a Supplier.'],
        ['active', 'Boolean', 'Indica si el producto esta disponible (por defecto true).'],
        ['lowStock', 'Virtual', 'Verdadero cuando stock es menor o igual a minStock.'],
        ['createdAt / updatedAt', 'Date', 'Marcas de tiempo automaticas.']
      ],
      [28, 16, 56]
    ),
    heading('6.4 Coleccion stockmovements', 2),
    table(
      ['Campo', 'Tipo', 'Descripcion'],
      [
        ['_id', 'ObjectId', 'Identificador unico del movimiento.'],
        ['product', 'ObjectId', 'Referencia obligatoria al producto afectado.'],
        ['type', 'String', 'Tipo de movimiento: entrada, salida o ajuste.'],
        ['quantity', 'Number', 'Cantidad movida o stock final en caso de ajuste.'],
        ['reason', 'String', 'Motivo opcional (maximo 200 caracteres).'],
        ['previousStock', 'Number', 'Stock antes del movimiento.'],
        ['newStock', 'Number', 'Stock despues del movimiento.'],
        ['createdAt', 'Date', 'Fecha del movimiento (indice descendente).']
      ],
      [28, 16, 56]
    ),
    heading('6.5 Relaciones e integridad', 2),
    bullet('Product.category referencia a Category. Una categoria con productos no puede eliminarse.'),
    bullet('Product.supplier referencia a Supplier. Un proveedor con productos no puede eliminarse.'),
    bullet('StockMovement.product referencia a Product. Al eliminar un producto se eliminan sus movimientos.'),
    bullet('La eliminacion de productos es en cascada sobre el historial; se advierte en el dialogo de confirmacion.'),
    heading('6.6 Indices relevantes', 2),
    bullet('products.sku: indice unico para evitar codigos duplicados.'),
    bullet('categories.name y suppliers.name: indices unicos para evitar nombres repetidos.'),
    bullet('stockmovements.createdAt: indice descendente para ordenar el historial.'),
    bullet('stockmovements (product, createdAt): indice compuesto para filtrar por producto.'),
    heading('6.7 Datos iniciales del sistema', 2),
    paragraph(
      `La base inventario se crea y se puebla automaticamente en el primer arranque. El conjunto inicial esta definido en src/data/initialData.js y contiene ${categories.length} categorias, ${suppliers.length} proveedores, ${products.length} productos, ${movements.length} movimientos de stock y ${users.length} usuarios.`
    ),
    heading('6.7.1 Categorias iniciales', 3),
    table(
      ['Nombre', 'Descripcion'],
      categories.map((item) => [item.name, item.description]),
      [28, 72]
    ),
    heading('6.7.2 Proveedores iniciales', 3),
    table(
      ['Nombre', 'Contacto', 'Telefono', 'Correo', 'Direccion'],
      suppliers.map((item) => [item.name, item.contactName, item.phone, item.email, item.address]),
      [24, 16, 16, 24, 20]
    ),
    heading('6.7.3 Productos iniciales', 3),
    table(
      ['Codigo', 'Producto', 'Precio', 'Stock', 'Minimo', 'Categoria', 'Proveedor'],
      products.map((item) => [
        item.sku,
        item.name,
        String(item.price),
        String(item.stock),
        String(item.minStock),
        item.categoryName,
        item.supplierName
      ]),
      [11, 21, 11, 9, 10, 15, 23]
    ),
    heading('6.7.4 Movimientos iniciales', 3),
    table(
      ['Codigo', 'Tipo', 'Cantidad', 'Stock anterior', 'Stock nuevo', 'Motivo'],
      movements.map((item) => [
        item.productSku,
        item.type,
        String(item.quantity),
        String(item.previousStock),
        String(item.newStock),
        item.reason
      ]),
      [13, 11, 12, 15, 14, 35]
    ),
    note('Los movimientos iniciales son coherentes con el stock actual de cada producto: las entradas parten de stock 0 y las salidas descuentan del stock disponible.'),
    heading('6.7.5 Usuarios iniciales', 3),
    table(
      ['Usuario', 'Nombre', 'Contrasena inicial', 'Rol', 'Acceso'],
      users.map((item) => [
        item.username,
        item.name,
        item.password,
        item.role,
        item.role === 'admin' ? 'Panel de inventario completo' : 'Vista En mantenimiento'
      ]),
      [15, 19, 19, 13, 34]
    ),
    note('Los usuarios se crean automaticamente al iniciar el sistema si no existen en la coleccion users. La contrasena nunca se guarda en texto plano: solo se almacena su hash bcrypt.'),
    heading('6.8 Coleccion users', 2),
    table(
      ['Campo', 'Tipo', 'Descripcion'],
      [
        ['_id', 'ObjectId', 'Identificador unico del usuario.'],
        ['username', 'String', 'Nombre de usuario unico, en minusculas (obligatorio, maximo 40 caracteres).'],
        ['name', 'String', 'Nombre visible del usuario (obligatorio, maximo 100 caracteres).'],
        ['passwordHash', 'String', 'Hash bcrypt de la contrasena (obligatorio); nunca se almacena la contrasena original.'],
        ['role', 'String', 'Rol del usuario: admin o cajero (obligatorio, por defecto cajero).'],
        ['active', 'Boolean', 'Indica si el usuario puede iniciar sesion (por defecto true).'],
        ['createdAt / updatedAt', 'Date', 'Marcas de tiempo automaticas.']
      ],
      [24, 16, 60]
    ),
    bullet('users.username: indice unico para evitar usuarios duplicados.'),
    bullet('El campo passwordHash se elimina al serializar el documento a JSON.'),
    heading('6.9 Coleccion messages', 2),
    paragraph(
      'Registra los mensajes preparados y enviados a proveedores desde el panel de la pestana Proveedores. El envio se realiza abriendo WhatsApp mediante un enlace wa.me; el mensaje queda guardado en la base de datos como historial.'
    ),
    table(
      ['Campo', 'Tipo', 'Descripcion'],
      [
        ['_id', 'ObjectId', 'Identificador unico del mensaje.'],
        ['supplier', 'ObjectId', 'Referencia al proveedor en la coleccion suppliers (obligatorio).'],
        ['phone', 'String', 'Telefono del proveedor usado al momento del envio (obligatorio, maximo 30 caracteres).'],
        ['message', 'String', 'Texto del mensaje (obligatorio, maximo 1000 caracteres).'],
        ['template', 'String', 'Plantilla usada: pedido, cotizacion, recordatorio o personalizado (por defecto personalizado).'],
        ['sentBy', 'ObjectId', 'Referencia al usuario que envio el mensaje en la coleccion users (obligatorio).'],
        ['createdAt / updatedAt', 'Date', 'Marcas de tiempo automaticas.']
      ],
      [24, 16, 60]
    ),
    bullet('messages (supplier, createdAt): indice compuesto para cargar el historial de un proveedor del mas reciente al mas antiguo.'),
    bullet('El historial del panel muestra los ultimos 20 mensajes de cada proveedor.'),
    bullet('El telefono se guarda como copia del valor del proveedor al momento del envio y se normaliza a digitos para construir el enlace wa.me.'),
    new Paragraph({ children: [new PageBreak()] }),

    heading('7. Rutas y funcionalidades', 1),
    paragraph(
      'Todas las rutas se renderizan del lado del servidor. Los formularios de edicion y eliminacion usan method-override con un campo oculto _method para enviar PUT y DELETE desde HTML. Salvo /login y /logout, todas las rutas requieren una sesion activa; las rutas del panel estan restringidas al rol admin y /mantenimiento al rol cajero.'
    ),
    table(
      ['Metodo', 'Ruta', 'Descripcion'],
      [
        ['GET', '/login', 'Vista principal de inicio de sesion (sin layout del panel).'],
        ['POST', '/login', 'Valida usuario y contrasena con bcrypt y crea la sesion.'],
        ['POST', '/logout', 'Destruye la sesion y redirige a /login.'],
        ['GET', '/', 'Redirige a /login sin sesion; a /productos (admin) o /mantenimiento (cajero) con sesion.'],
        ['GET', '/mantenimiento', 'Vista centrada con el texto En mantenimiento en negrilla; solo rol cajero.'],
        ['GET', '/productos', 'Listado con busqueda (q), filtro por categoria y paginacion; solo rol admin.'],
        ['GET', '/productos/nuevo', 'Formulario de creacion de producto.'],
        ['POST', '/productos', 'Crea un producto y valida Codigo, categoria y proveedor.'],
        ['GET', '/productos/:id/editar', 'Formulario de edicion del producto.'],
        ['PUT', '/productos/:id', 'Actualiza los datos del producto sin modificar el stock.'],
        ['DELETE', '/productos/:id', 'Elimina el producto y sus movimientos asociados.'],
        ['GET', '/categorias', 'Listado de categorias con busqueda y conteo de productos.'],
        ['GET', '/categorias/nueva', 'Formulario de creacion de categoria.'],
        ['POST', '/categorias', 'Crea una categoria con nombre unico.'],
        ['GET', '/categorias/:id/editar', 'Formulario de edicion de categoria.'],
        ['PUT', '/categorias/:id', 'Actualiza la categoria.'],
        ['DELETE', '/categorias/:id', 'Elimina la categoria si no tiene productos.'],
        ['GET', '/proveedores', 'Listado de proveedores con busqueda y conteo de productos.'],
        ['GET', '/proveedores/nuevo', 'Formulario de creacion de proveedor.'],
        ['POST', '/proveedores', 'Crea un proveedor con correo validado.'],
        ['GET', '/proveedores/:id/editar', 'Formulario de edicion de proveedor.'],
        ['PUT', '/proveedores/:id', 'Actualiza el proveedor.'],
        ['DELETE', '/proveedores/:id', 'Elimina el proveedor si no tiene productos.'],
        ['GET', '/proveedores/:id/mensajes', 'Devuelve en JSON el proveedor y sus ultimos 20 mensajes; solo rol admin.'],
        ['POST', '/proveedores/:id/mensajes', 'Valida y guarda un mensaje en el historial y devuelve la URL de WhatsApp; solo rol admin.'],
        ['GET', '/movimientos', 'Historial con filtros por producto y tipo, y paginacion.'],
        ['GET', '/movimientos/nuevo', 'Formulario para registrar entrada, salida o ajuste.'],
        ['POST', '/movimientos', 'Registra el movimiento y actualiza el stock del producto.']
      ],
      [12, 30, 58]
    ),
    heading('7.1 Parametros de consulta', 2),
    table(
      ['Parametro', 'Ruta', 'Uso'],
      [
        ['q', '/productos, /categorias, /proveedores', 'Texto de busqueda por nombre, Codigo, contacto o correo (maximo 100 caracteres).'],
        ['categoria', '/productos', 'ObjectId de la categoria para filtrar.'],
        ['producto', '/movimientos', 'ObjectId del producto para filtrar el historial.'],
        ['tipo', '/movimientos', 'entrada, salida o ajuste.'],
        ['page', 'Todas las rutas de listado', 'Numero de pagina (por defecto 1).']
      ],
      [18, 42, 40]
    ),
    heading('7.2 Control de acceso por rol', 2),
    table(
      ['Rol', 'Vista inicial tras login', 'Acceso permitido', 'Acceso bloqueado'],
      [
        ['admin', '/productos', 'Productos, categorias, proveedores, mensajes a proveedores y movimientos', '/mantenimiento (redirige a /productos)'],
        ['cajero', '/mantenimiento', 'Solo la vista En mantenimiento', 'Todo el panel de inventario y el panel de mensajes (redirige a /mantenimiento)']
      ],
      [14, 24, 34, 28]
    ),
    paragraph(
      'Sin sesion activa, cualquier ruta distinta de /login y /logout redirige a /login. Al iniciar sesion, el sistema regenera la sesion y guarda id, usuario, nombre y rol del usuario. Al cerrar sesion se destruye la sesion y se limpia la cookie.'
    ),

    heading('8. Interfaz y navegacion por pestanas', 1),
    paragraph(
      'La interfaz usa un unico layout.ejs para el panel administrativo. Cada pestana es una ruta independiente que renderiza solo su contenido; el layout aporta el menu lateral, la barra superior, los mensajes flash, el dialogo de confirmacion y el pie. El login y la vista de mantenimiento del cajero son paginas independientes sin layout del panel.'
    ),
    heading('8.1 Componentes reutilizables', 2),
    table(
      ['Partial', 'Funcion'],
      [
        ['head.ejs', 'Metadatos, CDN de Tailwind, fuente Inter, capa @layer components con clases reutilizables (btn, card, field, badge, chip, tabla) y estilos del backdrop y del spinner.'],
        ['sidebar.ejs', 'Menu de pestanas generado desde un arreglo y resaltado de la pestana activa.'],
        ['topbar.ejs', 'Barra superior con boton movil, titulo, usuario conectado, boton Salir y accesos rapidos.'],
        ['flash.ejs', 'Mensajes de exito y error con cierre manual y automatico.'],
        ['page-header.ejs', 'Titulo, subtitulo y boton de accion principal de cada pestana.'],
        ['empty-state.ejs', 'Estado vacio reutilizable con accion sugerida.'],
        ['pagination.ejs', 'Navegacion entre paginas conservando los filtros.'],
        ['confirm-dialog.ejs', 'Dialogo nativo para confirmar eliminaciones.'],
        ['message-panel.ejs', 'Panel modal para redactar mensajes al proveedor, elegir plantilla, enviar por WhatsApp y consultar el historial.'],
        ['form-errors.ejs', 'Resumen de errores del formulario siempre presente; muestra los errores del servidor y el cliente lo reutiliza para los errores detectados en el navegador.'],
        ['form-field.ejs', 'Campos de texto, numero, correo, telefono, textarea y select con atributos de validacion (required, min, max, step, pattern, minlength, maxlength), texto de ayuda, contador de caracteres y contenedor de error por campo.']
      ],
      [28, 72]
    ),
    heading('8.2 Pestana activa', 2),
    paragraph(
      'El middleware src/middleware/activeTab.js define un arreglo con las cuatro pestanas (productos, categorias, proveedores y movimientos). En cada peticion compara req.path con el href de cada pestana, guarda la clave activa en res.locals.activeTab y la comparte con el layout. Se registra antes de los parsers del cuerpo para que incluso las paginas de error por JSON mal formado reciban las pestanas y el layout se renderice completo. Ademas, el partial del menu usa valores por defecto si tabs o activeTab no estan definidos.'
    ),
    heading('8.3 Comportamiento responsive', 2),
    bullet('En escritorio el menu lateral permanece visible y el contenido ocupa el resto del ancho.'),
    bullet('En movil el menu se oculta y se abre con el boton de la barra superior; un fondo oscuro permite cerrarlo.'),
    bullet('Las tablas usan desplazamiento horizontal para conservar la legibilidad.'),
    bullet('Los formularios se adaptan a una o dos columnas segun el tamano de pantalla.'),
    heading('8.4 Login y vista del cajero', 2),
    bullet('El login se muestra en una tarjeta centrada con logo, titulo, campos Usuario y Contrasena y boton Ingresar.'),
    bullet('El campo Contrasena incluye un icono de ojo dentro del input que permite mostrar u ocultar la contrasena ingresada.'),
    bullet('Debajo del boton Ingresar se muestra un recuadro de Credenciales de prueba con el usuario y la contrasena de los roles admin y cajero, tomados de la configuracion inicial (initialData/.env).'),
    bullet('Los errores de credenciales se muestran en la misma tarjeta sin revelar si el usuario existe.'),
    bullet('La vista del cajero es una pagina blanca independiente con el texto En mantenimiento en negrilla y centrado, y un boton discreto para cerrar sesion.'),
    bullet('El admin ve su nombre en la barra superior junto al boton Salir.'),
    heading('8.5 Panel de mensajes a proveedores', 2),
    bullet('El telefono de cada proveedor es un boton con icono de chat; al pulsarlo se abre un dialogo modal sin salir de la pestana Proveedores.'),
    bullet('El panel muestra el nombre y telefono del proveedor, plantillas rapidas (Pedido, Cotizacion y Recordatorio), un area de texto de hasta 1000 caracteres con contador y los botones Copiar, Cerrar y Enviar por WhatsApp.'),
    bullet('El historial ocupa el costado derecho del panel y lista los ultimos 20 mensajes con plantilla, fecha, usuario y texto; se actualiza al guardar.'),
    bullet('Al enviar, el mensaje se guarda en MongoDB mediante fetch y se abre WhatsApp en una pestana nueva con el texto precargado; si el navegador bloquea la ventana, se muestra el enlace Abrir WhatsApp.'),
    bullet('El telefono se normaliza a digitos y se agrega el indicativo 57 a los numeros colombianos de 10 digitos antes de construir el enlace wa.me.'),
    bullet('Si un proveedor no tiene telefono registrado, su fila muestra un guion y no abre el panel.'),
    heading('8.6 Estilo compacto y experiencia de validacion', 2),
    bullet('Los botones usan clases reutilizables: btn (altura 36 px), btn-sm (32 px) y btn-icon (32 x 32 px), con variantes primary, secondary, dark, danger, amber, ghost y ghost-danger.'),
    bullet('Las tarjetas, barras de filtro, tablas, campos, etiquetas, badges y chips comparten las clases card, form-card, filter-bar, table-wrap, field y badge definidas en head.ejs.'),
    bullet('Las acciones de fila muestran icono y texto en pantallas grandes y solo el icono en pantallas pequenas para reducir el ancho de las tablas.'),
    bullet('Cada campo muestra su etiqueta, texto de ayuda cuando aplica, contador en textareas con maxlength y un mensaje de error debajo del campo cuando la validacion falla.'),
    bullet('Al enviar un formulario invalido se muestra un resumen de errores al inicio, se marca cada campo con aria-invalid y borde rojo, y el foco se mueve al primer campo con error.'),
    bullet('Los errores se limpian o actualizan mientras el usuario corrige el campo; el resumen desaparece cuando ya no quedan campos invalidos.'),
    bullet('Al enviar un formulario valido el boton se deshabilita, muestra un spinner y un texto de carga (por ejemplo Guardando... o Creando...), y se bloquea un segundo envio mientras la peticion esta en curso.'),
    bullet('La validacion del navegador complementa la del servidor: las reglas de formato y longitud se replican en HTML y en JavaScript, pero el servidor siempre vuelve a validar todos los datos recibidos.'),

    heading('9. Logica de movimientos de stock', 1),
    paragraph(
      'El stock de un producto solo cambia a traves de la pestana Movimientos. Esta regla garantiza que cada cambio quede registrado con su stock anterior y nuevo, ademas del motivo y la fecha.'
    ),
    table(
      ['Tipo', 'Efecto sobre el stock', 'Validacion principal'],
      [
        ['Entrada', 'stock = stock + cantidad', 'Cantidad entera mayor o igual a 1.'],
        ['Salida', 'stock = stock - cantidad', 'Cantidad entera mayor o igual a 1 y stock suficiente.'],
        ['Ajuste', 'stock = cantidad (valor absoluto)', 'Cantidad entera mayor o igual a 0.']
      ],
      [18, 42, 40]
    ),
    heading('9.1 Algoritmo de registro', 2),
    bullet('Se valida el producto, el tipo de movimiento y la cantidad.'),
    bullet('Para entrada se usa findOneAndUpdate con $inc y se calcula el stock anterior.'),
    bullet('Para salida se usa findOneAndUpdate con la condicion stock >= cantidad y $inc negativo, evitando stock negativo.'),
    bullet('Para ajuste se lee el stock actual y se fija el nuevo valor absoluto.'),
    bullet('Se crea el documento StockMovement con previousStock y newStock.'),
    bullet('Si la creacion del movimiento falla, se compensa el stock con la operacion inversa.'),
    heading('9.2 Ejemplos', 2),
    table(
      ['Movimiento', 'Stock anterior', 'Cantidad', 'Stock nuevo'],
      [
        ['Entrada', '0', '40', '40'],
        ['Salida', '40', '15', '25'],
        ['Ajuste', '25', '18', '18'],
        ['Salida rechazada', '5', '10', '5 (sin cambios)']
      ],
      [28, 24, 20, 28]
    ),
    note(
      'MongoDB en modo standalone no soporta transacciones multidocumento. Por eso el sistema usa actualizaciones atomicas y compensacion manual si falla el registro del movimiento. En un replica set o MongoDB Atlas se podria migrar a transacciones con sesiones.'
    ),

    heading('10. Validaciones y manejo de errores', 1),
    paragraph(
      'Las reglas y constantes de validacion viven en src/utils/validation.js (LIMITS, MAX_PRICE, MAX_STOCK, MAX_QUANTITY, expresiones regulares y helpers). Los modelos Mongoose y los controladores usan las mismas definiciones para evitar reglas divergentes entre capas. Los limites se aplican tambien a busquedas, filtros y paginacion.'
    ),
    heading('10.1 Validaciones de productos', 2),
    bullet('Nombre obligatorio de hasta 120 caracteres y descripcion opcional de hasta 400 caracteres.'),
    bullet('Codigo obligatorio, unico, en mayusculas, de 1 a 40 caracteres y solo con letras, numeros, puntos, guiones y guiones bajos (campo interno sku).'),
    bullet('Precio numerico obligatorio entre 0 y 999.999.999,99.'),
    bullet('Stock inicial entero obligatorio entre 0 y 1.000.000; en edicion el stock no se modifica.'),
    bullet('Stock minimo entero obligatorio entre 0 y 1.000.000.'),
    bullet('La categoria debe existir; el proveedor es opcional pero, si se envia, debe existir y ser un ObjectId valido.'),
    bullet('Los errores de validacion y de Codigo duplicado se muestran como errores por campo en el formulario con estado 422, sin perder los datos ingresados.'),
    heading('10.2 Validaciones de categorias y proveedores', 2),
    bullet('Categoria: nombre obligatorio unico de hasta 80 caracteres y descripcion opcional de hasta 250 caracteres.'),
    bullet('Proveedor: nombre obligatorio unico de hasta 100 caracteres, contacto de hasta 100, direccion de hasta 200 y correo de hasta 120 con formato valido.'),
    bullet('Telefono del proveedor: opcional, hasta 30 caracteres, solo numeros, espacios, +, - y parentesis, con entre 7 y 15 digitos. Se conserva el campo correo electronico independiente.'),
    bullet('No se elimina una categoria o proveedor con productos asociados.'),
    heading('10.3 Validaciones de movimientos', 2),
    bullet('Producto existente, activo y tipo valido (entrada, salida o ajuste).'),
    bullet('Cantidad entera obligatoria; mayor o igual a 1 para entrada y salida; mayor o igual a 0 para ajuste; maximo 1.000.000 de unidades.'),
    bullet('Las entradas no pueden superar el stock maximo de 1.000.000 de unidades.'),
    bullet('Salida rechazada cuando el stock disponible es menor que la cantidad solicitada.'),
    bullet('Motivo opcional de hasta 200 caracteres.'),
    heading('10.4 Manejo de errores', 2),
    bullet('Los mensajes de exito y error se muestran con flash y desaparecen automaticamente a los 5 segundos.'),
    bullet('Los errores de validacion esperados se renderizan de nuevo en el formulario con estado 422, resumen general, errores por campo y los datos previamente ingresados.'),
    bullet('Los duplicados detectados al guardar (codigo 11000) y los ValidationError de Mongoose tambien se convierten en errores de formulario cuando el controlador puede asociarlos a un campo.'),
    bullet('Los filtros y parametros de busqueda se normalizan: q se recorta a 100 caracteres, los ObjectId invalidos se ignoran y los tipos de movimiento desconocidos se descartan.'),
    bullet('Los cuerpos urlencoded y JSON se limitan a 100 kb y method-override solo acepta PUT y DELETE desde formularios.'),
    bullet('Las rutas inexistentes renderizan una pagina 404 dentro del layout.'),
    bullet('Los errores de clave duplicada (codigo 11000) responden 409 con un mensaje que indica el campo repetido.'),
    bullet('Los errores de validacion de Mongoose responden 422 con la lista de mensajes; los CastError y el JSON mal formado responden 400; un cuerpo demasiado grande responde 413.'),
    bullet('Si la base de datos no esta disponible se responde 503 con un mensaje temporal, sin exponer detalles internos.'),
    bullet('Los errores internos renderizan una pagina 500; el detalle tecnico (stack) solo aparece fuera de produccion y unicamente para respuestas 5xx.'),
    bullet('El middleware de errores registra una sola linea para respuestas 4xx (sin stack) y guarda el stack completo en consola solo para errores 5xx.'),
    bullet('asyncHandler captura rechazos de promesas y los envia al middleware de errores.'),
    heading('10.5 Validaciones de acceso', 2),
    bullet('Usuario y contrasena son obligatorios; el usuario admite hasta 40 caracteres y la contrasena hasta 200. Si faltan o exceden el limite se responde 422 con errores por campo y se conserva el usuario ingresado.'),
    bullet('Credenciales invalidas o usuario inactivo responden 401 con el mensaje generico Usuario o contrasena incorrectos.'),
    bullet('Las contrasenas se comparan con bcrypt.compare contra passwordHash; nunca se almacenan ni se registran en texto plano.'),
    bullet('Al iniciar sesion se regenera el identificador de sesion para evitar fijacion de sesion.'),
    bullet('El acceso a cada ruta se valida con requireAuth y requireRole; un rol no autorizado es redirigido a su vista permitida.'),
    heading('10.6 Validaciones de mensajes a proveedores', 2),
    bullet('El proveedor debe existir y tener telefono registrado; si no existe se responde 404 y si no tiene telefono se responde 422.'),
    bullet('El mensaje es obligatorio, se recorta y no puede superar 1000 caracteres.'),
    bullet('La plantilla debe ser pedido, cotizacion, recordatorio o personalizado; cualquier otro valor responde 422.'),
    bullet('El usuario se toma de la sesion activa y el telefono se guarda como copia del proveedor al momento del envio.'),
    bullet('Los errores de validacion y de proveedor inexistente se responden en JSON con estado 404 o 422 para mostrarse en el panel sin recargar la pagina.'),
    bullet('El telefono del proveedor debe contener al menos un digito valido para habilitar el envio; el panel valida el mensaje y deshabilita el boton mientras guarda.'),
    heading('10.7 Validacion en el navegador', 2),
    bullet('Los formularios usan data-validate y desactivan la validacion nativa del navegador para mostrar mensajes propios y consistentes en espanol.'),
    bullet('Los campos incluyen atributos HTML (required, maxlength, minlength, min, max, step, pattern, type email/tel/number) que reflejan las reglas del servidor.'),
    bullet('public/js/validation.js revisa los campos al enviar, al perder el foco y al corregir un campo marcado como invalido; muestra un resumen en form-errors y errores individuales junto a cada campo.'),
    bullet('El contador de caracteres se actualiza en tiempo real para las areas de texto con maxlength y el panel de mensajes mantiene su propio contador de 1000 caracteres.'),
    bullet('Los enlaces de navegacion no se bloquean; solo los formularios con data-validate aplican el estado de carga y la proteccion contra doble envio.'),
    new Paragraph({ children: [new PageBreak()] }),

    heading('11. Manual de usuario', 1),
    heading('11.1 Inicio de sesion y roles', 2),
    bullet('Abrir http://localhost:3000; si no hay sesion, el sistema muestra la vista de Iniciar sesion.'),
    bullet('Debajo del boton Ingresar se muestran las credenciales de prueba de admin y cajero para facilitar el acceso en este sistema de prueba.'),
    bullet('Ingresar el usuario y la contrasena. Si son incorrectos se muestra un error en la misma tarjeta.'),
    bullet('Con el usuario admin (contrasena inicial Admin123*) se accede al panel de inventario en /productos.'),
    bullet('Con el usuario cajero (contrasena inicial Cajero123*) se accede a la vista centrada con el texto En mantenimiento.'),
    bullet('El cajero no puede abrir las rutas del panel; si lo intenta, vuelve a /mantenimiento.'),
    bullet('Para cerrar sesion, usar el boton Salir en la barra superior del admin o Cerrar sesion en la vista del cajero.'),
    heading('11.2 Gestion de productos', 2),
    bullet('Abrir la pestana Productos. Con sesion de admin, la raiz del sitio redirige automaticamente a esta seccion.'),
    bullet('Pulsar Nuevo producto, completar nombre, Codigo, categoria, precio, stock inicial y stock minimo.'),
    bullet('Opcionalmente seleccionar proveedor, agregar descripcion y marcar el producto como activo.'),
    bullet('Usar el buscador por nombre o Codigo y el filtro por categoria para localizar productos.'),
    bullet('El badge de stock se muestra en rojo cuando el stock es menor o igual al minimo.'),
    bullet('Los botones de la fila permiten registrar un movimiento, editar o eliminar el producto.'),
    bullet('En edicion el stock aparece deshabilitado; se modifica unicamente desde Movimientos.'),
    heading('11.3 Gestion de categorias', 2),
    bullet('Abrir la pestana Categorias y pulsar Nueva categoria.'),
    bullet('Ingresar un nombre unico y una descripcion opcional.'),
    bullet('La columna Productos indica cuantos productos pertenecen a la categoria.'),
    bullet('Para eliminar una categoria primero se deben reasignar o eliminar sus productos.'),
    heading('11.4 Gestion de proveedores', 2),
    bullet('Abrir la pestana Proveedores y pulsar Nuevo proveedor.'),
    bullet('Registrar nombre, persona de contacto, telefono, correo y direccion.'),
    bullet('La columna Productos muestra cuantos productos estan asociados al proveedor.'),
    bullet('Para eliminar un proveedor primero se deben reasignar sus productos.'),
    heading('11.5 Envio de mensajes a proveedores', 2),
    bullet('En la pestana Proveedores, pulsar el numero de telefono del proveedor (boton con icono de chat).'),
    bullet('Se abre el panel Mensaje al proveedor con su nombre, telefono e historial de los ultimos 20 mensajes.'),
    bullet('Elegir una plantilla rapida (Pedido, Cotizacion o Recordatorio) o escribir un mensaje propio de hasta 1000 caracteres. Las plantillas insertan el nombre del proveedor y del contacto.'),
    bullet('Pulsar Enviar por WhatsApp: el mensaje se guarda en el historial y se abre WhatsApp en una pestana nueva con el texto precargado. Si la ventana es bloqueada, usar el enlace Abrir WhatsApp que aparece en el panel.'),
    bullet('Usar Copiar para llevar el texto al portapapeles sin abrir WhatsApp.'),
    bullet('El historial indica plantilla, fecha, usuario que envio y texto; se conserva al cerrar el panel y al reiniciar el servidor.'),
    heading('11.6 Registro de movimientos', 2),
    bullet('Abrir la pestana Movimientos y pulsar Registrar movimiento.'),
    bullet('Seleccionar el producto; el formulario muestra el stock actual.'),
    bullet('Elegir el tipo: entrada suma, salida descuenta y ajuste fija el stock final.'),
    bullet('Indicar la cantidad y, opcionalmente, el motivo.'),
    bullet('Al guardar, el stock del producto se actualiza y el movimiento aparece en el historial.'),
    bullet('Usar los filtros por producto y tipo para consultar movimientos anteriores.'),
    heading('11.7 Lectura del historial', 2),
    bullet('La columna Stock muestra el valor anterior y el nuevo, por ejemplo 40 hacia 25.'),
    bullet('La columna Cantidad se muestra con signo: mas para entradas, menos para salidas e igual para ajustes.'),
    bullet('Cada registro conserva la fecha, el motivo y el producto afectado.'),

    heading('12. Mantenimiento y mejoras futuras', 1),
    heading('12.1 Respaldo y restauracion', 2),
    paragraph('Para respaldar la base de datos se puede usar mongodump:'),
    ...codeBlock(['mongodump --db inventario --out backup']),
    spacer(),
    paragraph('Para restaurar un respaldo:'),
    ...codeBlock(['mongorestore --db inventario backup/inventario']),
    spacer(),
    heading('12.2 Actualizacion de dependencias', 2),
    bullet('Ejecutar npm outdated para revisar versiones disponibles.'),
    bullet('Actualizar con npm update, ejecutar npm test y volver a hacer las pruebas manuales.'),
    bullet('Regenerar la documentacion con npm run docs despues de cambios importantes.'),
    heading('12.3 Mejoras recomendadas', 2),
    bullet('Gestion de usuarios y cambio de contrasena desde la interfaz (los usuarios iniciales se crean automaticamente).'),
    bullet('Dashboard con indicadores: total de productos, valor del inventario y alertas de stock bajo.'),
    bullet('Exportacion de productos y movimientos a CSV o PDF.'),
    bullet('Codigos de barras y escaneo para agilizar entradas y salidas.'),
    bullet('Ordenes de compra y recepcion de mercancia por proveedor.'),
    bullet('Programacion de recordatorios automaticos a proveedores y envio mediante la API de WhatsApp Business.'),
    bullet('Compilacion local de Tailwind para funcionar sin CDN.'),
    bullet('Ampliar las pruebas automatizadas con pruebas de integracion (Supertest) y de extremo a extremo (Playwright).'),
    bullet('Despliegue con Docker y MongoDB Atlas.'),

    heading('13. Solucion de problemas', 1),
    table(
      ['Problema', 'Causa probable', 'Solucion'],
      [
        ['ECONNREFUSED 127.0.0.1:27017', 'MongoDB no esta corriendo.', 'Iniciar el servicio de MongoDB o ajustar MONGODB_URI.'],
        ['MongoServerSelectionError', 'URI incorrecta, firewall o tiempo de espera.', 'Verificar la cadena de conexion y la red.'],
        ['EADDRINUSE en el puerto 3000', 'Otro proceso usa el puerto.', 'Cambiar PORT en .env o cerrar el proceso.'],
        ['Duplicate key error', 'Codigo o nombre repetido.', 'Usar un valor unico; el formulario lo valida.'],
        ['Stock insuficiente', 'La salida supera el stock disponible.', 'Reducir la cantidad o registrar primero una entrada.'],
        ['No se puede eliminar una categoria o proveedor', 'Tiene productos asociados.', 'Reasignar o eliminar los productos primero.'],
        ['Los estilos no se aplican', 'CDN bloqueado o sin internet.', 'Verificar la conexion o compilar Tailwind localmente.'],
        ['Los mensajes flash no aparecen', 'Sesion o cookies deshabilitadas.', 'Revisar la configuracion del navegador y SESSION_SECRET.'],
        ['Un formulario se envia y muestra errores en rojo', 'Los datos no cumplen las reglas de validacion del servidor o del navegador.', 'Revisar el resumen de errores, completar o corregir los campos marcados y volver a enviar.'],
        ['El boton Guardar queda deshabilitado con un spinner', 'El formulario ya fue enviado y la peticion sigue en curso o la pagina se restauro desde el historial.', 'Esperar la respuesta del servidor; si se restauro la pagina con el boton Atras, recargarla para reiniciar el estado.'],
        ['Error 500 inesperado', 'Fallo en la logica o en la base de datos.', 'Revisar la consola del servidor y la pagina de detalle.'],
        ['La base aparece vacia al iniciar', 'Alguna coleccion tiene datos parciales y el bootstrap no inserta nada.', 'Revisar los conteos en MongoDB; la carga automatica solo actua con las cuatro colecciones vacias.'],
        ['No se puede iniciar sesion', 'Credenciales incorrectas, usuario inactivo o .env distinto al usado al crear el usuario.', 'Usar admin/Admin123* o cajero/Cajero123* (o los valores de .env) y revisar la coleccion users.'],
        ['El cajero no ve el panel de inventario', 'El rol cajero redirige a /mantenimiento.', 'Es el comportamiento esperado; solo el rol admin accede a productos, categorias, proveedores, mensajes y movimientos.'],
        ['El panel de mensajes no abre', 'JavaScript bloqueado o error al cargar la pagina.', 'Revisar la consola del navegador y que public/js/app.js se cargue correctamente.'],
        ['WhatsApp no se abre al enviar un mensaje', 'Ventana emergente bloqueada por el navegador o telefono sin indicativo.', 'Permitir ventanas emergentes para el sitio o usar el enlace Abrir WhatsApp; verificar que el telefono tenga indicativo o 10 digitos.'],
        ['El historial de mensajes aparece vacio', 'Aun no se han enviado mensajes o la coleccion messages no tiene registros para el proveedor.', 'Enviar un mensaje desde el panel o revisar la coleccion messages en MongoDB.'],
        ['La sesion se pierde al reiniciar el servidor', 'express-session usa MemoryStore en desarrollo.', 'Volver a iniciar sesion; para persistencia se puede configurar un almacen de sesiones externo.']
      ],
      [30, 32, 38]
    ),

    heading('14. Glosario', 1),
    table(
      ['Termino', 'Definicion'],
      [
        ['Inventario', 'Conjunto de productos disponibles y su cantidad en existencia.'],
        ['Codigo', 'Codigo unico que identifica un producto dentro del catalogo; en la base de datos corresponde al campo sku.'],
        ['Stock', 'Cantidad disponible de un producto.'],
        ['Stock minimo', 'Umbral a partir del cual se muestra una alerta de reposicion.'],
        ['Entrada', 'Movimiento que aumenta el stock.'],
        ['Salida', 'Movimiento que reduce el stock.'],
        ['Ajuste', 'Movimiento que fija el stock a un valor absoluto.'],
        ['CRUD', 'Operaciones de crear, leer, actualizar y eliminar.'],
        ['MVC', 'Patron de arquitectura Modelo-Vista-Controlador.'],
        ['EJS', 'Motor de plantillas que genera HTML en el servidor.'],
        ['CDN', 'Red de entrega de contenido usada para cargar Tailwind.'],
        ['ObjectId', 'Tipo de identificador unico de MongoDB.'],
        ['Datos iniciales', 'Registros propios del sistema que se insertan automaticamente en el primer arranque.'],
        ['Login', 'Vista principal donde el usuario ingresa sus credenciales para iniciar sesion.'],
        ['Rol', 'Conjunto de permisos asignado a un usuario: admin (panel) o cajero (mantenimiento).'],
        ['Hash bcrypt', 'Resultado irreversible de bcrypt con el que se almacena una contrasena de forma segura.'],
        ['Sesion', 'Estado temporal del usuario autenticado identificado mediante una cookie firmada.'],
        ['wa.me', 'Servicio de WhatsApp que abre una conversacion con un numero y un mensaje precargado mediante un enlace.'],
        ['Plantilla de mensaje', 'Texto predisenado (Pedido, Cotizacion o Recordatorio) que se carga en el panel y puede editarse antes de enviar.'],
        ['Historial de mensajes', 'Registro persistente en MongoDB de los mensajes guardados por proveedor, con usuario y fecha.']
      ],
      [24, 76]
    ),

    spacer(240),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240 },
      children: [
        new TextRun({
          text: 'Fin del documento · docInven',
          bold: true,
          size: 20,
          color: COLORS.muted
        })
      ]
    })
  ];

  return new Document({
    creator: 'Sistema de Inventario',
    title: 'docInven - Documentacion del Sistema de Inventario',
    description: 'Documentacion tecnica y manual de usuario del sistema de inventariado.',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22, color: COLORS.slate },
          paragraph: { spacing: { after: 120, line: 276 } }
        }
      }
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 }
          }
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'Sistema de Inventario · docInven',
                    size: 16,
                    color: COLORS.muted
                  })
                ]
              })
            ]
          })
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Pagina ', size: 16, color: COLORS.muted }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: COLORS.muted }),
                  new TextRun({ text: ' de ', size: 16, color: COLORS.muted }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: COLORS.muted })
                ]
              })
            ]
          })
        },
        children
      }
    ]
  });
}

async function main() {
  const document = buildDocument();
  const buffer = await Packer.toBuffer(document);
  await fs.promises.writeFile(OUTPUT, buffer);
  console.log(`Documento generado: ${OUTPUT}`);
}

main().catch((error) => {
  console.error('No se pudo generar docInven.docx:', error);
  process.exitCode = 1;
});
