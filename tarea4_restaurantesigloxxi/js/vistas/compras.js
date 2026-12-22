// R-04 · Compras: sugerencias, solicitudes, documento imprimible y confirmación.
import { ESTADOS_COMPRA } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, pintar } from '../core/dom.js';
import { cantidad, costo, diaDe, escapar, fecha, pesos } from '../core/formato.js';
import { sugerencias } from '../servicios/inventario.js';
import { cancelarSolicitud, confirmarCompra, crearSolicitud, importe } from '../servicios/compras.js';
import { campo, confirmar, editorLineas, insignia, modal, modalFormulario, opciones, tabla } from '../componentes/ui.js';
import { icono, isotipo } from '../componentes/iconos.js';

let filtro = '';

/** Documento dirigido al proveedor, con el detalle solicitado (RN-16). */
const documento = (c) => `<article class="documento"><header>${isotipo(54)}<div><strong>Restaurante Siglo XXI</strong><p>Solicitud de compra</p></div>
  <dl><div><dt>Folio</dt><dd>${c.id}</dd></div><div><dt>Fecha</dt><dd>${fecha(diaDe(c.fecha))}</dd></div></dl></header>
  <h3>Proveedor</h3><p><strong>${escapar(c.destinatario.nombre)}</strong> · ${escapar(c.destinatario.razonSocial)} · RUT ${c.destinatario.rut}</p>
  <p>${escapar(c.destinatario.contacto)} · ${escapar(c.destinatario.telefono)} · ${escapar(c.destinatario.correo)}</p><p>${escapar(c.destinatario.direccion)}</p>
  <h3>Detalle solicitado</h3><table class="tabla"><thead><tr><th scope="col">N°</th><th scope="col">Insumo</th><th scope="col" class="num">Cantidad</th></tr></thead>
  <tbody>${c.lineas.map((l, i) => `<tr><td>${i + 1}</td><td>${escapar(l.nombre)}</td><td class="num">${cantidad(l.solicitada, l.unidad)}</td></tr>`).join('')}</tbody></table>
  <p>Solicitado por: ${escapar(c.responsable)}</p><p class="tenue">Documento demostrativo con datos ficticios. Las cantidades quedan sujetas a la confirmación del proveedor.</p></article>`;

function imprimir(c) {
  const titulo = document.title;
  document.title = `Solicitud de compra ${c.id}`; // Nombre sugerido para el PDF.
  $('#impresion').innerHTML = documento(c);
  window.print();
  document.title = titulo;
}

export function verSolicitud(id) {
  const c = leer().compras.find((x) => x.id === id);
  const seguimiento = c.fechaConfirmacion ? `<h3>Seguimiento interno</h3>${tabla('Seguimiento', [['Insumo'], ['Solicitada', 'num'], ['Confirmada', 'num'], ['Recibida', 'num'], ['Costo unitario', 'num']],
    c.lineas.map((l) => [escapar(l.nombre), ...[l.solicitada, l.confirmada, l.recibida].map((n) => cantidad(n, l.unidad)), l.confirmada ? costo(l.costo) : '—']), '')}
    <p>Importe adquirido: <strong>${pesos(importe(c))}</strong> · ${c.fechaPago ? `Pagada el ${fecha(c.fechaPago)}` : 'Pago pendiente'}</p>` : '';
  const m = modal({ titulo: `Solicitud ${c.id}`, subtitulo: ESTADOS_COMPRA[c.estado], ancho: 'modal--ancho', contenido: `${documento(c)}${seguimiento}
    <div class="acciones"><button type="button" class="btn btn--suave" data-cerrar>Volver</button><button type="button" class="btn btn--principal" data-imprimir>${icono('imprimir')}Imprimir o guardar PDF</button></div>` });
  $('[data-imprimir]', m.el).addEventListener('click', () => imprimir(c));
}

export default function compras(el) {
  el.innerHTML = `<header class="encabezado"><h1>Compras</h1><button type="button" class="btn btn--principal" data-nueva data-foco="nueva">${icono('mas')}Nueva solicitud</button></header>
    <section class="tarjeta tarjeta--tabla"><div class="tarjeta__cabecera"><h2>Sugerencias de reposición</h2><button type="button" class="btn btn--suave btn--chico" data-todas data-foco="todas">Incluir todas</button></div><div data-sugerencias></div></section>
    <section class="tarjeta tarjeta--tabla"><div class="tarjeta__cabecera"><h2>Solicitudes</h2><label><span class="solo-lector">Filtrar por estado</span><select data-filtro>${opciones(Object.entries(ESTADOS_COMPRA), filtro, 'Todos los estados')}</select></label></div><div data-solicitudes></div></section>`;

  const refrescar = () => {
    const e = leer();
    const sug = sugerencias(e);
    $('[data-todas]', el).hidden = sug.length < 2;
    pintar($('[data-sugerencias]', el), tabla('Sugerencias de reposición', [['Insumo'], ['Utilizable', 'num'], ['Mínimo', 'num'], ['Propuesta', 'num'], ['En curso'], ['Acción', 'acciones-col']],
      sug.map((s) => [`<strong>${escapar(s.insumo.nombre)}</strong>`, cantidad(s.utilizable, s.insumo.unidad), cantidad(s.insumo.minimo, s.insumo.unidad), `<strong>${cantidad(s.propuesta, s.insumo.unidad)}</strong>`, s.enCurso.join(', ') || '—',
        `<button type="button" class="btn btn--suave btn--chico" data-incluir="${s.insumo.id}" data-foco="incluir-${s.insumo.id}" aria-label="Incluir ${escapar(s.insumo.nombre)} en una solicitud">Incluir</button>`]),
      'No hay insumos por reponer.'));
    pintar($('[data-solicitudes]', el), tabla('Solicitudes de compra', [['Folio'], ['Fecha'], ['Proveedor'], ['Estado'], ['Pago'], ['Acciones', 'acciones-col']],
      e.compras.filter((c) => !filtro || c.estado === filtro).reverse().map((c) => [`<strong class="fijo">${c.id}</strong>`, `<span class="fijo">${fecha(diaDe(c.fecha))}</span>`, escapar(c.destinatario.nombre), insignia(c.estado, ESTADOS_COMPRA[c.estado]),
        !c.fechaConfirmacion ? '—' : c.fechaPago ? insignia('pagada', 'Pagada') : insignia('porpagar', 'Pendiente'),
        `<div class="fila-acciones"><button type="button" class="btn btn--suave btn--chico" data-ver="${c.id}" data-foco="ver-${c.id}" aria-label="Ver o imprimir ${c.id}">Ver / PDF</button>${c.estado === 'solicitada' ? `
          <button type="button" class="btn btn--principal btn--chico" data-confirmar="${c.id}" data-foco="conf-${c.id}" aria-label="Confirmar compra ${c.id}">Confirmar</button>
          <button type="button" class="btn btn--suave btn--chico" data-cancelar="${c.id}" data-foco="canc-${c.id}" aria-label="Cancelar solicitud ${c.id}">Cancelar</button>` : ''}</div>`]),
      filtro ? 'No hay solicitudes en este estado.' : 'Aún no hay solicitudes de compra.'));
  };

  const nueva = (lineas = []) => {
    const e = leer();
    let leerLineas;
    const m = modalFormulario({
      titulo: 'Nueva solicitud de compra', accion: 'Generar solicitud', exito: 'Solicitud generada.',
      contenido: `${campo({ nombre: 'proveedorId', etiqueta: 'Proveedor', lista: e.proveedores.filter((p) => p.activo).map((p) => [p.id, `${p.nombre} (${p.categoria})`]) })}
        <fieldset><legend>Insumos y cantidades *</legend><div data-lineas></div></fieldset>`,
      alEnviar: (d) => crearSolicitud({ ...d, lineas: leerLineas() }), despues: (id) => { refrescar(); verSolicitud(id); }
    });
    leerLineas = editorLineas($('[data-lineas]', m.el), { insumos: e.insumos.filter((i) => i.activo), lineas, error: 'lineas' });
  };

  const confirmarForm = (id) => {
    const c = leer().compras.find((x) => x.id === id);
    const m = modalFormulario({
      titulo: `Confirmar compra ${id}`, subtitulo: c.destinatario.nombre, accion: 'Confirmar compra', ancho: 'modal--ancho', exito: 'Compra confirmada. Bodega ya puede recepcionarla.',
      contenido: `<p>Registre lo efectivamente adquirido. Use 0 en los insumos que no se compraron.</p>
        ${c.lineas.map((l) => `<fieldset class="linea-compra"><legend>${escapar(l.nombre)} <span class="tenue">· solicitado ${cantidad(l.solicitada, l.unidad)}</span></legend>
          ${campo({ nombre: `cantidad-${l.insumoId}`, etiqueta: `Cantidad adquirida (${l.unidad})`, valor: l.solicitada, tipo: 'number', attrs: `min="0" max="${l.solicitada}" step="1"` })}
          ${campo({ nombre: `costo-${l.insumoId}`, etiqueta: `Costo por ${l.unidad} (CLP)`, tipo: 'number', attrs: 'min="0" step="0.01" inputmode="decimal"' })}</fieldset>`).join('')}
        <p class="total"><span>Importe de la compra</span><strong data-total aria-live="polite">$0</strong></p>`,
      alEnviar: (d) => confirmarCompra(id, Object.fromEntries(c.lineas.map((l) => [l.insumoId, { cantidad: d[`cantidad-${l.insumoId}`], costo: d[`costo-${l.insumoId}`] }]))), despues: refrescar
    });
    m.form.addEventListener('input', () => {
      const valor = (n) => Number(m.form.elements[n].value) || 0;
      $('[data-total]', m.el).textContent = pesos(c.lineas.reduce((t, l) => t + valor(`cantidad-${l.insumoId}`) * valor(`costo-${l.insumoId}`), 0));
    });
  };

  el.addEventListener('click', (ev) => {
    const d = ev.target.closest('button')?.dataset;
    if (!d) return;
    const propuesta = () => sugerencias(leer()).map((s) => ({ insumoId: s.insumo.id, cantidad: s.propuesta }));
    if ('nueva' in d) nueva();
    else if ('todas' in d) nueva(propuesta());
    else if (d.incluir) nueva(propuesta().filter((l) => l.insumoId === d.incluir));
    else if (d.ver) verSolicitud(d.ver);
    else if (d.confirmar) confirmarForm(d.confirmar);
    else if (d.cancelar) confirmar({ titulo: `Cancelar solicitud ${d.cancelar}`, mensaje: 'Use esta opción si no se adquirió ningún insumo. La solicitud quedará en el historial y no admitirá recepción.', accion: 'Cancelar solicitud', clase: 'btn--peligro', exito: 'Solicitud cancelada.', alConfirmar: () => cancelarSolicitud(d.cancelar), despues: refrescar });
  });
  el.addEventListener('change', (ev) => { if ('filtro' in ev.target.dataset) { filtro = ev.target.value; refrescar(); } });
  refrescar();
  return { refrescar };
}
