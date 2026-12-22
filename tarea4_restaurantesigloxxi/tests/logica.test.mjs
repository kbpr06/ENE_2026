// Pruebas de la lógica de negocio según los escenarios de validación del informe técnico.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import './preparacion.mjs';
import { CLAVE } from '../js/config.js';
import { leer, transaccion } from '../js/core/almacen.js';
import { hoyISO, rutValido, sumarDias } from '../js/core/formato.js';
import { inicializar } from '../js/datos/iniciales.js';
import { actor, ingresar, ingresarMesa, salir } from '../js/servicios/acceso.js';
import { guardarUsuario, cambiarEstadoUsuario } from '../js/servicios/usuarios.js';
import { guardarRecurso, cambiarEstadoRecurso, guardarReceta } from '../js/servicios/recursos.js';
import { ajustarLote, bajaPorVencimiento, inventario, movimientoManual, stockTotal, stockUtilizable, sugerencias } from '../js/servicios/inventario.js';
import { atenderAviso, avisosPendientes, cola, confirmarEntrega, confirmarPedido, consumo, cuentaAbierta, estadoPedido, estimaciones, iniciarPreparacion, marcarListo, mesas, pedirCuenta, registrarPago, tiempoPedido } from '../js/servicios/pedidos.js';
import { cancelarSolicitud, confirmarCompra, crearSolicitud, importe, pagarCompra, recepcionar } from '../js/servicios/compras.js';
import { registrarEgreso, resumen } from '../js/servicios/finanzas.js';
import { ErrorDatos, ErrorRegla, ErrorValidacion } from '../js/core/errores.js';

const HOY = hoyISO();
const mesa = (n) => ingresarMesa(`MES-000${n}`);
const como = (u) => ingresar(u, 'demo123');
const id = (col, nombre) => leer()[col].find((x) => x.nombre === nombre).id;
const plato = (n) => id('platos', n);
const insumo = (n) => id('insumos', n);
const stock = (n) => stockUtilizable(leer(), insumo(n));
const en = (min) => new Date(Date.now() + min * 60000);
const campo = (nombre) => (err) => err instanceof ErrorValidacion && nombre in err.campos;
const fijarStock = (n, saldo) => transaccion((e) => { e.lotes.find((l) => l.insumoId === e.insumos.find((i) => i.nombre === n).id).saldo = saldo; });

async function atenderMesa(n, carrito) {
  mesa(n);
  const p = confirmarPedido(carrito);
  await como('cocina');
  for (const l of p.lineas) { iniciarPreparacion(l.id); marcarListo(l.id); }
  await como('garzon');
  for (const l of p.lineas) confirmarEntrega(l.id);
  return p;
}

beforeEach(async () => { localStorage.clear(); sessionStorage.clear(); await inicializar(); });

test('Datos iniciales: 4 mesas, 8 platos, 20 insumos, 4 proveedores, 5 cuentas y sin operaciones abiertas', async () => {
  const e = leer();
  assert.deepEqual([e.mesas, e.platos, e.insumos, e.proveedores, e.usuarios, e.lotes].map((x) => x.length), [4, 8, 20, 4, 5, 20]);
  assert.deepEqual([e.pedidos, e.pagos, e.compras, e.cuentas, e.egresos].map((x) => x.length), [0, 0, 0, 0, 0]);
  assert.ok(e.proveedores.every((p) => rutValido(p.rut)), 'RUT ficticios con dígito verificador válido');
  assert.ok(e.lotes.every((l) => l.vencimiento >= sumarDias(HOY, 7) && l.vencimiento <= sumarDias(HOY, 180)));
  assert.equal(sugerencias(e).length, 0);
  mesa(1); confirmarPedido({ [plato('Limonada')]: 1 });
  assert.equal(await inicializar(), false);
  assert.equal(leer().pedidos.length, 1);
});

test('Datos dañados: se informa el error sin reiniciar', () => {
  localStorage.setItem(CLAVE, '{dañado');
  assert.throws(leer, ErrorDatos);
  localStorage.setItem(CLAVE, '{"usuarios":[]}');
  assert.throws(leer, ErrorDatos);
});

test('Acceso: credenciales, cuenta inactiva y permisos validados en cada acción', async () => {
  await assert.rejects(ingresar('', ''), campo('usuario'));
  await assert.rejects(ingresar('admin', 'otra'), ErrorRegla);
  await como('cocina');
  assert.equal(actor().perfil, 'cocina');
  for (const accion of [() => registrarEgreso({}), () => crearSolicitud({}), () => movimientoManual({}), () => guardarRecurso('mesas', { nombre: 'Mesa 9' }), () => confirmarPedido({ x: 1 }), () => registrarPago('CTA-0001', {})]) assert.throws(accion, /permiso/);
  await assert.rejects(guardarUsuario({}), /permiso/);
  salir();
  assert.equal(actor(), null);
  assert.throws(() => pedirCuenta(), /sesión/);
});

test('Usuarios: crear, editar, duplicados, desactivar y último administrador', async () => {
  await como('admin');
  const nuevo = { nombre: 'Persona Ficticia', usuario: 'Persona', clave: 'prueba1', perfil: 'garzon' };
  const uid = await guardarUsuario(nuevo);
  await assert.rejects(guardarUsuario({ ...nuevo, usuario: 'PERSONA' }), campo('usuario'));
  await assert.rejects(guardarUsuario({ ...nuevo, usuario: 'otra', clave: '' }), campo('clave'));
  await guardarUsuario({ ...nuevo, perfil: 'cocina', clave: 'cambio1' }, uid);
  cambiarEstadoUsuario(uid, false);
  assert.ok(leer().usuarios.some((u) => u.id === uid), 'la cuenta se conserva');
  await assert.rejects(ingresar('persona', 'cambio1'), /inactiva/);
  cambiarEstadoUsuario(uid, true);
  assert.throws(() => cambiarEstadoUsuario('USR-0001', false), /último administrador/);
  await assert.rejects(guardarUsuario({ nombre: 'Administración', usuario: 'admin', perfil: 'garzon' }, 'USR-0001'), campo('perfil'));
  await ingresar('persona', 'cambio1');
  assert.equal(actor().perfil, 'cocina');
  transaccion((e) => { e.usuarios.find((u) => u.id === uid).activo = false; });
  assert.equal(actor(), null, 'la sesión de una cuenta desactivada se invalida');
});

test('Recursos: validaciones, unicidad y restricciones de desactivación', async () => {
  await como('admin');
  const base = { nombre: 'Consomé', categoria: 'Entrada', estacion: 'caliente', precio: '3000', minutos: '6', descripcion: 'Caldo', receta: [{ insumoId: insumo('Agua'), cantidad: '200' }] };
  assert.throws(() => guardarRecurso('platos', { ...base, receta: [] }), campo('receta'));
  assert.throws(() => guardarRecurso('platos', { ...base, precio: '-1' }), campo('precio'));
  assert.throws(() => guardarRecurso('platos', { ...base, nombre: 'limonáda ' }), campo('nombre'));
  assert.match(guardarRecurso('platos', base), /^PLA-0009$/);
  assert.throws(() => cambiarEstadoRecurso('insumos', insumo('Agua'), false), /platos activos/);
  assert.throws(() => guardarRecurso('insumos', { nombre: 'Agua', unidad: 'g', minimo: '1' }, insumo('Agua')), campo('unidad'));
  assert.throws(() => guardarRecurso('proveedores', { nombre: 'X demo', rut: '76.000.001-1' }), campo('rut'));
  guardarRecurso('mesas', { nombre: 'Mesa 5' });
  mesa(1); confirmarPedido({ [plato('Limonada')]: 1 });
  await como('admin');
  assert.throws(() => cambiarEstadoRecurso('mesas', 'MES-0001', false), /cuenta abierta/);
  cambiarEstadoRecurso('mesas', 'MES-0002', false);
  assert.throws(() => mesa(2), ErrorRegla);
});

test('Pedido: cuenta única por mesa, precio conservado y suma de ingredientes', async () => {
  mesa(1);
  const p1 = confirmarPedido({ [plato('Limonada')]: 2, [plato('Flan casero')]: 1 });
  const p2 = confirmarPedido({ [plato('Sopa de verduras')]: 1 });
  assert.equal(p1.cuentaId, p2.cuentaId);
  assert.equal(stock('Limón'), 2500, 'confirmar no reserva ni descuenta');
  await como('admin');
  const l = leer().platos.find((x) => x.nombre === 'Limonada');
  guardarRecurso('platos', { ...l, precio: '9900', minutos: '30' }, l.id);
  assert.equal(consumo(leer(), p1.cuentaId), 2 * 2500 + 2800 + 3500);
  fijarStock('Huevo', 1);
  mesa(2);
  assert.throws(() => confirmarPedido({ [plato('Flan casero')]: 1, [plato('Pastel de choclo')]: 1 }), /huevo/);
  assert.equal(cuentaAbierta(leer(), 'MES-0002'), null, 'un pedido rechazado no abre cuenta');
  assert.throws(() => confirmarPedido({}), ErrorRegla);
});

test('Cocina: FIFO por estación, estaciones paralelas y estimación de tiempos', async () => {
  const t0 = new Date();
  mesa(1);
  const a = confirmarPedido({ [plato('Pollo con arroz')]: 2, [plato('Limonada')]: 1 }, t0);
  mesa(2);
  const b = confirmarPedido({ [plato('Sopa de verduras')]: 1 }, new Date(+t0 + 1000));
  let e = leer();
  assert.deepEqual(cola(e, 'caliente', t0).map((x) => [x.pedido.numero, x.minutos, x.iniciable]), [[1, 30, true], [2, 38, false]]);
  assert.equal(tiempoPedido(a, estimaciones(e, t0)), 30, 'máximo entre estaciones, no suma');
  await como('cocina');
  assert.throws(() => iniciarPreparacion(b.lineas[0].id), /orden de llegada/);
  const pollo = a.lineas.find((l) => l.estacion === 'caliente');
  const limonada = a.lineas.find((l) => l.estacion === 'fria');
  iniciarPreparacion(pollo.id, t0);
  iniciarPreparacion(limonada.id, t0);
  assert.throws(() => iniciarPreparacion(b.lineas[0].id, t0), /en curso/);
  e = leer();
  const mas10 = new Date(+t0 + 600000);
  assert.deepEqual(cola(e, 'caliente', mas10).map((x) => x.minutos), [20, 28]);
  assert.equal(estadoPedido(e.pedidos[0]), 'preparacion');
  assert.equal(cola(leer(), 'caliente', new Date(+t0 + 9e6))[0].linea.estado, 'preparacion', 'el contador no marca listo automáticamente');
  marcarListo(pollo.id); marcarListo(limonada.id);
  assert.equal(estadoPedido(leer().pedidos[0]), 'listo');
  assert.throws(() => marcarListo(pollo.id), ErrorRegla);
});

test('Inventario: descuento exacto, FEFO, lotes vencidos excluidos y sin doble descuento', async () => {
  transaccion((e) => {
    const limon = e.lotes.find((l) => l.insumoId === e.insumos.find((i) => i.nombre === 'Limón').id);
    limon.saldo = 100;
    e.lotes.push({ ...limon, id: 'LOT-9001', vencimiento: sumarDias(HOY, 2), saldo: 50 }, { ...limon, id: 'LOT-9002', vencimiento: sumarDias(HOY, -1), saldo: 500 });
  });
  assert.equal(stock('Limón'), 150);
  assert.equal(stockTotal(leer(), insumo('Limón')), 650);
  mesa(1);
  const p = confirmarPedido({ [plato('Limonada')]: 1 });
  await como('cocina');
  iniciarPreparacion(p.lineas[0].id);
  assert.throws(() => iniciarPreparacion(p.lineas[0].id), /ya comenzó/);
  const e = leer();
  const saldo = (x) => e.lotes.find((l) => l.id === x).saldo;
  assert.deepEqual([saldo('LOT-9001'), saldo('LOT-9002'), stock('Limón')], [0, 500, 70]);
  assert.equal(stock('Agua'), 14700);
  assert.equal(stock('Azúcar'), 1985);
  const movs = e.movimientos.filter((m) => m.origen.id === p.lineas[0].id);
  assert.deepEqual(movs.map((m) => m.cantidad), [-50, -30, -300, -15]);
  assert.ok(movs.every((m) => m.responsable === 'Cocina Demo' && m.motivo && m.fecha));
});

test('Insumos insuficientes al iniciar: no descuenta parcialmente, avisa una vez y permite la siguiente disponible', async () => {
  mesa(1); const a = confirmarPedido({ [plato('Limonada')]: 1 });
  mesa(2); const b = confirmarPedido({ [plato('Ensalada chilena')]: 1 });
  fijarStock('Azúcar', 5);
  await como('cocina');
  for (let i = 0; i < 2; i++) assert.throws(() => iniciarPreparacion(a.lineas[0].id), /insuficientes/);
  assert.equal(stock('Limón'), 2500);
  assert.equal(avisosPendientes(leer(), 'bodega').length, 1);
  iniciarPreparacion(b.lineas[0].id);
  marcarListo(b.lineas[0].id);
  fijarStock('Azúcar', 100);
  iniciarPreparacion(a.lineas[0].id);
  assert.equal(avisosPendientes(leer(), 'bodega').length, 0);
});

test('Avisos al garzón: pedido nuevo, plato listo y cuenta, sin duplicados', async () => {
  mesa(3);
  const p = confirmarPedido({ [plato('Limonada')]: 1 });
  pedirCuenta();
  assert.throws(() => pedirCuenta(), /ya fue solicitada/);
  assert.throws(() => confirmarPedido({ [plato('Limonada')]: 1 }), /no es posible agregar/);
  await como('cocina');
  iniciarPreparacion(p.lineas[0].id); marcarListo(p.lineas[0].id);
  assert.deepEqual(avisosPendientes(leer(), 'garzon').map((a) => a.tipo), ['pedido', 'cuenta', 'listo']);
  await como('garzon');
  atenderAviso(avisosPendientes(leer(), 'garzon')[0].id);
  confirmarEntrega(p.lineas[0].id);
  assert.deepEqual(avisosPendientes(leer(), 'garzon').map((a) => a.tipo), ['cuenta']);
});

test('Entrega y pago: exige entrega total, separa propina, libera la mesa y evita duplicados', async () => {
  mesa(1);
  const pendiente = confirmarPedido({ [plato('Flan casero')]: 1 });
  await como('garzon');
  assert.throws(() => registrarPago(pendiente.cuentaId, { medio: 'debito' }), /Entregue todos/);
  assert.throws(() => confirmarEntrega(pendiente.lineas[0].id), /platos listos/);
  const p = await atenderMesa(2, { [plato('Limonada')]: 2 }).catch((err) => err);
  assert.match(p.message, /orden de llegada/);
  await como('cocina'); iniciarPreparacion(pendiente.lineas[0].id); marcarListo(pendiente.lineas[0].id);
  await como('garzon'); confirmarEntrega(pendiente.lineas[0].id);
  assert.throws(() => registrarPago(pendiente.cuentaId, { medio: 'cheque' }), campo('medio'));
  assert.throws(() => registrarPago(pendiente.cuentaId, { medio: 'debito', propina: '-5' }), campo('propina'));
  const pago = registrarPago(pendiente.cuentaId, { medio: 'debito', propina: '300' });
  assert.deepEqual([pago.consumo, pago.propina], [2800, 300]);
  assert.throws(() => registrarPago(pendiente.cuentaId, { medio: 'debito' }), /ya fue pagada/);
  assert.equal(mesas(leer())[0].estado, 'disponible');
  assert.equal(leer().pagos.length, 1);
  mesa(1);
  assert.notEqual(confirmarPedido({ [plato('Limonada')]: 1 }).cuentaId, pendiente.cuentaId, 'se abre una cuenta nueva');
});

test('Compras: sugerencia, confirmación parcial, recepción en partes, lotes y egreso único', async () => {
  fijarStock('Papa', 700);
  assert.deepEqual(sugerencias(leer()).map((s) => [s.insumo.nombre, s.propuesta]), [['Papa', 1300]]);
  await como('admin');
  const [papa, tomate] = [insumo('Papa'), insumo('Tomate')];
  assert.throws(() => crearSolicitud({ proveedorId: 'PRV-0001', lineas: [{ insumoId: papa, cantidad: '1' }, { insumoId: papa, cantidad: '2' }] }), campo('lineas'));
  const sc = crearSolicitud({ proveedorId: 'PRV-0001', lineas: [{ insumoId: papa, cantidad: '1300' }, { insumoId: tomate, cantidad: '500' }] });
  assert.equal(sc, 'SC-0001');
  assert.deepEqual(sugerencias(leer())[0].enCurso, [sc]);
  assert.throws(() => recepcionar(sc, {}), /no admite/);
  assert.throws(() => pagarCompra(sc, HOY), /confirmadas/);
  assert.throws(() => confirmarCompra(sc, { [papa]: { cantidad: '1301', costo: '1' }, [tomate]: { cantidad: '0' } }), campo(`cantidad-${papa}`));
  assert.throws(() => confirmarCompra(sc, { [papa]: { cantidad: '0' }, [tomate]: { cantidad: '0' } }), /Cancelar/);
  confirmarCompra(sc, { [papa]: { cantidad: '1000', costo: '1,5' }, [tomate]: { cantidad: '0' } });
  assert.throws(() => cancelarSolicitud(sc), ErrorRegla);
  assert.equal(leer().egresos.length, 0, 'solicitar o confirmar no genera egreso');
  await como('bodega');
  const v = sumarDias(HOY, 20);
  recepcionar(sc, { [papa]: { cantidad: '400', vencimiento: v } });
  assert.equal(leer().compras[0].estado, 'parcial');
  assert.throws(() => recepcionar(sc, { [papa]: { cantidad: '601', vencimiento: v } }), campo(`cantidad-${papa}`));
  assert.throws(() => recepcionar(sc, { [papa]: { cantidad: '1', vencimiento: sumarDias(HOY, -1) } }), campo(`vencimiento-${papa}`));
  recepcionar(sc, { [papa]: { cantidad: '600', vencimiento: v } });
  const e = leer();
  assert.equal(e.compras[0].estado, 'recepcionada');
  assert.equal(stock('Papa'), 1700);
  assert.equal(e.lotes.filter((l) => l.compraId === sc).length, 2);
  assert.throws(() => recepcionar(sc, { [papa]: { cantidad: '1', vencimiento: v } }), /no admite/);
  await como('finanzas');
  assert.throws(() => pagarCompra(sc, sumarDias(HOY, 1)), campo('fecha'));
  pagarCompra(sc, HOY);
  assert.throws(() => pagarCompra(sc, HOY), /ya fue registrada/);
  assert.equal(importe(leer().compras[0]), 1500);
  assert.deepEqual(leer().egresos.map((g) => [g.monto, g.compraId]), [[1500, sc]]);
});

test('Solicitud cancelada: queda como historial y no admite confirmación, recepción ni pago', async () => {
  await como('admin');
  const sc = crearSolicitud({ proveedorId: 'PRV-0002', lineas: [{ insumoId: insumo('Pollo'), cantidad: '100' }] });
  cancelarSolicitud(sc);
  assert.throws(() => confirmarCompra(sc, {}), ErrorRegla);
  assert.throws(() => recepcionar(sc, {}), ErrorRegla);
  assert.throws(() => pagarCompra(sc, HOY), ErrorRegla);
  assert.equal(leer().compras.length, 1);
});

test('Finanzas: totales diarios y mensuales con propinas separadas', async () => {
  const p = await atenderMesa(1, { [plato('Pollo con arroz')]: 1 });
  registrarPago(p.cuentaId, { medio: 'efectivo', propina: '1000' });
  await como('finanzas');
  registrarEgreso({ concepto: 'Gas de cocina', monto: '2000', fecha: HOY });
  assert.throws(() => registrarEgreso({ concepto: 'x', monto: '0', fecha: sumarDias(HOY, 1) }), (e) => ['concepto', 'monto', 'fecha'].every((k) => k in e.campos));
  for (const periodo of [HOY, HOY.slice(0, 7)]) {
    const r = resumen(leer(), periodo);
    assert.deepEqual([r.ingresos, r.egresos, r.resultado, r.propinas, r.movimientos.length], [7900, 2000, 5900, 1000, 2]);
  }
  assert.equal(resumen(leer(), sumarDias(HOY, -1)).movimientos.length, 0);
});

test('Bodega: movimientos manuales, ajustes autorizados y baja por vencimiento', async () => {
  await como('bodega');
  const sal = insumo('Sal');
  assert.throws(() => movimientoManual({ tipo: 'salida', insumoId: sal, cantidad: '1001', motivo: 'Uso interno', retira: 'Persona Demo' }), campo('cantidad'));
  assert.throws(() => movimientoManual({ tipo: 'salida', insumoId: sal, cantidad: '10', motivo: 'Uso interno' }), campo('retira'));
  movimientoManual({ tipo: 'salida', insumoId: sal, cantidad: '100', motivo: 'Uso interno', retira: 'Persona Demo' });
  movimientoManual({ tipo: 'entrada', insumoId: sal, cantidad: '50', motivo: 'Donación', vencimiento: sumarDias(HOY, 30) });
  assert.equal(stock('Sal'), 950);
  const lote = leer().lotes.find((l) => l.insumoId === sal).id;
  assert.throws(() => bajaPorVencimiento(lote), /vencidos/);
  assert.throws(() => ajustarLote(lote, { saldo: '880', vencimiento: HOY, motivo: 'Conteo', autorizaId: 'USR-0002' }), campo('autorizaId'));
  ajustarLote(lote, { saldo: '880', vencimiento: sumarDias(HOY, -1), motivo: 'Conteo físico', autorizaId: 'USR-0001' });
  const ficha = inventario(leer()).find((f) => f.insumo.id === sal);
  assert.deepEqual([ficha.utilizable, ficha.total, ficha.vencidos, ficha.bajo], [50, 930, 1, true]);
  bajaPorVencimiento(lote);
  const e = leer();
  assert.equal(stockTotal(e, sal), 50);
  for (const l of e.lotes) assert.equal(e.movimientos.filter((m) => m.loteId === l.id).reduce((t, m) => t + m.cantidad, 0), l.saldo, 'saldo = suma de movimientos');
});

test('Recetas: la edición no altera los pedidos registrados', async () => {
  mesa(1);
  const p = confirmarPedido({ [plato('Limonada')]: 1 });
  await como('bodega');
  guardarReceta(plato('Limonada'), [{ insumoId: insumo('Limón'), cantidad: '200' }]);
  await como('cocina');
  iniciarPreparacion(p.lineas[0].id, en(0));
  assert.equal(stock('Limón'), 2420);
});
