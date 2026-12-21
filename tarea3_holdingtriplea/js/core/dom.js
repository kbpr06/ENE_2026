// Utilidades de interfaz: iconos, notificaciones, anuncios accesibles y formularios.
import { escapeHtml } from './format.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const icon = (name, cls = '') => `<i data-lucide="${name}" class="icon ${cls}" aria-hidden="true"></i>`;

/** Reemplaza los marcadores de Lucide por SVG. Si la biblioteca no cargó, los textos siguen visibles. */
export function refreshIcons() {
  globalThis.lucide?.createIcons?.({ attrs: { 'aria-hidden': 'true', focusable: 'false' } });
}

export function announce(message) {
  const el = document.getElementById('sr-status');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = message; }, 30);
}

const TOAST_ICONS = { success: 'circle-check', error: 'circle-alert', info: 'info', warning: 'triangle-alert' };

export function toast(message, type = 'success') {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `${icon(TOAST_ICONS[type] ?? 'info')}<span>${escapeHtml(message)}</span>
    <button type="button" class="toast__close" aria-label="Cerrar notificación">${icon('x')}</button>`;
  box.append(el);
  refreshIcons();
  const close = () => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 200); };
  el.querySelector('.toast__close').addEventListener('click', close);
  setTimeout(close, type === 'error' ? 7000 : 4500);
}

/** Lee un formulario como objeto; las casillas de verificación se convierten en booleanos. */
export function readForm(form) {
  const data = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') data[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
    else data[el.name] = el.value;
  }
  return data;
}

export function clearErrors(form) {
  $$('[aria-invalid="true"]', form).forEach((el) => el.removeAttribute('aria-invalid'));
  $$('.field__error', form).forEach((el) => { el.textContent = ''; el.hidden = true; });
  const general = $('.form-alert', form);
  if (general) { general.textContent = ''; general.hidden = true; }
}

/** Muestra errores en línea y enfoca el primer campo inválido. */
export function showErrors(form, fields = {}, general = '') {
  clearErrors(form);
  let first = null;
  for (const [name, message] of Object.entries(fields)) {
    const input = form.elements.namedItem(name);
    const err = $(`[data-error-for="${name}"]`, form);
    if (input && input.setAttribute) { input.setAttribute('aria-invalid', 'true'); first ??= input; }
    if (err) { err.textContent = message; err.hidden = false; }
  }
  const alertBox = $('.form-alert', form);
  if (general && alertBox) { alertBox.textContent = general; alertBox.hidden = false; }
  (first ?? alertBox)?.focus?.();
}

export function setBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.innerHTML;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.innerHTML = `<span class="spinner spinner--sm" aria-hidden="true"></span><span>${escapeHtml(label)}</span>`;
  } else {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    refreshIcons();
  }
}

export function debounce(fn, ms = 200) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/** Opciones de un <select>. items: [{ value, label }] */
export function options(items, selected = '') {
  return items.map((o) => `<option value="${escapeHtml(o.value)}"${String(o.value) === String(selected) ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('');
}
