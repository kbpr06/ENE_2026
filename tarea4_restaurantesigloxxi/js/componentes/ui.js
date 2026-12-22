// Piezas reutilizables: campos, insignias, tablas, modales y editor de líneas de insumos.
import { $, leerFormulario, mostrarErrores, notificar } from '../core/dom.js';
import { escapar } from '../core/formato.js';
import { ErrorDatos, ErrorValidacion } from '../core/errores.js';
import { icono } from './iconos.js';

let correlativo = 0;

export const opciones = (pares, actual = '', vacia = null) => (vacia === null ? '' : `<option value="">${escapar(vacia)}</option>`)
  + pares.map(([v, t]) => `<option value="${escapar(v)}"${String(v) === String(actual) ? ' selected' : ''}>${escapar(t)}</option>`).join('');

/** Campo de formulario con etiqueta, ayuda y espacio para el mensaje de error. */
export function campo({ nombre, etiqueta, valor = '', tipo = 'text', lista = null, vacia = 'Seleccione', ayuda = '', opcional = false, attrs = '', clase = '' }) {
  const id = `c${++correlativo}`;
  const comunes = `id="${id}" name="${nombre}" aria-describedby="${id}e${ayuda ? ` ${id}a` : ''}" ${opcional ? '' : 'aria-required="true"'} ${attrs}`;
  const control = lista ? `<select ${comunes}>${opciones(lista, valor, vacia)}</select>`
    : `<input type="${tipo}" ${comunes} value="${escapar(valor)}" autocomplete="off">`;
  return `<div class="campo ${clase}"><label for="${id}">${etiqueta}${opcional ? ' <span class="tenue">(opcional)</span>' : ' <span aria-hidden="true">*</span>'}</label>
    ${tipo === 'password' ? `<div class="grupo">${control}<button type="button" class="btn btn--suave" data-ver-clave aria-pressed="false">Mostrar</button></div>` : control}
    ${ayuda ? `<p class="campo__ayuda" id="${id}a">${ayuda}</p>` : ''}<p class="campo__error" id="${id}e" data-error="${nombre}" hidden></p></div>`;
}

/** Alterna la visibilidad de las contraseñas dentro de un contenedor. */
export function activarVerClave(raiz) {
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-ver-clave]');
    if (!b) return;
    const input = b.previousElementSibling;
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    b.textContent = visible ? 'Ocultar' : 'Mostrar';
    b.setAttribute('aria-pressed', String(visible));
  });
}

const INSIGNIAS = {
  pendiente: ['reloj', 'neutra'], preparacion: ['caliente', 'dorada'], listo: ['ok', 'verde'], entregado: ['ok', 'gris'], pagado: ['cuenta', 'gris'],
  disponible: ['ok', 'verde'], ocupada: ['mesa', 'dorada'], cuenta: ['cuenta', 'roja'], activo: ['ok', 'verde'], inactivo: ['prohibido', 'gris'],
  suficiente: ['ok', 'verde'], bajo: ['alerta', 'roja'], porvencer: ['reloj', 'dorada'], vencido: ['prohibido', 'roja'],
  solicitada: ['reloj', 'neutra'], confirmada: ['ok', 'dorada'], parcial: ['bodega', 'dorada'], recepcionada: ['ok', 'verde'], cancelada: ['prohibido', 'gris'],
  ingreso: ['mas', 'verde'], egreso: ['menos', 'roja'], entrada: ['mas', 'verde'], salida: ['menos', 'neutra'], ajuste: ['editar', 'dorada'], pagada: ['ok', 'verde'], porpagar: ['reloj', 'neutra']
};
/** Estado con icono y texto: el color nunca es la única señal. */
export const insignia = (tipo, texto) => `<span class="insignia insignia--${INSIGNIAS[tipo][1]}">${icono(INSIGNIAS[tipo][0])}${escapar(texto)}</span>`;
export const activoInsignia = (activo) => insignia(activo ? 'activo' : 'inactivo', activo ? 'Activo' : 'Inactivo');

export const vacio = (texto, ic = 'info') => `<div class="vacio">${icono(ic)}<p>${escapar(texto)}</p></div>`;

/** Tabla accesible. columnas: [título, clase]; filas: arreglos de HTML. */
export function tabla(titulo, columnas, filas, textoVacio) {
  if (!filas.length) return vacio(textoVacio);
  return `<div class="tabla-marco" tabindex="0" role="region" aria-label="${escapar(titulo)}"><table class="tabla">
    <thead><tr>${columnas.map(([t, c = '']) => `<th scope="col" class="${c}">${t}</th>`).join('')}</tr></thead>
    <tbody>${filas.map((f) => `<tr>${f.map((v, i) => `<td class="${columnas[i][1] ?? ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export const pestanas = (lista, actual, etiqueta) => `<div class="pestanas" role="group" aria-label="${etiqueta}">${lista.map(([v, t]) =>
  `<button type="button" class="pestana" data-pestana="${v}" data-foco="pestana-${v}" aria-pressed="${v === actual}">${t}</button>`).join('')}</div>`;

export const indicador = (ic, etiqueta, valor, nota = '', clase = '') => `<article class="indicador ${clase}"><span class="indicador__icono">${icono(ic)}</span>
  <div><p class="indicador__nombre">${etiqueta}</p><p class="indicador__valor">${valor}</p>${nota ? `<p class="tenue">${nota}</p>` : ''}</div></article>`;

/** Ventana modal con foco contenido, cierre con Escape y retorno del foco. */
export function modal({ titulo, subtitulo = '', contenido, ancho = '' }) {
  const id = `m${++correlativo}`;
  const origen = document.activeElement;
  const dlg = document.createElement('dialog');
  dlg.className = `modal ${ancho}`;
  dlg.setAttribute('aria-labelledby', id);
  dlg.innerHTML = `<header class="modal__cabecera"><div><h2 id="${id}">${escapar(titulo)}</h2>${subtitulo ? `<p class="tenue">${escapar(subtitulo)}</p>` : ''}</div>
    <button type="button" class="btn-icono" data-cerrar aria-label="Cerrar ventana">${icono('cerrar')}</button></header>
    <div class="modal__cuerpo">${contenido}</div><div class="notas"></div>`;
  document.body.append(dlg);
  dlg.showModal();
  // Se retira de inmediato: un modal cerrado no puede volver a enviarse.
  const cerrar = () => {
    if (!dlg.isConnected) return;
    if (dlg.open) dlg.close();
    dlg.remove();
    const destino = document.contains(origen) ? origen : origen?.dataset?.foco && $(`[data-foco="${CSS.escape(origen.dataset.foco)}"]`);
    (destino || $('#principal'))?.focus?.();
  };
  dlg.addEventListener('close', cerrar);
  dlg.addEventListener('click', (ev) => { if (ev.target.closest('[data-cerrar]')) cerrar(); });
  activarVerClave(dlg);
  $('.modal__cuerpo input:not([type=hidden]), .modal__cuerpo select, .modal__cuerpo button', dlg)?.focus();
  return { el: dlg, cerrar };
}

/** Modal con formulario: valida, evita envíos repetidos y muestra los errores en línea. */
export function modalFormulario({ titulo, subtitulo, contenido, accion = 'Guardar', ancho, clase = 'btn--principal', exito, alEnviar, despues }) {
  const m = modal({
    titulo, subtitulo, ancho,
    contenido: `<form novalidate><div class="alerta-form" role="alert" tabindex="-1" hidden></div>${contenido}
      <div class="acciones"><button type="button" class="btn btn--suave" data-cerrar>Volver</button><button type="submit" class="btn ${clase}">${accion}</button></div></form>`
  });
  const form = $('form', m.el);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = $('[type=submit]', form);
    if (boton.disabled) return;
    boton.disabled = true;
    boton.setAttribute('aria-busy', 'true');
    try {
      const resultado = await alEnviar(leerFormulario(form), form);
      m.cerrar();
      if (exito) notificar(exito);
      despues?.(resultado);
    } catch (err) {
      if (!manejar(err)) mostrarErrores(form, err instanceof ErrorValidacion ? err.campos : {}, err instanceof ErrorValidacion ? '' : err.message);
    } finally {
      boton.disabled = false;
      boton.removeAttribute('aria-busy');
    }
  });
  return { ...m, form };
}

/** Los errores de datos o inesperados se delegan al controlador general. */
function manejar(err) {
  if (err.name === 'ErrorRegla' || err instanceof ErrorValidacion) return false;
  if (!(err instanceof ErrorDatos)) console.error(err);
  notificar(err instanceof ErrorDatos ? err.message : 'Ocurrió un error inesperado. Intente nuevamente.', 'error');
  return true;
}

export const confirmar = ({ titulo, mensaje, accion, clase, exito, alConfirmar, despues }) => modalFormulario({
  titulo, contenido: `<p>${mensaje}</p>`, accion, clase, exito, alEnviar: alConfirmar, despues, ancho: 'modal--angosto'
});

/** Ejecuta una acción directa e informa el resultado. */
export function ejecutar(accion, exito) {
  try { accion(); if (exito) notificar(exito); return true; } catch (err) { if (!manejar(err)) notificar(err.message, 'error'); return false; }
}

/** Editor de líneas insumo + cantidad, compartido por recetas y solicitudes de compra. */
export function editorLineas(contenedor, { insumos, lineas, error }) {
  const activos = insumos.filter((i) => i.activo || lineas.some((l) => l.insumoId === i.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const unidad = (id) => insumos.find((i) => i.id === id)?.unidad ?? '';
  const fila = (l = {}) => `<li class="linea-insumo"><select aria-label="Insumo">${opciones(activos.map((i) => [i.id, i.nombre]), l.insumoId, 'Seleccione insumo')}</select>
    <input type="number" min="1" step="1" inputmode="numeric" aria-label="Cantidad" placeholder="Cantidad" value="${l.cantidad ?? ''}"><span class="linea-insumo__unidad">${unidad(l.insumoId)}</span>
    <button type="button" class="btn-icono" data-quitar aria-label="Quitar insumo">${icono('cerrar')}</button></li>`;
  contenedor.innerHTML = `<ul class="lineas-insumo">${(lineas.length ? lineas : [{}]).map(fila).join('')}</ul>
    <button type="button" class="btn btn--suave btn--chico" data-agregar>${icono('mas')}Agregar insumo</button><p class="campo__error" data-error="${error}" hidden></p>`;
  const lista = $('ul', contenedor);
  contenedor.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-agregar]')) { lista.insertAdjacentHTML('beforeend', fila()); $('li:last-child select', lista).focus(); }
    const quitar = ev.target.closest('[data-quitar]');
    if (quitar) { quitar.closest('li').remove(); $('[data-agregar]', contenedor).focus(); }
  });
  contenedor.addEventListener('change', (ev) => {
    if (ev.target.matches('select')) $('.linea-insumo__unidad', ev.target.closest('li')).textContent = unidad(ev.target.value);
  });
  return () => [...lista.children].map((li) => ({ insumoId: $('select', li).value, cantidad: $('input', li).value }));
}
