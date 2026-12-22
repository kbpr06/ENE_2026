// Pantallas del informe técnico (R-01 a R-10) y función requerida para cada una.
import { puede } from './servicios/acceso.js';
import acceso from './vistas/acceso.js';
import panel from './vistas/panel.js';
import recursos from './vistas/recursos.js';
import compras from './vistas/compras.js';
import mesa from './vistas/mesa.js';
import cocina from './vistas/cocina.js';
import garzon from './vistas/garzon.js';
import bodega from './vistas/bodega.js';
import finanzas from './vistas/finanzas.js';
import usuarios from './vistas/usuarios.js';

export const RUTAS = {
  acceso: { titulo: 'Acceso', vista: acceso },                       // R-01
  panel: { titulo: 'Panel', vista: panel, funcion: 'panel' },        // R-02
  recursos: { titulo: 'Recursos', vista: recursos, funcion: 'recursos' }, // R-03
  compras: { titulo: 'Compras', vista: compras, funcion: 'compras' },     // R-04
  mesa: { titulo: 'Carta', vista: mesa, funcion: 'mesa' },           // R-05
  cocina: { titulo: 'Cocina', vista: cocina, funcion: 'cocina' },    // R-06
  garzon: { titulo: 'Salón', vista: garzon, funcion: 'salon' },      // R-07
  bodega: { titulo: 'Bodega', vista: bodega, funcion: 'bodega' },    // R-08
  finanzas: { titulo: 'Finanzas', vista: finanzas, funcion: 'finanzas' }, // R-09
  usuarios: { titulo: 'Usuarios', vista: usuarios, funcion: 'usuarios' }  // R-10
};

export const INICIO = { administrador: 'panel', cliente: 'mesa', garzon: 'garzon', cocina: 'cocina', bodega: 'bodega', finanzas: 'finanzas' };
export const puedeVer = (perfil, ruta) => Boolean(RUTAS[ruta]?.funcion) && puede(perfil, RUTAS[ruta].funcion);
