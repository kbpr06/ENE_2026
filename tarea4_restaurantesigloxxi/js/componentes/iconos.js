// Iconografía vectorial propia, sin bibliotecas externas.
const TRAZOS = {
  panel: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  recursos: '<path d="M4 7h16M4 12h16M4 17h10"/><circle cx="18" cy="17" r="2"/>',
  compras: '<path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/>',
  salon: '<path d="M7 10h10M12 10v8M9.5 18h5M3 7v11M3 13h3.5v5M21 7v11M21 13h-3.5v5"/>',
  cocina: '<path d="M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 12h2M20 12h2M9 4c-1 1.5 1 2.5 0 4M14 4c-1 1.5 1 2.5 0 4"/>',
  bodega: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',
  finanzas: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.8 3 5.5"/>',
  ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.5-1.2 1-1.2 1.9M12 17v.01"/>',
  volver: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  salir: '<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  editar: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alerta: '<path d="M12 4L2.5 20h19zM12 10v4M12 17v.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  imprimir: '<path d="M7 8V4h10v4M7 17H4V9h16v8h-3M7 14h10v6H7z"/>',
  cuenta: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  mesa: '<path d="M3 9h18M6 9v11M18 9v11"/>',
  caliente: '<path d="M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 1.5 2C11 9 10.5 6 12 3z"/>',
  fria: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  llave: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  propina: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.3-2.5-1.3-1.4 0-2.4.7-2.4 1.8 0 2.6 5 1.3 5 4 0 1.2-1.1 1.9-2.6 1.9-1.2 0-2.3-.5-2.7-1.5M12 6.5v11"/>',
  baja: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
  prohibido: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>'
};

export const icono = (nombre, clase = '') => `<svg class="icono ${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${TRAZOS[nombre] ?? ''}</svg>`;

/** Isotipo: olla de greda humeante dentro de un sello. */
export const isotipo = (tam = 40) => `<svg width="${tam}" height="${tam}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="31" fill="#783C27"/><circle cx="32" cy="32" r="27" fill="none" stroke="#C18B52" stroke-width="1.5"/>
  <g fill="none" stroke="#C18B52" stroke-width="2.6" stroke-linecap="round"><path d="M25 24c-3-3.5 3-5.5 0-9.5M32 24c-3-3.5 3-5.5 0-9.5M39 24c-3-3.5 3-5.5 0-9.5"/></g>
  <path d="M15 31h34v4c0 8-6 13-13 13h-8c-7 0-13-5-13-13z" fill="#F7F3EA"/><path d="M11 32.5h42" stroke="#F7F3EA" stroke-width="4" stroke-linecap="round"/>
  <path d="M21 39h22" stroke="#C18B52" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 4"/></svg>`;
