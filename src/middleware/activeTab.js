const icon = (paths) =>
  `<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true">${paths}</svg>`;

const tabs = [
  {
    key: 'productos',
    label: 'Productos',
    href: '/productos',
    description: 'Catalogo y stock',
    icon: icon(
      '<path stroke-linecap="round" stroke-linejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />'
    )
  },
  {
    key: 'categorias',
    label: 'Categorias',
    href: '/categorias',
    description: 'Agrupacion de productos',
    icon: icon(
      '<path stroke-linecap="round" stroke-linejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" /><path stroke-linecap="round" stroke-linejoin="round" d="M6 6h.008v.008H6V6z" />'
    )
  },
  {
    key: 'proveedores',
    label: 'Proveedores',
    href: '/proveedores',
    description: 'Contactos comerciales',
    icon: icon(
      '<path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />'
    )
  },
  {
    key: 'movimientos',
    label: 'Movimientos',
    href: '/movimientos',
    description: 'Entradas y salidas',
    icon: icon(
      '<path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />'
    )
  }
];

function activeTab(req, res, next) {
  const current = req.path;
  const active = tabs.find((tab) => current === tab.href || current.startsWith(`${tab.href}/`));

  res.locals.tabs = tabs;
  res.locals.activeTab = active ? active.key : '';
  res.locals.currentPath = current;
  next();
}

module.exports = activeTab;
