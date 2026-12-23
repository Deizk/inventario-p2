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
        ['Modulos', 'Productos · Categorias · Proveedores · Movimientos de stock'],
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
    heading('1.2 Alcance de la version 1.0.0', 2),
    bullet('CRUD completo de productos con busqueda por nombre o SKU, filtro por categoria y paginacion.'),
    bullet('CRUD de categorias con proteccion de borrado cuando existen productos asociados.'),
    bullet('CRUD de proveedores con datos de contacto y conteo de productos asociados.'),
    bullet('Registro de movimientos de stock de tipo entrada, salida y ajuste, con historial filtrable.'),
    bullet('Actualizacion atomica del stock y registro de stock anterior y nuevo en cada movimiento.'),
    bullet('Interfaz responsive con layout unico, navegacion por pestanas, mensajes flash y dialogos de confirmacion.'),
    bullet('Datos de ejemplo y documentacion tecnica generada automaticamente.'),
    bullet('Pruebas automatizadas de normalizacion de errores y validacion del modelo Supplier con node:test.'),
    heading('1.3 Fuera del alcance de esta version', 2),
    bullet('Autenticacion de usuarios y control de roles (previsto para una version futura).'),
    bullet('Dashboard con graficos y reportes exportables a PDF o Excel.'),
    bullet('Gestion de ordenes de compra, ventas y facturacion.'),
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
        ['Internet', 'Opcional pero recomendado', 'Tailwind y la fuente Inter se cargan por CDN']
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
        ['Sesion y mensajes', 'express-session + connect-flash', 'Mensajes de exito y error entre peticiones'],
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
      '│  └─ js/app.js',
      '├─ scripts/',
      '│  ├─ seed.js',
      '│  └─ generate-doc.js',
      '├─ test/',
      '│  ├─ errors.test.js',
      '│  └─ supplier-model.test.js',
      '└─ src/',
      '   ├─ app.js',
      '   ├─ config/db.js',
      '   ├─ controllers/',
      '   │  ├─ productController.js',
      '   │  ├─ categoryController.js',
      '   │  ├─ supplierController.js',
      '   │  └─ movementController.js',
      '   ├─ middleware/',
      '   │  ├─ activeTab.js',
      '   │  ├─ flash.js',
      '   │  └─ errors.js',
      '   ├─ models/',
      '   │  ├─ Product.js',
      '   │  ├─ Category.js',
      '   │  ├─ Supplier.js',
      '   │  └─ StockMovement.js',
      '   ├─ routes/',
      '   │  ├─ products.js',
      '   │  ├─ categories.js',
      '   │  ├─ suppliers.js',
      '   │  └─ movements.js',
      '   ├─ utils/',
      '   │  ├─ asyncHandler.js',
      '   │  ├─ httpError.js',
      '   │  ├─ pagination.js',
      '   │  ├─ format.js',
      '   │  └─ validators.js',
      '   └─ views/',
      '      ├─ layout.ejs',
      '      ├─ partials/',
      '      └─ pages/'
    ]),
    spacer(),
    heading('4.2 Responsabilidades de los archivos principales', 2),
    table(
      ['Archivo', 'Responsabilidad'],
      [
        ['server.js', 'Carga variables de entorno, conecta a MongoDB e inicia Express.'],
        ['src/app.js', 'Configura vistas, layout, middlewares, rutas y manejo de errores.'],
        ['src/config/db.js', 'Establece la conexion con MongoDB usando MONGODB_URI.'],
        ['src/models', 'Definen esquemas, validaciones, indices y relaciones.'],
        ['src/controllers', 'Implementan la logica de negocio de cada modulo.'],
        ['src/routes', 'Declaran las rutas HTTP y las conectan con los controladores.'],
        ['src/middleware', 'Calculan la pestana activa, exponen flash, normalizan errores y registran logs.'],
        ['src/utils', 'Utilidades compartidas: formato, paginacion, errores HTTP y validadores.'],
        ['src/views/layout.ejs', 'Estructura HTML unica compartida por todas las pestanas.'],
        ['src/views/partials', 'Bloques reutilizables: menu, cabecera, flash, tabla vacia, paginacion.'],
        ['public/js/app.js', 'Menu movil, cierre de mensajes, dialogo de confirmacion y ayuda de stock.'],
        ['scripts/seed.js', 'Carga categorias, proveedores, productos y movimientos de ejemplo.'],
        ['scripts/generate-doc.js', 'Genera el archivo docInven.docx con esta documentacion.'],
        ['test', 'Pruebas automatizadas con node:test para errores y modelo Supplier.']
      ],
      [30, 70]
    ),
    heading('4.3 Flujo de una peticion', 2),
    bullet('El navegador solicita una ruta, por ejemplo GET /productos.'),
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
      'LOCALE=es-CO'
    ]),
    spacer(),
    paragraph('3. Verificar que MongoDB este corriendo en el puerto 27017.'),
    paragraph('4. Cargar los datos de ejemplo (este comando elimina los datos existentes):'),
    ...codeBlock(['npm run seed']),
    spacer(),
    paragraph('5. Iniciar el servidor en modo desarrollo:'),
    ...codeBlock(['npm run dev']),
    spacer(),
    paragraph('6. Abrir http://localhost:3000 en el navegador. La raiz redirige a /productos.'),
    heading('5.2 Variables de entorno', 2),
    table(
      ['Variable', 'Valor por defecto', 'Descripcion'],
      [
        ['PORT', '3000', 'Puerto del servidor Express.'],
        ['MONGODB_URI', 'mongodb://127.0.0.1:27017/inventario', 'Cadena de conexion a MongoDB.'],
        ['SESSION_SECRET', 'inventario-secreto-local', 'Clave para firmar la cookie de sesion.'],
        ['CURRENCY', 'COP', 'Moneda usada para formatear precios.'],
        ['LOCALE', 'es-CO', 'Configuracion regional de numeros y fechas.']
      ],
      [25, 38, 37]
    ),
    heading('5.3 Comandos disponibles', 2),
    table(
      ['Comando', 'Accion'],
      [
        ['npm start', 'Inicia el servidor en modo produccion.'],
        ['npm run dev', 'Inicia el servidor con nodemon y recarga automatica.'],
        ['npm run seed', 'Elimina y vuelve a cargar los datos de ejemplo.'],
        ['npm run docs', 'Genera o actualiza docInven.docx.'],
        ['npm test', 'Ejecuta las pruebas automatizadas con el runner integrado de Node.js.']
      ],
      [30, 70]
    ),
    note('El comando npm run seed borra las colecciones de productos, categorias, proveedores y movimientos antes de insertar los datos de ejemplo. No ejecutarlo sobre una base con informacion real sin respaldo.'),

    heading('6. Modelo de datos', 1),
    paragraph(
      'La base de datos utilizada es inventario. Se compone de cuatro colecciones: categories, suppliers, products y stockmovements. Las relaciones se implementan con referencias ObjectId y populate de Mongoose.'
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
        ['sku', 'String', 'Codigo unico en mayusculas (obligatorio, indice unico).'],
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
    new Paragraph({ children: [new PageBreak()] }),

    heading('7. Rutas y funcionalidades', 1),
    paragraph(
      'Todas las rutas se renderizan del lado del servidor. Los formularios de edicion y eliminacion usan method-override con un campo oculto _method para enviar PUT y DELETE desde HTML.'
    ),
    table(
      ['Metodo', 'Ruta', 'Descripcion'],
      [
        ['GET', '/', 'Redirige a /productos.'],
        ['GET', '/productos', 'Listado con busqueda (q), filtro por categoria y paginacion.'],
        ['GET', '/productos/nuevo', 'Formulario de creacion de producto.'],
        ['POST', '/productos', 'Crea un producto y valida SKU, categoria y proveedor.'],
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
        ['q', '/productos, /categorias, /proveedores', 'Texto de busqueda por nombre, SKU, contacto o correo.'],
        ['categoria', '/productos', 'ObjectId de la categoria para filtrar.'],
        ['producto', '/movimientos', 'ObjectId del producto para filtrar el historial.'],
        ['tipo', '/movimientos', 'entrada, salida o ajuste.'],
        ['page', 'Todas las rutas de listado', 'Numero de pagina (por defecto 1).']
      ],
      [18, 42, 40]
    ),

    heading('8. Interfaz y navegacion por pestanas', 1),
    paragraph(
      'La interfaz usa un unico layout.ejs. Cada pestana es una ruta independiente que renderiza solo su contenido; el layout aporta el menu lateral, la barra superior, los mensajes flash, el dialogo de confirmacion y el pie. De esta forma no se duplica el HTML comun ni la logica de navegacion.'
    ),
    heading('8.1 Componentes reutilizables', 2),
    table(
      ['Partial', 'Funcion'],
      [
        ['head.ejs', 'Metadatos, CDN de Tailwind, fuente Inter y estilos del backdrop.'],
        ['sidebar.ejs', 'Menu de pestanas generado desde un arreglo y resaltado de la pestana activa.'],
        ['topbar.ejs', 'Barra superior con boton movil, titulo y accesos rapidos.'],
        ['flash.ejs', 'Mensajes de exito y error con cierre manual y automatico.'],
        ['page-header.ejs', 'Titulo, subtitulo y boton de accion principal de cada pestana.'],
        ['empty-state.ejs', 'Estado vacio reutilizable con accion sugerida.'],
        ['pagination.ejs', 'Navegacion entre paginas conservando los filtros.'],
        ['confirm-dialog.ejs', 'Dialogo nativo para confirmar eliminaciones.'],
        ['form-errors.ejs', 'Lista de errores de validacion del formulario.'],
        ['form-field.ejs', 'Campos de texto, numero, correo, textarea y select con estilos uniformes.']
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
    heading('10.1 Validaciones de productos', 2),
    bullet('Nombre obligatorio de hasta 120 caracteres.'),
    bullet('SKU obligatorio, unico, en mayusculas y de hasta 40 caracteres.'),
    bullet('Precio numerico mayor o igual a 0.'),
    bullet('Stock inicial entero mayor o igual a 0; en edicion el stock no se modifica.'),
    bullet('Stock minimo entero mayor o igual a 0.'),
    bullet('Categoria existente y proveedor valido si se selecciona.'),
    heading('10.2 Validaciones de categorias y proveedores', 2),
    bullet('Nombres unicos sin distinguir mayusculas y minusculas.'),
    bullet('Limites de longitud para nombre, descripcion, contacto, telefono, correo y direccion.'),
    bullet('Correo electronico con formato valido (validado en el esquema Supplier y en el controlador).'),
    bullet('No se elimina una categoria o proveedor con productos asociados.'),
    heading('10.3 Validaciones de movimientos', 2),
    bullet('Producto existente y tipo valido.'),
    bullet('Cantidad entera; mayor o igual a 1 para entrada y salida; mayor o igual a 0 para ajuste.'),
    bullet('Salida rechazada cuando el stock disponible es menor que la cantidad solicitada.'),
    bullet('Motivo opcional de hasta 200 caracteres.'),
    heading('10.4 Manejo de errores', 2),
    bullet('Los mensajes de exito y error se muestran con flash y desaparecen automaticamente a los 5 segundos.'),
    bullet('Los errores de validacion se muestran en el formulario sin perder los datos ingresados.'),
    bullet('Las rutas inexistentes renderizan una pagina 404 dentro del layout.'),
    bullet('Los errores de clave duplicada (codigo 11000) responden 409 con un mensaje que indica el campo repetido.'),
    bullet('Los errores de validacion de Mongoose responden 422 con la lista de mensajes; los CastError y el JSON mal formado responden 400; un cuerpo demasiado grande responde 413.'),
    bullet('Si la base de datos no esta disponible se responde 503 con un mensaje temporal, sin exponer detalles internos.'),
    bullet('Los errores internos renderizan una pagina 500; el detalle tecnico (stack) solo aparece fuera de produccion y unicamente para respuestas 5xx.'),
    bullet('El middleware de errores registra una sola linea para respuestas 4xx (sin stack) y guarda el stack completo en consola solo para errores 5xx.'),
    bullet('asyncHandler captura rechazos de promesas y los envia al middleware de errores.'),
    new Paragraph({ children: [new PageBreak()] }),

    heading('11. Manual de usuario', 1),
    heading('11.1 Gestion de productos', 2),
    bullet('Abrir la pestana Productos. La raiz del sitio redirige automaticamente a esta seccion.'),
    bullet('Pulsar Nuevo producto, completar nombre, SKU, categoria, precio, stock inicial y stock minimo.'),
    bullet('Opcionalmente seleccionar proveedor, agregar descripcion y marcar el producto como activo.'),
    bullet('Usar el buscador por nombre o SKU y el filtro por categoria para localizar productos.'),
    bullet('El badge de stock se muestra en rojo cuando el stock es menor o igual al minimo.'),
    bullet('Los botones de la fila permiten registrar un movimiento, editar o eliminar el producto.'),
    bullet('En edicion el stock aparece deshabilitado; se modifica unicamente desde Movimientos.'),
    heading('11.2 Gestion de categorias', 2),
    bullet('Abrir la pestana Categorias y pulsar Nueva categoria.'),
    bullet('Ingresar un nombre unico y una descripcion opcional.'),
    bullet('La columna Productos indica cuantos productos pertenecen a la categoria.'),
    bullet('Para eliminar una categoria primero se deben reasignar o eliminar sus productos.'),
    heading('11.3 Gestion de proveedores', 2),
    bullet('Abrir la pestana Proveedores y pulsar Nuevo proveedor.'),
    bullet('Registrar nombre, persona de contacto, telefono, correo y direccion.'),
    bullet('La columna Productos muestra cuantos productos estan asociados al proveedor.'),
    bullet('Para eliminar un proveedor primero se deben reasignar sus productos.'),
    heading('11.4 Registro de movimientos', 2),
    bullet('Abrir la pestana Movimientos y pulsar Registrar movimiento.'),
    bullet('Seleccionar el producto; el formulario muestra el stock actual.'),
    bullet('Elegir el tipo: entrada suma, salida descuenta y ajuste fija el stock final.'),
    bullet('Indicar la cantidad y, opcionalmente, el motivo.'),
    bullet('Al guardar, el stock del producto se actualiza y el movimiento aparece en el historial.'),
    bullet('Usar los filtros por producto y tipo para consultar movimientos anteriores.'),
    heading('11.5 Lectura del historial', 2),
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
    bullet('Autenticacion con sesiones y roles (administrador y vendedor).'),
    bullet('Dashboard con indicadores: total de productos, valor del inventario y alertas de stock bajo.'),
    bullet('Exportacion de productos y movimientos a CSV o PDF.'),
    bullet('Codigos de barras y escaneo para agilizar entradas y salidas.'),
    bullet('Ordenes de compra y recepcion de mercancia por proveedor.'),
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
        ['Duplicate key error', 'SKU o nombre repetido.', 'Usar un valor unico; el formulario lo valida.'],
        ['Stock insuficiente', 'La salida supera el stock disponible.', 'Reducir la cantidad o registrar primero una entrada.'],
        ['No se puede eliminar una categoria o proveedor', 'Tiene productos asociados.', 'Reasignar o eliminar los productos primero.'],
        ['Los estilos no se aplican', 'CDN bloqueado o sin internet.', 'Verificar la conexion o compilar Tailwind localmente.'],
        ['Los mensajes flash no aparecen', 'Sesion o cookies deshabilitadas.', 'Revisar la configuracion del navegador y SESSION_SECRET.'],
        ['Error 500 inesperado', 'Fallo en la logica o en la base de datos.', 'Revisar la consola del servidor y la pagina de detalle.'],
        ['El seed borro informacion', 'npm run seed elimina las colecciones.', 'Restaurar el ultimo respaldo con mongorestore.']
      ],
      [30, 32, 38]
    ),

    heading('14. Glosario', 1),
    table(
      ['Termino', 'Definicion'],
      [
        ['Inventario', 'Conjunto de productos disponibles y su cantidad en existencia.'],
        ['SKU', 'Codigo unico que identifica un producto dentro del catalogo.'],
        ['Stock', 'Cantidad disponible de un producto.'],
        ['Stock minimo', 'Umbral a partir del cual se muestra una alerta de reposicion.'],
        ['Entrada', 'Movimiento que aumenta el stock.'],
        ['Salida', 'Movimiento que reduce el stock.'],
        ['Ajuste', 'Movimiento que fija el stock a un valor absoluto.'],
        ['CRUD', 'Operaciones de crear, leer, actualizar y eliminar.'],
        ['MVC', 'Patron de arquitectura Modelo-Vista-Controlador.'],
        ['EJS', 'Motor de plantillas que genera HTML en el servidor.'],
        ['CDN', 'Red de entrega de contenido usada para cargar Tailwind.'],
        ['ObjectId', 'Tipo de identificador unico de MongoDB.']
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
