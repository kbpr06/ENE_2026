// Utilidades de interfaz: actualización con foco conservado, notificaciones y formularios.
import { escapar } from './formato.js';
import { icono } from '../componentes/iconos.js';

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

/** Reemplaza el contenido solo si cambió, conservando el foco y los detalles desplegados. */
export function pintar(el, html) {
  if (el.__html === html) return;
  const activo = document.activeElement;
  const dentro = el.contains(activo) && activo !== el;
  const clave = dentro ? activo.dataset.foco : null;
  const abiertos = $$('details[open][id]', el).map((d) => d.id);
  el.innerHTML = html;
  el.__html = html;
  abiertos.forEach((id) => { const d = document.getElementById(id); if (d) d.open = true; });
  if (!dentro) return;
  const destino = clave && $(`[data-foco="${CSS.escape(clave)}"]:not(:disabled)`, el);
  if (destino) destino.focus({ preventScroll: true });
  else { el.tabIndex = -1; el.focus({ preventScroll: true }); }
}

export function anunciar(mensaje) {
  const el = document.getElementById('estado-lector');
  el.textContent = '';
  setTimeout(() => { el.textContent = mensaje; }, 30);
}

const ICONOS = { exito: 'ok', error: 'alerta', info: 'info', aviso: 'campana' };

export function notificar(mensaje, tipo = 'exito') {
  const el = document.createElement('div');
  el.className = `nota nota--${tipo}`;
  el.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  el.innerHTML = `${icono(ICONOS[tipo])}<span>${escapar(mensaje)}</span><button type="button" class="nota__cerrar" aria-label="Cerrar notificación">${icono('cerrar')}</button>`;
  // Un modal abierto ocupa la capa superior: la notificación debe quedar dentro para ser visible.
  ($('dialog[open] .notas') ?? document.getElementById('notas')).append(el);
  el.querySelector('button').addEventListener('click', () => el.remove());
  setTimeout(() => el.remove(), tipo === 'error' ? 8000 : 5000);
}

export function leerFormulario(form) {
  const datos = {};
  for (const c of form.elements) {
    if (!c.name || c.disabled) continue;
    if (c.type === 'radio') { if (c.checked) datos[c.name] = c.value; } else datos[c.name] = c.value;
  }
  return datos;
}

/** Muestra errores en línea y enfoca el primer campo que debe corregirse. */
export function mostrarErrores(form, campos = {}, general = '') {
  $$('[aria-invalid]', form).forEach((c) => c.removeAttribute('aria-invalid'));
  $$('.campo__error', form).forEach((c) => { c.textContent = ''; c.hidden = true; });
  let primero = null;
  for (const [nombre, mensaje] of Object.entries(campos)) {
    const aviso = $(`[data-error="${CSS.escape(nombre)}"]`, form);
    if (aviso) { aviso.textContent = mensaje; aviso.hidden = false; } else general ||= mensaje;
    $$(`[name="${CSS.escape(nombre)}"]`, form).forEach((c) => { c.setAttribute('aria-invalid', 'true'); primero ??= c; });
  }
  const caja = $('.alerta-form', form);
  caja.textContent = general;
  caja.hidden = !general;
  (primero ?? (general ? caja : $('[data-error]:not([hidden])', form)?.parentElement.querySelector('select, input')))?.focus();
}
