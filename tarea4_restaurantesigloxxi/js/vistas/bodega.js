// R-08 · Bodega: inventario por lotes, recepciones, movimientos y recetas.
import { ESTACIONES, ESTADOS_COMPRA } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, pintar } from '../core/dom.js';
import { cantidad, escapar, fecha, fechaHora, hoyISO, normalizar } from '../core/formato.js';
import { ajustarLote, bajaPorVencimiento, estaVencido, inventario, movimientoManual } from '../servicios/inventario.js';
import { guardarReceta } from '../servicios/recursos.js';
import { pendientesRecepcion, recepcionar } from '../servicios/compras.js';
import { atenderAviso, avisosPendientes } from '../servicios/pedidos.js';
import { campo, confirmar, editorLineas, ejecutar, insignia, modal, modalFormulario, opciones, pestanas, tabla, vacio } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';

const PESTANAS = [['inventario', 'Inventario'], ['recepciones', 'Recepciones'], ['movimientos', 'Movimientos'], ['recetas', 'Recetas']];
const FILTROS = {
  inventario: [['bajo', 'Stock bajo'], ['porVencer', 'Por vencer'], ['vencidos', 'Con lotes vencidos']],
  movimientos: [['entrada', 'Entradas'], ['salida', 'Salidas'], ['ajuste', 'Ajustes']]
};
const TIPOS = { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste' };
const s = { pestana: 'inventario', q: '', filtro: '' };

function estadoFicha(f) {
  const lista = [];
  if (f.bajo) lista.push(insignia('bajo', 'Stock bajo'));
  if (f.vencidos) lista.push(insignia('vencido', `${f.vencidos} vencido${f.vencidos > 1 ? 's' : ''}`));
  if (f.porVencer) lista.push(insignia('porvencer', 'Por vencer'));
  return lista.join(' ') || insignia('suficiente', 'Suficiente');
}

export default function bodega(el) {
  el.innerHTML = `<header class="encabezado"><h1>Bodega</h1><button type="button" class="btn btn--principal" data-registrar data-foco="registrar">${icono('mas')}Registrar movimiento</button></header>
    <div data-avisos></div><div data-pestanas></div>
    <div class="filtros"><label class="buscador">${icono('buscar')}<span class="solo-lector">Buscar</span><input type="search" placeholder="Buscar" value="${escapar(s.q)}"></label>
      <label data-marco-filtro><span class="solo-lector">Filtrar</span><select data-filtro></select></label></div>
    <section class="tarjeta tarjeta--tabla" data-lista></section>`;

  const coincide = (...textos) => normalizar(textos.join(' ')).includes(normalizar(s.q));
  const listas = {
    inventario: (e) => tabla('Inventario', [['Insumo'], ['Utilizable', 'num'], ['Total', 'num'], ['Mínimo', 'num'], ['Próximo vencimiento'], ['Estado'], ['Lotes', 'acciones-col']],
      inventario(e).filter((f) => coincide(f.insumo.nombre) && (!s.filtro || f[s.filtro])).map((f) => [`<strong>${escapar(f.insumo.nombre)}</strong>${f.insumo.activo ? '' : ' <span class="tenue">(inactivo)</span>'}`,
        `<strong>${cantidad(f.utilizable, f.insumo.unidad)}</strong>`, cantidad(f.total, f.insumo.unidad), cantidad(f.insumo.minimo, f.insumo.unidad), `<span class="fijo">${fecha(f.proximo)}</span>`,
        `<div class="insignias">${estadoFicha(f)}</div>${f.bajo && f.propuesta > 0 ? `<span class="tenue">Reponer ${cantidad(f.propuesta, f.insumo.unidad)}</span>` : ''}`,
        `<button type="button" class="btn btn--suave btn--chico" data-lotes="${f.insumo.id}" data-foco="lotes-${f.insumo.id}" aria-label="Ver lotes de ${escapar(f.insumo.nombre)}">Ver lotes</button>`]),
      'No hay insumos que coincidan.'),
    recepciones: (e) => tabla('Compras por recepcionar', [['Folio'], ['Proveedor'], ['Estado'], ['Saldo pendiente'], ['Acción', 'acciones-col']],
      pendientesRecepcion(e).filter((c) => coincide(c.id, c.destinatario.nombre)).map((c) => [`<strong class="fijo">${c.id}</strong>`, escapar(c.destinatario.nombre), insignia(c.estado, ESTADOS_COMPRA[c.estado]),
        c.lineas.filter((l) => l.confirmada > l.recibida).map((l) => `${escapar(l.nombre)}: ${cantidad(l.confirmada - l.recibida, l.unidad)} de ${cantidad(l.confirmada, l.unidad)}`).join('<br>'),
        `<button type="button" class="btn btn--principal btn--chico" data-recibir="${c.id}" data-foco="recibir-${c.id}" aria-label="Registrar recepción de ${c.id}">Registrar recepción</button>`]),
      'No hay compras confirmadas por recepcionar.'),
    movimientos: (e) => {
      const nombre = Object.fromEntries(e.insumos.map((i) => [i.id, i]));
      return tabla('Movimientos de inventario', [['Fecha'], ['Tipo'], ['Insumo'], ['Lote'], ['Cantidad', 'num'], ['Motivo'], ['Responsable']],
        e.movimientos.filter((m) => (!s.filtro || m.tipo === s.filtro) && coincide(nombre[m.insumoId].nombre, m.motivo, m.responsable, m.loteId)).reverse().map((m) => [`<span class="fijo">${fechaHora(m.fecha)}</span>`, insignia(m.tipo, TIPOS[m.tipo]),
          escapar(nombre[m.insumoId].nombre), `<span class="fijo">${m.loteId}</span>`, `<strong>${m.cantidad > 0 ? '+' : ''}${cantidad(m.cantidad, nombre[m.insumoId].unidad)}</strong>`, escapar(m.motivo),
          `${escapar(m.responsable)}${m.retira && m.retira !== m.responsable ? `<br><span class="tenue">Retira: ${escapar(m.retira)}</span>` : ''}${m.autoriza ? `<br><span class="tenue">Autoriza: ${escapar(m.autoriza)}</span>` : ''}`]),
        'No hay movimientos que coincidan.');
    },
    recetas: (e) => tabla('Recetas', [['Plato'], ['Estación'], ['Insumos por porción'], ['Acción', 'acciones-col']],
      e.platos.filter((p) => coincide(p.nombre)).map((p) => [`<strong>${escapar(p.nombre)}</strong>${p.activo ? '' : ' <span class="tenue">(inactivo)</span>'}`, ESTACIONES[p.estacion],
        p.receta.map((r) => { const i = e.insumos.find((x) => x.id === r.insumoId); return `${escapar(i.nombre)} ${cantidad(r.cantidad, i.unidad)}`; }).join(', '),
        `<button type="button" class="btn btn--suave btn--chico" data-receta="${p.id}" data-foco="receta-${p.id}" aria-label="Editar receta de ${escapar(p.nombre)}">Editar receta</button>`]), 'No hay platos que coincidan.')
  };

  const refrescar = () => {
    const e = leer();
    const fichas = inventario(e);
    const suma = (k) => fichas.reduce((t, f) => t + Number(f[k]), 0);
    const [bajos, porVencer, vencidos] = ['bajo', 'porVencer', 'vencidos'].map(suma);
    const avisos = avisosPendientes(e, 'bodega');
    pintar($('[data-avisos]', el), `${bajos + porVencer + vencidos ? `<p class="aviso aviso--alerta">${icono('alerta')}<span><strong>Alertas:</strong> ${bajos} con stock bajo · ${porVencer} lotes por vencer · ${vencidos} lotes vencidos</span></p>` : `<p class="aviso aviso--ok">${icono('ok')}Existencias sin alertas.</p>`}
      ${avisos.map((a) => `<p class="aviso aviso--alerta">${icono('campana')}<span><strong>Cocina:</strong> ${escapar(a.texto)}</span><button type="button" class="btn btn--suave btn--chico" data-atender="${a.id}">Atendido</button></p>`).join('')}`);
    const porRecibir = pendientesRecepcion(e).length;
    pintar($('[data-pestanas]', el), pestanas(PESTANAS.map(([k, t]) => [k, k === 'recepciones' && porRecibir ? `${t} <span class="contador">${porRecibir}</span>` : t]), s.pestana, 'Secciones de bodega'));
    const filtros = FILTROS[s.pestana];
    $('[data-marco-filtro]', el).hidden = !filtros;
    if (filtros) pintar($('[data-filtro]', el), opciones(filtros, s.filtro, 'Todos'));
    pintar($('[data-lista]', el), listas[s.pestana](e));
  };

  const registrar = () => {
    const activos = leer().insumos.filter((i) => i.activo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const m = modalFormulario({
      titulo: 'Registrar movimiento', accion: 'Registrar', exito: 'Movimiento registrado.', alEnviar: movimientoManual, despues: refrescar,
      contenido: `<fieldset><legend>Tipo *</legend><div class="medios"><label class="medio"><input type="radio" name="tipo" value="entrada" checked><span>Entrada</span></label><label class="medio"><input type="radio" name="tipo" value="salida"><span>Salida</span></label></div></fieldset>
        ${campo({ nombre: 'insumoId', etiqueta: 'Insumo', lista: activos.map((i) => [i.id, `${i.nombre} (${i.unidad})`]) })}
        <div class="rejilla">${campo({ nombre: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', attrs: 'min="1" step="1"' })}
        <div data-solo="entrada">${campo({ nombre: 'vencimiento', etiqueta: 'Vencimiento', tipo: 'date', attrs: `min="${hoyISO()}"` })}</div>
        <div data-solo="salida" hidden>${campo({ nombre: 'retira', etiqueta: 'Quién retira', attrs: 'maxlength="40"' })}</div></div>
        ${campo({ nombre: 'motivo', etiqueta: 'Motivo', attrs: 'maxlength="80"' })}<p class="tenue">Las salidas consumen primero el lote vigente con vencimiento más próximo. El responsable es el usuario de la sesión.</p>`
    });
    m.form.addEventListener('change', (ev) => {
      if (ev.target.name === 'tipo') m.el.querySelectorAll('[data-solo]').forEach((x) => { x.hidden = x.dataset.solo !== ev.target.value; });
    });
  };

  const ajustar = (loteId, alTerminar) => {
    const e = leer();
    const l = e.lotes.find((x) => x.id === loteId);
    const i = e.insumos.find((x) => x.id === l.insumoId);
    modalFormulario({
      titulo: `Ajustar lote ${loteId}`, subtitulo: `${i.nombre} · saldo actual ${cantidad(l.saldo, i.unidad)}`, accion: 'Registrar ajuste', exito: 'Ajuste registrado.',
      contenido: `<div class="rejilla">${campo({ nombre: 'saldo', etiqueta: `Saldo contado (${i.unidad})`, valor: l.saldo, tipo: 'number', attrs: 'min="0" step="1"' })}
        ${campo({ nombre: 'vencimiento', etiqueta: 'Vencimiento', valor: l.vencimiento, tipo: 'date' })}</div>${campo({ nombre: 'motivo', etiqueta: 'Motivo', attrs: 'maxlength="80"' })}
        ${campo({ nombre: 'autorizaId', etiqueta: 'Autoriza', lista: e.usuarios.filter((u) => u.activo && u.perfil === 'administrador').map((u) => [u.id, u.nombre]) })}`,
      alEnviar: (d) => ajustarLote(loteId, d), despues: alTerminar
    });
  };

  const verLotes = (insumoId) => {
    const m = modal({ titulo: `Lotes · ${leer().insumos.find((i) => i.id === insumoId).nombre}`, subtitulo: 'Ordenados por consumo: primero el vencimiento más próximo.', ancho: 'modal--ancho', contenido: '<div data-contenido></div>' });
    const dibujar = () => {
      refrescar();
      const f = inventario(leer()).find((x) => x.insumo.id === insumoId);
      pintar($('[data-contenido]', m.el), f?.lotes.length ? tabla('Lotes', [['Lote'], ['Recepción'], ['Vencimiento'], ['Saldo', 'num'], ['Estado'], ['Acciones', 'acciones-col']], f.lotes.map((l) => [`<strong class="fijo">${l.id}</strong>${l.compraId ? `<br><span class="tenue">${l.compraId}</span>` : ''}`, `<span class="fijo">${fechaHora(l.recepcion)}</span>`, `<span class="fijo">${fecha(l.vencimiento)}</span>`, cantidad(l.saldo, f.insumo.unidad),
        estaVencido(l) ? insignia('vencido', 'Vencido') : insignia('activo', 'Vigente'),
        `<div class="fila-acciones"><button type="button" class="btn btn--suave btn--chico" data-ajustar="${l.id}" data-foco="aj-${l.id}">Ajustar</button>${estaVencido(l) ? `<button type="button" class="btn btn--peligro btn--chico" data-baja="${l.id}" data-foco="baja-${l.id}">Dar de baja</button>` : ''}</div>`]), '') : vacio('El insumo no tiene lotes con saldo.'));
    };
    m.el.addEventListener('click', (ev) => {
      const d = ev.target.closest('button')?.dataset;
      if (d?.ajustar) ajustar(d.ajustar, dibujar);
      else if (d?.baja) confirmar({ titulo: `Dar de baja ${d.baja}`, mensaje: 'Se registrará la salida de todo el saldo vencido del lote.', accion: 'Dar de baja', clase: 'btn--peligro', exito: 'Baja registrada.', alConfirmar: () => bajaPorVencimiento(d.baja), despues: dibujar });
    });
    dibujar();
  };

  const recibir = (id) => {
    const c = leer().compras.find((x) => x.id === id);
    const pendientes = c.lineas.filter((l) => l.confirmada > l.recibida);
    modalFormulario({
      titulo: `Recepción ${id}`, subtitulo: c.destinatario.nombre, accion: 'Registrar recepción', ancho: 'modal--ancho', exito: 'Recepción registrada y existencias actualizadas.',
      contenido: `<p>Indique solo lo recibido. Lo que falte quedará pendiente.</p>${pendientes.map((l) => `<fieldset class="linea-compra"><legend>${escapar(l.nombre)} <span class="tenue">· pendiente ${cantidad(l.confirmada - l.recibida, l.unidad)}</span></legend>
        ${campo({ nombre: `cantidad-${l.insumoId}`, etiqueta: `Cantidad recibida (${l.unidad})`, valor: l.confirmada - l.recibida, tipo: 'number', attrs: `min="0" max="${l.confirmada - l.recibida}" step="1"` })}
        ${campo({ nombre: `vencimiento-${l.insumoId}`, etiqueta: 'Vencimiento del lote', tipo: 'date', attrs: `min="${hoyISO()}"` })}</fieldset>`).join('')}`,
      alEnviar: (d) => recepcionar(id, Object.fromEntries(pendientes.map((l) => [l.insumoId, { cantidad: d[`cantidad-${l.insumoId}`], vencimiento: d[`vencimiento-${l.insumoId}`] }]))), despues: refrescar
    });
  };

  const receta = (id) => {
    const e = leer();
    const p = e.platos.find((x) => x.id === id);
    let lineas;
    const m = modalFormulario({ titulo: `Receta · ${p.nombre}`, subtitulo: 'Cantidades por porción. No modifica pedidos ya registrados.', contenido: '<div data-receta></div>', accion: 'Guardar receta', exito: 'Receta actualizada.', alEnviar: () => guardarReceta(id, lineas()), despues: refrescar });
    lineas = editorLineas($('[data-receta]', m.el), { insumos: e.insumos, lineas: p.receta, error: 'receta' });
  };

  el.addEventListener('click', (ev) => {
    const d = ev.target.closest('button')?.dataset;
    if (!d) return;
    if (d.pestana) { Object.assign(s, { pestana: d.pestana, filtro: '' }); refrescar(); $('[data-filtro]', el).value = ''; }
    else if ('registrar' in d) registrar();
    else if (d.lotes) verLotes(d.lotes);
    else if (d.recibir) recibir(d.recibir);
    else if (d.receta) receta(d.receta);
    else if (d.atender) { ejecutar(() => atenderAviso(d.atender)); refrescar(); }
  });
  el.addEventListener('input', (ev) => { if (ev.target.type === 'search') { s.q = ev.target.value; refrescar(); } });
  el.addEventListener('change', (ev) => { if ('filtro' in ev.target.dataset) { s.filtro = ev.target.value; refrescar(); } });
  refrescar();
  return { refrescar };
}
