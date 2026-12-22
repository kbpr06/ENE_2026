// Existencias por lote, movimientos y reposición (RF-07, RN-12 a RN-15).
import { DIAS_POR_VENCER } from '../config.js';
import { transaccion, nuevoId } from '../core/almacen.js';
import { cantidad as fmt, entero, esFecha, fecha as fmtFecha, hoyISO, limpiar, sumarDias } from '../core/formato.js';
import { ErrorRegla, ErrorValidacion } from '../core/errores.js';
import { exigir } from './acceso.js';

const suma = (lotes) => lotes.reduce((t, l) => t + l.saldo, 0);
export const lotesDe = (e, insumoId) => e.lotes.filter((l) => l.insumoId === insumoId && l.saldo > 0).sort(fefo);

/** RN-13: vencimiento más próximo primero; ante igual fecha, el lote recibido antes. */
function fefo(a, b) {
  return a.vencimiento.localeCompare(b.vencimiento) || a.recepcion.localeCompare(b.recepcion) || a.id.localeCompare(b.id);
}

export const estaVencido = (lote, hoy = hoyISO()) => lote.vencimiento < hoy;
const vigentes = (e, insumoId, hoy) => lotesDe(e, insumoId).filter((l) => !estaVencido(l, hoy));
export const stockUtilizable = (e, insumoId, hoy = hoyISO()) => suma(vigentes(e, insumoId, hoy));
export const stockTotal = (e, insumoId) => suma(lotesDe(e, insumoId));

/** Ficha de existencias por insumo activo o con saldo. */
export function inventario(e, hoy = hoyISO()) {
  const limite = sumarDias(hoy, DIAS_POR_VENCER);
  return e.insumos.filter((i) => i.activo || stockTotal(e, i.id) > 0).map((insumo) => {
    const lotes = lotesDe(e, insumo.id);
    const vigente = lotes.filter((l) => !estaVencido(l, hoy));
    const utilizable = suma(vigente);
    return {
      insumo, lotes, utilizable, total: suma(lotes),
      proximo: vigente[0]?.vencimiento ?? null,
      bajo: insumo.activo && utilizable <= insumo.minimo,
      porVencer: vigente.filter((l) => l.vencimiento <= limite).length,
      vencidos: lotes.length - vigente.length,
      propuesta: 2 * insumo.minimo - utilizable // RN-15: reponer hasta el doble del mínimo.
    };
  });
}

/** Insumos con stock utilizable igual o inferior al mínimo, con la cantidad propuesta. */
export function sugerencias(e, hoy = hoyISO()) {
  return inventario(e, hoy).filter((f) => f.bajo && f.propuesta > 0).map((f) => ({
    ...f, enCurso: e.compras.filter((c) => ['solicitada', 'confirmada', 'parcial'].includes(c.estado) && c.lineas.some((l) => l.insumoId === f.insumo.id)).map((c) => c.id)
  }));
}

export function registrarMovimiento(e, responsable, { lote, tipo, cantidad, motivo, origen, retira = null, autoriza = null, fecha = new Date() }) {
  if (lote.saldo + cantidad < 0) throw new ErrorRegla('El movimiento dejaría existencias negativas.');
  lote.saldo += cantidad;
  e.movimientos.push({
    id: nuevoId(e, 'movimientos'), loteId: lote.id, insumoId: lote.insumoId, tipo, cantidad, motivo, retira, autoriza,
    fecha: fecha.toISOString(), responsableId: responsable.id, responsable: responsable.nombre, origen
  });
}

export function crearLote(e, { insumoId, vencimiento, compraId = null, fecha = new Date() }) {
  const lote = { id: nuevoId(e, 'lotes'), insumoId, recepcion: fecha.toISOString(), vencimiento, saldo: 0, compraId };
  e.lotes.push(lote);
  return lote;
}

/** Suma los insumos de varias líneas { receta, cantidad }. */
export function requerimientos(lineas) {
  const total = new Map();
  for (const l of lineas) for (const r of l.receta) total.set(r.insumoId, (total.get(r.insumoId) ?? 0) + r.cantidad * l.cantidad);
  return total;
}

/** Insumos insuficientes para las líneas indicadas; arreglo vacío si alcanzan. */
export function faltantes(e, lineas, hoy = hoyISO()) {
  return [...requerimientos(lineas)].map(([insumoId, necesario]) => ({ insumoId, necesario, disponible: stockUtilizable(e, insumoId, hoy) }))
    .filter((f) => f.disponible < f.necesario)
    .map((f) => ({ ...f, insumo: e.insumos.find((i) => i.id === f.insumoId) }));
}

export const textoFaltantes = (lista) => lista.map((f) => `${f.insumo.nombre} (requiere ${fmt(f.necesario, f.insumo.unidad)}, disponible ${fmt(f.disponible, f.insumo.unidad)})`).join('; ');

/** Descuenta por FEFO solo lotes vigentes. Verifica todo antes de modificar. */
export function descontar(e, responsable, lineas, datos, ahora = new Date()) {
  const hoy = hoyISO(ahora);
  const faltan = faltantes(e, lineas, hoy);
  if (faltan.length) throw new ErrorRegla(`Insumos insuficientes: ${textoFaltantes(faltan)}.`);
  for (const [insumoId, necesario] of requerimientos(lineas)) {
    let pendiente = necesario;
    for (const lote of vigentes(e, insumoId, hoy)) {
      const usar = Math.min(lote.saldo, pendiente);
      registrarMovimiento(e, responsable, { lote, cantidad: -usar, tipo: 'salida', fecha: ahora, ...datos });
      pendiente -= usar;
      if (!pendiente) break;
    }
  }
}

/** Entrada o salida manual registrada por bodega. */
export function movimientoManual(d) {
  return transaccion((e) => {
    const quien = exigir(e, 'bodega');
    const campos = {};
    const insumo = e.insumos.find((i) => i.id === d.insumoId);
    const n = entero(d.cantidad);
    const motivo = limpiar(d.motivo);
    const retira = limpiar(d.retira);
    if (!['entrada', 'salida'].includes(d.tipo)) throw new ErrorRegla('Seleccione el tipo de movimiento.');
    if (!insumo) campos.insumoId = 'Seleccione un insumo.';
    if (!(n > 0)) campos.cantidad = 'Ingrese un número entero mayor que cero.';
    if (motivo.length < 3) campos.motivo = 'Indique el motivo.';
    if (d.tipo === 'entrada' && (!esFecha(d.vencimiento) || d.vencimiento < hoyISO())) campos.vencimiento = 'Ingrese una fecha de vencimiento vigente.';
    if (d.tipo === 'salida') {
      if (retira.length < 3) campos.retira = 'Identifique a quien retira el producto.';
      if (insumo && n > 0 && n > stockUtilizable(e, insumo.id)) campos.cantidad = `Solo hay ${fmt(stockUtilizable(e, insumo.id), insumo.unidad)} utilizables.`;
    }
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    const origen = { tipo: 'manual', id: null };
    if (d.tipo === 'entrada') {
      registrarMovimiento(e, quien, { lote: crearLote(e, { insumoId: insumo.id, vencimiento: d.vencimiento }), tipo: 'entrada', cantidad: n, motivo, origen });
    } else {
      descontar(e, quien, [{ receta: [{ insumoId: insumo.id, cantidad: n }], cantidad: 1 }], { motivo, retira, origen });
    }
  });
}

const buscarLote = (e, id) => {
  const lote = e.lotes.find((l) => l.id === id);
  if (!lote) throw new ErrorRegla('El lote no existe.');
  return lote;
};

/** Baja del saldo completo de un lote vencido, registrada como salida. */
export function bajaPorVencimiento(loteId) {
  transaccion((e) => {
    const quien = exigir(e, 'bodega');
    const lote = buscarLote(e, loteId);
    if (!estaVencido(lote) || lote.saldo === 0) throw new ErrorRegla('Solo se pueden dar de baja lotes vencidos con saldo.');
    registrarMovimiento(e, quien, { lote, tipo: 'salida', cantidad: -lote.saldo, motivo: 'Baja por vencimiento', retira: quien.nombre, origen: { tipo: 'vencimiento', id: null } });
  });
}

/** Ajuste autorizado del saldo contado o de la fecha de vencimiento de un lote. */
export function ajustarLote(loteId, d) {
  transaccion((e) => {
    const quien = exigir(e, 'bodega');
    const lote = buscarLote(e, loteId);
    const campos = {};
    const saldo = entero(d.saldo);
    const motivo = limpiar(d.motivo);
    const autoriza = e.usuarios.find((u) => u.id === d.autorizaId && u.activo && u.perfil === 'administrador');
    if (!(saldo >= 0)) campos.saldo = 'Ingrese un número entero igual o mayor que cero.';
    if (!esFecha(d.vencimiento)) campos.vencimiento = 'Ingrese una fecha válida.';
    if (motivo.length < 3) campos.motivo = 'Indique el motivo del ajuste.';
    if (!autoriza) campos.autorizaId = 'Seleccione al administrador que autoriza.';
    if (!Object.keys(campos).length && saldo === lote.saldo && d.vencimiento === lote.vencimiento) campos.saldo = 'No hay cambios que registrar.';
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    const cambioFecha = d.vencimiento === lote.vencimiento ? '' : ` (vencimiento: ${fmtFecha(lote.vencimiento)} → ${fmtFecha(d.vencimiento)})`;
    lote.vencimiento = d.vencimiento;
    registrarMovimiento(e, quien, { lote, tipo: 'ajuste', cantidad: saldo - lote.saldo, motivo: motivo + cambioFecha, autoriza: autoriza.nombre, origen: { tipo: 'ajuste', id: null } });
  });
}
