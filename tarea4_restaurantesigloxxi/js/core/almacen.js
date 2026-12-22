// Persistencia centralizada: único módulo que accede a LocalStorage.
// Cada operación lee el estado vigente, lo modifica y lo guarda completo; si algo falla, no se guarda nada.
import { CLAVE } from '../config.js';
import { ErrorDatos, ErrorRegla } from './errores.js';

export const COLECCIONES = ['usuarios', 'mesas', 'platos', 'insumos', 'lotes', 'movimientos', 'proveedores',
  'compras', 'cuentas', 'pedidos', 'pagos', 'egresos', 'avisos'];

const PREFIJOS = {
  usuarios: 'USR', mesas: 'MES', platos: 'PLA', insumos: 'INS', lotes: 'LOT', movimientos: 'MOV', proveedores: 'PRV',
  compras: 'SC', cuentas: 'CTA', pedidos: 'PED', lineas: 'LIN', pagos: 'PAG', egresos: 'EGR', avisos: 'AVI'
};

export function estadoVacio() {
  return { version: 1, secuencias: {}, ...Object.fromEntries(COLECCIONES.map((c) => [c, []])) };
}

export function siguiente(estado, coleccion) {
  const n = (estado.secuencias[coleccion] ?? 0) + 1;
  estado.secuencias[coleccion] = n;
  return n;
}

/** Identificador único y legible (RN-03), por ejemplo SC-0001. */
export function nuevoId(estado, coleccion) {
  return `${PREFIJOS[coleccion]}-${String(siguiente(estado, coleccion)).padStart(4, '0')}`;
}

export function existe() { return globalThis.localStorage.getItem(CLAVE) !== null; }

export function leer() {
  let estado;
  try {
    estado = JSON.parse(globalThis.localStorage.getItem(CLAVE));
  } catch (causa) {
    throw new ErrorDatos('Los datos almacenados del restaurante no son válidos.', causa);
  }
  if (!estado || typeof estado.secuencias !== 'object' || COLECCIONES.some((c) => !Array.isArray(estado[c]))) {
    throw new ErrorDatos('Los datos almacenados del restaurante tienen un formato inesperado.');
  }
  return estado;
}

export function guardar(estado) {
  verificar(estado);
  try {
    globalThis.localStorage.setItem(CLAVE, JSON.stringify(estado));
  } catch (causa) {
    throw new ErrorDatos('No fue posible guardar la información en este navegador.', causa);
  }
}

/** Ejecuta una operación lógica completa. La función recibe el estado y puede modificarlo. */
export function transaccion(fn) {
  const estado = leer();
  const resultado = fn(estado);
  guardar(estado);
  return resultado;
}

const sinRepetir = (lista) => new Set(lista).size === lista.length;

/** Última barrera antes de guardar: referencias, cantidades y unicidad. */
function verificar(e) {
  const ids = Object.fromEntries(COLECCIONES.map((c) => [c, new Set(e[c].map((x) => x.id))]));
  const exigir = (condicion, detalle) => { if (!condicion) throw new ErrorRegla(`Operación rechazada: ${detalle}.`); };
  for (const c of COLECCIONES) exigir(ids[c].size === e[c].length, `identificador repetido en ${c}`);
  exigir(sinRepetir(e.usuarios.map((u) => u.usuario)), 'nombre de usuario repetido');
  exigir(e.lotes.every((l) => ids.insumos.has(l.insumoId) && Number.isInteger(l.saldo) && l.saldo >= 0), 'saldo de lote no válido');
  exigir(e.movimientos.every((m) => ids.lotes.has(m.loteId)), 'movimiento sin lote');
  exigir(e.platos.every((p) => p.receta.every((r) => ids.insumos.has(r.insumoId) && r.cantidad > 0)), 'receta no válida');
  exigir(e.cuentas.every((c) => ids.mesas.has(c.mesaId)), 'cuenta sin mesa');
  exigir(sinRepetir(e.cuentas.filter((c) => c.estado !== 'pagada').map((c) => c.mesaId)), 'más de una cuenta abierta por mesa');
  exigir(e.pedidos.every((p) => ids.cuentas.has(p.cuentaId) && p.lineas.every((l) => l.cantidad > 0)), 'pedido no válido');
  exigir(sinRepetir(e.pagos.map((p) => p.cuentaId)), 'pago duplicado');
  exigir(sinRepetir(e.egresos.filter((g) => g.compraId).map((g) => g.compraId)), 'egreso duplicado para una compra');
  exigir(e.compras.every((c) => ids.proveedores.has(c.proveedorId) && c.lineas.every((l) =>
    l.solicitada > 0 && l.recibida >= 0 && (l.confirmada ?? 0) <= l.solicitada && l.recibida <= (l.confirmada ?? 0))), 'cantidades de compra no válidas');
}
