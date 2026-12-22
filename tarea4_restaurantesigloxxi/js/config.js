// Configuración general del módulo Restaurante Siglo XXI.

export const CLAVE = 'sigloXXI_v1';                 // Datos del negocio (LocalStorage).
export const CLAVE_SESION = 'sigloXXI_sesion';      // Contexto de la pestaña (sessionStorage).
export const CLAVE_CARRITO = 'sigloXXI_carrito';
export const PORTAL_URL = '../index.html';

export const DIAS_POR_VENCER = 3;
export const REFRESCO_MS = 15000;

export const PERFILES = Object.freeze({
  administrador: 'Administrador',
  garzon: 'Garzón',
  cocina: 'Cocina',
  bodega: 'Bodega',
  finanzas: 'Finanzas'
});

// RN-01: perfiles habilitados por función. El cliente opera solo desde su mesa.
export const PERMISOS = Object.freeze({
  panel: ['administrador'],
  recursos: ['administrador'],
  compras: ['administrador'],
  usuarios: ['administrador'],
  salon: ['administrador', 'garzon'],
  cocina: ['administrador', 'cocina'],
  bodega: ['administrador', 'bodega'],
  finanzas: ['administrador', 'finanzas'],
  mesa: ['cliente']
});

export const CATEGORIAS = Object.freeze(['Entrada', 'Fondo', 'Postre', 'Bebida']);
export const ESTACIONES = Object.freeze({ caliente: 'Caliente', fria: 'Fría' });
export const UNIDADES = Object.freeze({ g: 'gramos (g)', ml: 'mililitros (ml)', u: 'unidades (u)' });
export const MEDIOS_PAGO = Object.freeze({ efectivo: 'Efectivo', debito: 'Débito', credito: 'Crédito', transferencia: 'Transferencia' });

export const ESTADOS_LINEA = Object.freeze({
  pendiente: 'Pendiente', preparacion: 'En preparación', listo: 'Listo', entregado: 'Entregado', pagado: 'Pagado'
});
export const ESTADOS_COMPRA = Object.freeze({
  solicitada: 'Solicitada', confirmada: 'Confirmada', parcial: 'Recepcionada parcialmente', recepcionada: 'Recepcionada', cancelada: 'Cancelada'
});
