// Solicitudes de abastecimiento, confirmación, recepción y pago (RF-08, RN-16 a RN-19).
import { transaccion, nuevoId } from '../core/almacen.js';
import { diaDe, entero, esFecha, hoyISO } from '../core/formato.js';
import { ErrorRegla, ErrorValidacion } from '../core/errores.js';
import { exigir } from './acceso.js';
import { crearLote, registrarMovimiento } from './inventario.js';

export const importe = (compra) => Math.round(compra.lineas.reduce((t, l) => t + (l.confirmada ?? 0) * (l.costo ?? 0), 0));
export const pendientesRecepcion = (e) => e.compras.filter((c) => ['confirmada', 'parcial'].includes(c.estado));
export const pendientesPago = (e) => e.compras.filter((c) => ['confirmada', 'parcial', 'recepcionada'].includes(c.estado) && !c.fechaPago);

function buscar(e, id) {
  const compra = e.compras.find((c) => c.id === id);
  if (!compra) throw new ErrorRegla('La solicitud no existe.');
  return compra;
}

export function crearSolicitud(d, ahora = new Date()) {
  return transaccion((e) => {
    const quien = exigir(e, 'compras');
    const campos = {};
    const proveedor = e.proveedores.find((p) => p.id === d.proveedorId && p.activo);
    const lineas = (d.lineas ?? []).map((l) => ({ insumo: e.insumos.find((i) => i.id === l.insumoId && i.activo), solicitada: entero(l.cantidad) }));
    if (!proveedor) campos.proveedorId = 'Seleccione un proveedor.';
    if (!lineas.length) campos.lineas = 'Agregue al menos un insumo.';
    else if (lineas.some((l) => !l.insumo)) campos.lineas = 'Seleccione un insumo en cada línea.';
    else if (lineas.some((l) => !(l.solicitada > 0))) campos.lineas = 'Cada cantidad debe ser un número entero mayor que cero.';
    else if (new Set(lineas.map((l) => l.insumo.id)).size !== lineas.length) campos.lineas = 'No repita insumos en la solicitud.';
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    const { id: proveedorId, activo, ...destinatario } = proveedor;
    const compra = {
      id: nuevoId(e, 'compras'), proveedorId, destinatario, fecha: ahora.toISOString(), estado: 'solicitada', responsable: quien.nombre,
      fechaConfirmacion: null, fechaPago: null, egresoId: null,
      lineas: lineas.map((l) => ({ insumoId: l.insumo.id, nombre: l.insumo.nombre, unidad: l.insumo.unidad, solicitada: l.solicitada, confirmada: null, recibida: 0, costo: null }))
    };
    e.compras.push(compra);
    return compra.id;
  });
}

/** Registra lo efectivamente adquirido: { insumoId: { cantidad, costo } }. */
export function confirmarCompra(id, d, ahora = new Date()) {
  transaccion((e) => {
    exigir(e, 'compras');
    const compra = buscar(e, id);
    if (compra.estado !== 'solicitada') throw new ErrorRegla('Solo se pueden confirmar solicitudes pendientes.');
    const campos = {};
    const nuevas = compra.lineas.map((l) => {
      const n = entero(d[l.insumoId]?.cantidad);
      const costo = Number(String(d[l.insumoId]?.costo ?? '').replace(',', '.') || NaN);
      if (!(n >= 0 && n <= l.solicitada)) campos[`cantidad-${l.insumoId}`] = `Ingrese entre 0 y ${l.solicitada}.`;
      if (n > 0 && !(costo > 0 && Number.isFinite(costo))) campos[`costo-${l.insumoId}`] = 'Ingrese un costo mayor que cero.';
      return { confirmada: n, costo: n > 0 ? costo : 0 };
    });
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    if (nuevas.every((n) => n.confirmada === 0)) throw new ErrorRegla('No hay cantidades adquiridas. Si no hubo compra, utilice «Cancelar» en la solicitud.');
    compra.lineas.forEach((l, i) => Object.assign(l, nuevas[i]));
    compra.estado = 'confirmada';
    compra.fechaConfirmacion = ahora.toISOString();
  });
}

export function cancelarSolicitud(id) {
  transaccion((e) => {
    exigir(e, 'compras');
    const compra = buscar(e, id);
    if (compra.estado !== 'solicitada') throw new ErrorRegla('Solo se pueden cancelar solicitudes sin adquisición confirmada.');
    compra.estado = 'cancelada';
  });
}

/** RN-18: recepción total o en partes, con un lote nuevo por insumo: { insumoId: { cantidad, vencimiento } }. */
export function recepcionar(id, d, ahora = new Date()) {
  transaccion((e) => {
    const quien = exigir(e, 'bodega');
    const compra = buscar(e, id);
    if (!['confirmada', 'parcial'].includes(compra.estado)) throw new ErrorRegla('Esta solicitud no admite recepción.');
    const campos = {};
    const recibe = [];
    for (const l of compra.lineas) {
      const saldo = l.confirmada - l.recibida;
      if (!saldo) continue;
      const texto = String(d[l.insumoId]?.cantidad ?? '').trim();
      const n = texto === '' ? 0 : entero(texto);
      const vencimiento = d[l.insumoId]?.vencimiento;
      if (!(n >= 0 && n <= saldo)) campos[`cantidad-${l.insumoId}`] = `Ingrese entre 0 y ${saldo}.`;
      else if (n > 0) {
        if (!esFecha(vencimiento) || vencimiento < hoyISO(ahora)) campos[`vencimiento-${l.insumoId}`] = 'Ingrese una fecha vigente.';
        recibe.push({ l, n, vencimiento });
      }
    }
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    if (!recibe.length) throw new ErrorRegla('Ingrese al menos una cantidad recibida.');
    for (const { l, n, vencimiento } of recibe) {
      const lote = crearLote(e, { insumoId: l.insumoId, vencimiento, compraId: id, fecha: ahora });
      registrarMovimiento(e, quien, { lote, tipo: 'entrada', cantidad: n, motivo: `Recepción de compra ${id}`, origen: { tipo: 'compra', id }, fecha: ahora });
      l.recibida += n;
    }
    compra.estado = compra.lineas.every((l) => l.recibida === l.confirmada) ? 'recepcionada' : 'parcial';
  });
}

/** RN-19: el egreso se genera una sola vez, al marcar la compra como pagada. */
export function pagarCompra(id, fecha, ahora = new Date()) {
  transaccion((e) => {
    const quien = exigir(e, 'finanzas');
    if (!id) throw new ErrorValidacion({ compraId: 'Seleccione una compra.' });
    const compra = buscar(e, id);
    if (compra.fechaPago) throw new ErrorRegla('Esta compra ya fue registrada como pagada.');
    if (!compra.fechaConfirmacion) throw new ErrorRegla('Solo se pueden pagar compras confirmadas.');
    if (!esFecha(fecha) || fecha > hoyISO(ahora)) throw new ErrorValidacion({ fecha: 'Ingrese una fecha válida, no futura.' });
    if (fecha < diaDe(compra.fecha)) throw new ErrorValidacion({ fecha: 'La fecha no puede ser anterior a la solicitud.' });
    const egreso = { id: nuevoId(e, 'egresos'), concepto: `Compra ${id} · ${compra.destinatario.nombre}`, monto: importe(compra), fecha, responsableId: quien.id, responsable: quien.nombre, compraId: id };
    e.egresos.push(egreso);
    Object.assign(compra, { fechaPago: fecha, egresoId: egreso.id });
  });
}
