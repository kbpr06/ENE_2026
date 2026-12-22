// Ingresos, egresos, propinas y resultado interno (RF-09, RN-19, RN-20).
import { MEDIOS_PAGO } from '../config.js';
import { transaccion, nuevoId } from '../core/almacen.js';
import { diaDe, entero, esFecha, hoyISO, limpiar } from '../core/formato.js';
import { ErrorValidacion } from '../core/errores.js';
import { exigir } from './acceso.js';

/** Resumen de un período: día (AAAA-MM-DD) o mes (AAAA-MM). Los ingresos se derivan de los pagos. */
export function resumen(e, periodo) {
  const ingresos = e.pagos.map((p) => {
    const cuenta = e.cuentas.find((c) => c.id === p.cuentaId);
    return { id: p.id, tipo: 'ingreso', fecha: diaDe(p.fecha), orden: p.fecha, concepto: `Consumo ${e.mesas.find((m) => m.id === cuenta.mesaId).nombre} · ${cuenta.id}`, medio: MEDIOS_PAGO[p.medio], monto: p.consumo, propina: p.propina, responsable: p.responsable };
  });
  const egresos = e.egresos.map((g) => ({ id: g.id, tipo: 'egreso', fecha: g.fecha, orden: g.fecha, concepto: g.concepto, medio: null, monto: g.monto, propina: null, responsable: g.responsable }));
  const movimientos = [...ingresos, ...egresos].filter((m) => m.fecha.startsWith(periodo))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.orden.localeCompare(a.orden) || b.id.localeCompare(a.id));
  const total = (tipo, campo) => movimientos.filter((m) => m.tipo === tipo).reduce((t, m) => t + m[campo], 0);
  const totalIngresos = total('ingreso', 'monto');
  const totalEgresos = total('egreso', 'monto');
  return { movimientos, ingresos: totalIngresos, egresos: totalEgresos, resultado: totalIngresos - totalEgresos, propinas: total('ingreso', 'propina') };
}

export function registrarEgreso(d, ahora = new Date()) {
  transaccion((e) => {
    const quien = exigir(e, 'finanzas');
    const campos = {};
    const concepto = limpiar(d.concepto);
    const monto = entero(d.monto);
    if (concepto.length < 3) campos.concepto = 'Indique el concepto del egreso.';
    if (!(monto > 0)) campos.monto = 'Ingrese un monto entero mayor que cero.';
    if (!esFecha(d.fecha) || d.fecha > hoyISO(ahora)) campos.fecha = 'Ingrese una fecha válida, no futura.';
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    e.egresos.push({ id: nuevoId(e, 'egresos'), concepto, monto, fecha: d.fecha, responsableId: quien.id, responsable: quien.nombre, compraId: null });
  });
}
