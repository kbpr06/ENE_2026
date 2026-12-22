// Pedidos, cocina, entrega y pago (RF-04 a RF-06; RN-05 a RN-11, RN-14).
import { ESTACIONES, MEDIOS_PAGO } from '../config.js';
import { transaccion, nuevoId, siguiente } from '../core/almacen.js';
import { entero, hoyISO } from '../core/formato.js';
import { ErrorRegla, ErrorValidacion } from '../core/errores.js';
import { exigir } from './acceso.js';
import { descontar, faltantes, textoFaltantes } from './inventario.js';

// ---------- Consultas ----------
export const cuentaAbierta = (e, mesaId) => e.cuentas.find((c) => c.mesaId === mesaId && c.estado !== 'pagada') ?? null;
export const pedidosDe = (e, cuentaId) => e.pedidos.filter((p) => p.cuentaId === cuentaId);
export const totalPedido = (p) => p.lineas.reduce((t, l) => t + l.precio * l.cantidad, 0);
export const consumo = (e, cuentaId) => pedidosDe(e, cuentaId).reduce((t, p) => t + totalPedido(p), 0);

/** RN-09: el estado general se deriva de las líneas. */
export function estadoPedido(p) {
  const todos = (...estados) => p.lineas.every((l) => estados.includes(l.estado));
  if (todos('pendiente')) return 'pendiente';
  if (todos('entregado')) return 'entregado';
  if (todos('listo', 'entregado')) return 'listo';
  return 'preparacion';
}

export const pedidosActivos = (e) => e.pedidos.filter((p) => estadoPedido(p) !== 'entregado');

/** Situación de cada mesa activa para el salón y el panel. */
export function mesas(e) {
  return e.mesas.filter((m) => m.activo).map((mesa) => {
    const cuenta = cuentaAbierta(e, mesa.id);
    const pedidos = cuenta ? pedidosDe(e, cuenta.id) : [];
    return {
      mesa, cuenta, pedidos, consumo: cuenta ? consumo(e, cuenta.id) : 0,
      estado: !cuenta ? 'disponible' : cuenta.estado === 'solicitada' ? 'cuenta' : 'ocupada',
      listas: pedidos.flatMap((p) => p.lineas).filter((l) => l.estado === 'listo').length,
      cobrable: pedidos.length > 0 && pedidos.every((p) => estadoPedido(p) === 'entregado')
    };
  });
}

const minutosLinea = (l) => l.minutos * l.cantidad;

/**
 * RN-07 y RN-08: cola FIFO de una estación. La línea en preparación va primero; el estimado de cada línea
 * suma el tiempo restante de la que está en curso y la duración de las anteriores.
 */
export function cola(e, estacion, ahora = new Date()) {
  const lineas = e.pedidos.flatMap((pedido) => pedido.lineas
    .filter((l) => l.estacion === estacion && ['pendiente', 'preparacion'].includes(l.estado))
    .map((linea) => ({ linea, pedido })));
  lineas.sort((a, b) => (b.linea.estado === 'preparacion') - (a.linea.estado === 'preparacion')
    || a.pedido.fecha.localeCompare(b.pedido.fecha) || a.linea.orden - b.linea.orden);
  const ocupada = lineas[0]?.linea.estado === 'preparacion';
  let acumulado = 0;
  let habilitada = false;
  return lineas.map((x) => {
    const enCurso = x.linea.estado === 'preparacion';
    const transcurrido = enCurso ? (ahora - new Date(x.linea.inicio)) / 60000 : 0;
    acumulado += Math.max(0, minutosLinea(x.linea) - Math.max(0, transcurrido));
    const faltan = enCurso ? [] : faltantes(e, [x.linea], hoyISO(ahora));
    // Primera línea disponible: la más antigua cuyos insumos alcanzan. Las bloqueadas conservan su lugar.
    const iniciable = !ocupada && !enCurso && !habilitada && !faltan.length;
    if (iniciable) habilitada = true;
    return { ...x, minutos: Math.ceil(acumulado), faltan, iniciable };
  });
}

/** Minutos estimados por línea pendiente o en preparación. */
export function estimaciones(e, ahora = new Date()) {
  return new Map(Object.keys(ESTACIONES).flatMap((s) => cola(e, s, ahora).map((x) => [x.linea.id, x.minutos])));
}

/** El pedido demora lo que su línea más lenta, porque las estaciones avanzan en paralelo. */
export function tiempoPedido(pedido, estimados) {
  return Math.max(0, ...pedido.lineas.map((l) => estimados.get(l.id) ?? 0));
}

// ---------- Avisos (RN-10) ----------
export const avisosPendientes = (e, destinatario) => e.avisos.filter((a) => a.destinatario === destinatario && !a.leido);

function avisar(e, ahora, aviso) {
  const repetido = e.avisos.some((a) => !a.leido && a.tipo === aviso.tipo && a.cuentaId === aviso.cuentaId
    && a.pedidoId === (aviso.pedidoId ?? null) && a.lineaId === (aviso.lineaId ?? null));
  if (!repetido) e.avisos.push({ id: nuevoId(e, 'avisos'), pedidoId: null, lineaId: null, ...aviso, fecha: ahora.toISOString(), leido: false });
}

const atender = (e, filtro) => e.avisos.filter(filtro).forEach((a) => { a.leido = true; });

export function atenderAviso(id) {
  transaccion((e) => {
    const aviso = e.avisos.find((a) => a.id === id);
    exigir(e, aviso?.destinatario === 'bodega' ? 'bodega' : 'salon');
    atender(e, (a) => a.id === id);
  });
}

// ---------- Cliente ----------
/** Confirma el carrito { platoId: cantidad } de la mesa del dispositivo. */
export function confirmarPedido(carrito, ahora = new Date()) {
  return transaccion((e) => {
    const { mesaId, nombre } = exigir(e, 'mesa');
    const items = Object.entries(carrito).filter(([, n]) => n > 0);
    if (!items.length) throw new ErrorRegla('Agregue al menos un plato a su pedido.');
    let cuenta = cuentaAbierta(e, mesaId);
    if (cuenta?.estado === 'solicitada') throw new ErrorRegla('La cuenta ya fue solicitada: no es posible agregar pedidos.');
    const lineas = items.map(([platoId, cantidad]) => {
      const plato = e.platos.find((p) => p.id === platoId);
      if (!plato?.activo) throw new ErrorRegla(`${plato?.nombre ?? 'Un plato'} ya no está disponible. Quítelo del pedido.`);
      if (!Number.isInteger(cantidad)) throw new ErrorRegla('La cantidad solicitada no es válida.');
      return { platoId, nombre: plato.nombre, cantidad, precio: plato.precio, receta: structuredClone(plato.receta), estacion: plato.estacion, minutos: plato.minutos };
    });
    const faltan = faltantes(e, lineas, hoyISO(ahora));
    if (faltan.length) throw new ErrorRegla(`No hay ingredientes suficientes para este pedido: falta ${faltan.map((f) => f.insumo.nombre.toLowerCase()).join(', ')}. Reduzca las cantidades o elija otro plato.`);
    const marca = ahora.toISOString();
    if (!cuenta) {
      cuenta = { id: nuevoId(e, 'cuentas'), mesaId, apertura: marca, solicitud: null, cierre: null, estado: 'abierta', pagoId: null };
      e.cuentas.push(cuenta);
    }
    const id = nuevoId(e, 'pedidos');
    const pedido = {
      id, numero: e.secuencias.pedidos, cuentaId: cuenta.id, mesaId, fecha: marca,
      lineas: lineas.map((l) => {
        const orden = siguiente(e, 'lineas');
        return { id: `LIN-${String(orden).padStart(4, '0')}`, orden, ...l, estado: 'pendiente', inicio: null, listo: null, entrega: null };
      })
    };
    e.pedidos.push(pedido);
    avisar(e, ahora, { destinatario: 'garzon', tipo: 'pedido', cuentaId: cuenta.id, pedidoId: id, texto: `Pedido N° ${pedido.numero} · ${nombre}` });
    return pedido;
  });
}

export function pedirCuenta(ahora = new Date()) {
  transaccion((e) => {
    const { mesaId, nombre } = exigir(e, 'mesa');
    const cuenta = cuentaAbierta(e, mesaId);
    if (!cuenta) throw new ErrorRegla('La mesa no tiene consumos registrados.');
    if (cuenta.estado === 'solicitada') throw new ErrorRegla('La cuenta ya fue solicitada.');
    cuenta.estado = 'solicitada';
    cuenta.solicitud = ahora.toISOString();
    avisar(e, ahora, { destinatario: 'garzon', tipo: 'cuenta', cuentaId: cuenta.id, texto: `${nombre} solicita la cuenta` });
  });
}

// ---------- Cocina ----------
function buscarLinea(e, id) {
  for (const pedido of e.pedidos) {
    const linea = pedido.lineas.find((l) => l.id === id);
    if (linea) return { pedido, linea, mesa: e.mesas.find((m) => m.id === pedido.mesaId) };
  }
  throw new ErrorRegla('La línea del pedido no existe.');
}

/** RN-14: descuenta la receta una sola vez, al comenzar. Si no alcanza, no descuenta nada y avisa al personal. */
export function iniciarPreparacion(lineaId, ahora = new Date()) {
  const motivo = transaccion((e) => {
    const quien = exigir(e, 'cocina');
    const { pedido, linea, mesa } = buscarLinea(e, lineaId);
    if (linea.estado !== 'pendiente') throw new ErrorRegla('Esta línea ya comenzó su preparación.');
    const fila = cola(e, linea.estacion, ahora);
    if (fila[0].linea.estado === 'preparacion') throw new ErrorRegla(`La estación ${ESTACIONES[linea.estacion].toLowerCase()} ya tiene una preparación en curso.`);
    const turno = fila.find((x) => x.linea.id === lineaId);
    if (turno.faltan.length) {
      const detalle = textoFaltantes(turno.faltan);
      avisar(e, ahora, { destinatario: 'bodega', tipo: 'insumos', cuentaId: pedido.cuentaId, pedidoId: pedido.id, lineaId, texto: `Pedido N° ${pedido.numero}, ${linea.nombre}: falta ${detalle}` });
      return `Insumos insuficientes: ${detalle}. Se avisó a bodega.`;
    }
    if (!turno.iniciable) throw new ErrorRegla('Hay solicitudes anteriores en esta estación. Respete el orden de llegada.');
    descontar(e, quien, [linea], { motivo: `Preparación de ${linea.cantidad} × ${linea.nombre} · Pedido N° ${pedido.numero} · ${mesa.nombre}`, retira: quien.nombre, origen: { tipo: 'receta', id: linea.id } }, ahora);
    linea.estado = 'preparacion';
    linea.inicio = ahora.toISOString();
    atender(e, (a) => a.tipo === 'insumos' && a.lineaId === lineaId);
    return null;
  });
  if (motivo) throw new ErrorRegla(motivo);
}

export function marcarListo(lineaId, ahora = new Date()) {
  transaccion((e) => {
    exigir(e, 'cocina');
    const { pedido, linea, mesa } = buscarLinea(e, lineaId);
    if (linea.estado !== 'preparacion') throw new ErrorRegla('Solo se puede marcar lista una línea en preparación.');
    linea.estado = 'listo';
    linea.listo = ahora.toISOString();
    avisar(e, ahora, { destinatario: 'garzon', tipo: 'listo', cuentaId: pedido.cuentaId, pedidoId: pedido.id, lineaId, texto: `${linea.cantidad} × ${linea.nombre} · ${mesa.nombre}` });
  });
}

// ---------- Garzón ----------
export function confirmarEntrega(lineaId, ahora = new Date()) {
  transaccion((e) => {
    exigir(e, 'salon');
    const { pedido, linea } = buscarLinea(e, lineaId);
    if (linea.estado !== 'listo') throw new ErrorRegla('Solo se pueden entregar platos listos.');
    linea.estado = 'entregado';
    linea.entrega = ahora.toISOString();
    atender(e, (a) => a.lineaId === lineaId || (a.tipo === 'pedido' && a.pedidoId === pedido.id));
  });
}

/** RN-11: un único pago por cuenta, con consumo y propina diferenciados. Libera la mesa. */
export function registrarPago(cuentaId, d, ahora = new Date()) {
  return transaccion((e) => {
    const quien = exigir(e, 'salon');
    const cuenta = e.cuentas.find((c) => c.id === cuentaId);
    if (!cuenta) throw new ErrorRegla('La cuenta no existe.');
    if (cuenta.estado === 'pagada') throw new ErrorRegla('Esta cuenta ya fue pagada.');
    const pedidos = pedidosDe(e, cuentaId);
    if (!pedidos.length || !pedidos.every((p) => estadoPedido(p) === 'entregado')) throw new ErrorRegla('Entregue todos los platos antes de cobrar.');
    const campos = {};
    const propina = String(d.propina ?? '').trim() === '' ? 0 : entero(d.propina);
    if (!Object.hasOwn(MEDIOS_PAGO, d.medio)) campos.medio = 'Seleccione un medio de pago.';
    if (!(propina >= 0)) campos.propina = 'Ingrese un monto entero igual o mayor que cero.';
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    const marca = ahora.toISOString();
    const pago = { id: nuevoId(e, 'pagos'), cuentaId, fecha: marca, consumo: consumo(e, cuentaId), propina, medio: d.medio, responsableId: quien.id, responsable: quien.nombre };
    e.pagos.push(pago);
    Object.assign(cuenta, { estado: 'pagada', cierre: marca, pagoId: pago.id });
    atender(e, (a) => a.cuentaId === cuentaId);
    return pago;
  });
}

/** Porciones que aún admite el carrito para un plato, según existencias. */
export function admiteOtra(e, carrito, platoId) {
  const lineas = Object.entries({ ...carrito, [platoId]: (carrito[platoId] ?? 0) + 1 })
    .map(([id, cantidad]) => ({ receta: e.platos.find((p) => p.id === id)?.receta ?? [], cantidad }));
  return !faltantes(e, lineas).length;
}

