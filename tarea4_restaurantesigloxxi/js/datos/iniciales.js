// Datos iniciales de demostración definidos en el informe técnico. Todos los datos son ficticios.
import { estadoVacio, existe, guardar, nuevoId } from '../core/almacen.js';
import { hashPassword } from '../core/hash.js';
import { hoyISO, sumarDias } from '../core/formato.js';

// [nombre, unidad, existencia, mínimo, días hasta el vencimiento]
const INSUMOS = [
  ['Papa', 'g', 5000, 1000, 15], ['Zanahoria', 'g', 3000, 500, 14], ['Cebolla', 'g', 4000, 800, 15],
  ['Tomate', 'g', 2500, 500, 8], ['Cilantro', 'g', 200, 50, 7], ['Pollo', 'g', 5000, 1000, 7],
  ['Arroz', 'g', 4000, 1000, 180], ['Aceite', 'ml', 3000, 500, 150], ['Choclo', 'g', 4000, 800, 10],
  ['Carne molida', 'g', 4000, 800, 7], ['Leche', 'ml', 5000, 1000, 10], ['Huevo', 'u', 40, 10, 15],
  ['Vacuno', 'g', 4000, 800, 8], ['Zapallo', 'g', 3000, 500, 12], ['Pasta', 'g', 3000, 600, 180],
  ['Salsa de tomate', 'g', 2500, 500, 120], ['Azúcar', 'g', 2000, 400, 180], ['Limón', 'g', 2500, 500, 14],
  ['Agua', 'ml', 15000, 3000, 60], ['Sal', 'g', 1000, 200, 180]
];

const PLATOS = [
  ['Sopa de verduras', 'Entrada', 3500, 8, 'caliente', 'sopa-de-verduras', 'Verduras de la estación en caldo casero.', { Papa: 100, Zanahoria: 60, Cebolla: 30, Agua: 250, Sal: 2 }],
  ['Ensalada chilena', 'Entrada', 3200, 5, 'fria', 'ensalada-chilena', 'Tomate, cebolla en pluma y cilantro fresco.', { Tomate: 150, Cebolla: 40, Cilantro: 5, Aceite: 10, Sal: 2 }],
  ['Pollo con arroz', 'Fondo', 7900, 15, 'caliente', 'pollo-con-arroz', 'Pollo dorado con arroz graneado.', { Pollo: 180, Arroz: 100, Aceite: 10, Sal: 2 }],
  ['Pastel de choclo', 'Fondo', 8900, 20, 'caliente', 'pastel-de-choclo', 'Pino de carne y choclo gratinado en greda.', { Choclo: 200, 'Carne molida': 100, Cebolla: 50, Leche: 50, Huevo: 1 }],
  ['Cazuela de vacuno', 'Fondo', 8500, 18, 'caliente', 'cazuela-de-vacuno', 'Vacuno, papa, zapallo y zanahoria en su caldo.', { Vacuno: 160, Papa: 150, Zapallo: 80, Zanahoria: 40, Agua: 300, Sal: 2 }],
  ['Tallarines boloñesa', 'Fondo', 7500, 12, 'caliente', 'tallarines-bolonesa', 'Pasta con salsa de tomate y carne.', { Pasta: 120, 'Carne molida': 100, 'Salsa de tomate': 100, Aceite: 10 }],
  ['Flan casero', 'Postre', 2800, 4, 'fria', 'flan-casero', 'Flan de leche con caramelo de la casa.', { Leche: 150, Huevo: 1, 'Azúcar': 20 }],
  ['Limonada', 'Bebida', 2500, 3, 'fria', 'limonada', 'Limón recién exprimido, servida fría.', { 'Limón': 80, Agua: 300, 'Azúcar': 15 }]
];

const PROVEEDORES = [
  ['Huerta del Sur', 'Verduras y frutas', 'Huerta del Sur Demostración SpA', '76.000.001-9', 'Contacto Huerta', '+56 2 0000 0001', 'pedidos@huertadelsur.example', 'Camino Ficticio 101'],
  ['Abastos Cordillera', 'Carnes y aves', 'Abastos Cordillera Demostración Ltda.', '76.000.002-7', 'Contacto Abastos', '+56 2 0000 0002', 'pedidos@abastoscordillera.example', 'Avenida Ficticia 202'],
  ['Distribuidora Los Robles', 'Lácteos y huevos', 'Los Robles Demostración SpA', '76.000.003-5', 'Contacto Los Robles', '+56 2 0000 0003', 'pedidos@losrobles.example', 'Pasaje Ficticio 303'],
  ['Mercado Central Insumos', 'Abarrotes y otros insumos', 'Mercado Insumos Demostración Ltda.', '76.000.004-3', 'Contacto Mercado', '+56 2 0000 0004', 'pedidos@mercadoinsumos.example', 'Calle Ficticia 404']
];

export const CLAVE_DEMO = 'demo123';
export const CUENTAS_DEMO = [
  ['Administración Demo', 'admin', 'administrador'], ['Garzón Demo', 'garzon', 'garzon'], ['Cocina Demo', 'cocina', 'cocina'],
  ['Bodega Demo', 'bodega', 'bodega'], ['Finanzas Demo', 'finanzas', 'finanzas']
];

/** Inicializa una sola vez: nunca reemplaza información guardada. */
export async function inicializar(ahora = new Date()) {
  if (existe()) return false;
  const claves = await Promise.all(CUENTAS_DEMO.map(() => hashPassword(CLAVE_DEMO)));
  if (existe()) return false; // Otra pestaña pudo inicializar mientras se calculaban las claves.
  const e = estadoVacio();
  const marca = ahora.toISOString();
  const hoy = hoyISO(ahora);

  CUENTAS_DEMO.forEach(([nombre, usuario, perfil], i) =>
    e.usuarios.push({ id: nuevoId(e, 'usuarios'), nombre, usuario, credencial: claves[i], perfil, activo: true }));
  for (let i = 1; i <= 4; i++) e.mesas.push({ id: nuevoId(e, 'mesas'), nombre: `Mesa ${i}`, activo: true });

  const porNombre = {};
  for (const [nombre, unidad, existencia, minimo, dias] of INSUMOS) {
    const insumo = { id: nuevoId(e, 'insumos'), nombre, unidad, minimo, activo: true };
    const lote = { id: nuevoId(e, 'lotes'), insumoId: insumo.id, recepcion: marca, vencimiento: sumarDias(hoy, dias), saldo: existencia, compraId: null };
    porNombre[nombre] = insumo.id;
    e.insumos.push(insumo);
    e.lotes.push(lote);
    e.movimientos.push({
      id: nuevoId(e, 'movimientos'), loteId: lote.id, insumoId: insumo.id, tipo: 'entrada', cantidad: existencia, fecha: marca,
      motivo: 'Carga inicial de demostración', responsableId: null, responsable: 'Sistema', retira: null, origen: { tipo: 'inicial', id: null }
    });
  }
  for (const [nombre, categoria, precio, minutos, estacion, imagen, descripcion, receta] of PLATOS) {
    e.platos.push({
      id: nuevoId(e, 'platos'), nombre, categoria, precio, minutos, estacion, imagen, descripcion, activo: true,
      receta: Object.entries(receta).map(([n, c]) => ({ insumoId: porNombre[n], cantidad: c }))
    });
  }
  for (const [nombre, categoria, razonSocial, rut, contacto, telefono, correo, direccion] of PROVEEDORES) {
    e.proveedores.push({ id: nuevoId(e, 'proveedores'), nombre, categoria, razonSocial, rut, contacto, telefono, correo, direccion, activo: true });
  }
  guardar(e);
  return true;
}
