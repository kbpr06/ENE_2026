// Utilidades de DOM y componentes de interfaz accesibles (notificaciones, modales, confirmaciones).
import { t } from './i18n.js';

/** Escapa contenido antes de insertarlo como HTML (manejo seguro de textos de usuarios). */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function icon(name, cls = '') {
  return `<i data-lucide="${esc(name)}" class="ic ${cls}" aria-hidden="true"></i>`;
}

/** Convierte los marcadores <i data-lucide> en SVG (Lucide Icons). */
export function refreshIcons(root = document) {
  const lucide = globalThis.lucide;
  if (lucide?.createIcons) {
    try { lucide.createIcons({ attrs: { 'aria-hidden': 'true', focusable: 'false' }, root }); } catch { /* sin íconos */ }
  }
}

/** Delegación de eventos: on(root, 'click', '[data-action=x]', fn). */
export function on(root, type, selector, handler) {
  const fn = (ev) => {
    const target = ev.target.closest(selector);
    if (target && root.contains(target)) handler(ev, target);
  };
  root.addEventListener(type, fn);
  return () => root.removeEventListener(type, fn);
}

/* ---------- Región de anuncios para lectores de pantalla ---------- */
export function announce(message, politeness = 'polite') {
  const region = document.getElementById(politeness === 'assertive' ? 'sr-alert' : 'sr-status');
  if (!region) return;
  region.textContent = '';
  setTimeout(() => { region.textContent = message; }, 40);
}

/* ---------- Notificaciones (toast) ---------- */
export function toast(message, { type = 'info', timeout = 4200 } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const ic = { success: 'circle-check', error: 'circle-alert', warning: 'triangle-alert', info: 'info', reward: 'sparkles' }[type] || 'info';
  el.innerHTML = `${icon(ic)}<span>${esc(message)}</span><button type="button" class="toast-close" aria-label="${esc(t('common.close'))}">${icon('x')}</button>`;
  host.appendChild(el);
  refreshIcons(el);
  const close = () => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 250); };
  el.querySelector('.toast-close').addEventListener('click', close);
  if (timeout) setTimeout(close, timeout);
}

/* ---------- Modales accesibles basados en <dialog> ---------- */
let openStack = 0;
export function openModal({ title, body, actions = [], size = 'md', onMount, dismissible = true, labelledIcon } = {}) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = `modal modal--${size}`;
    const titleId = `m-title-${Date.now().toString(36)}`;
    dlg.setAttribute('aria-labelledby', titleId);
    dlg.innerHTML = `
      <div class="modal-card">
        <header class="modal-head">
          ${labelledIcon ? `<span class="modal-icon">${icon(labelledIcon)}</span>` : ''}
          <h2 id="${titleId}" class="modal-title">${esc(title)}</h2>
          ${dismissible ? `<button type="button" class="icon-btn modal-x" data-close aria-label="${esc(t('common.close'))}">${icon('x')}</button>` : ''}
        </header>
        <div class="modal-body">${body}</div>
        ${actions.length ? `<footer class="modal-actions">${actions.map((a, i) => `<button type="button" class="btn ${a.variant ? `btn--${a.variant}` : ''}" data-act="${i}" ${a.value ? `value="${esc(a.value)}"` : ''}>${a.icon ? icon(a.icon) : ''}<span>${esc(a.label)}</span></button>`).join('')}</footer>` : ''}
      </div>`;
    document.body.appendChild(dlg);
    refreshIcons(dlg);
    let result;
    const finish = (value) => { result = value; dlg.close(); };
    dlg.addEventListener('close', () => {
      dlg.remove();
      openStack = Math.max(0, openStack - 1);
      resolve(result);
    });
    dlg.addEventListener('cancel', (ev) => { if (!dismissible) ev.preventDefault(); });
    dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => finish(undefined)));
    // Los formularios del contenido no recargan la página: Enter ejecuta la acción principal (submit) del modal.
    dlg.addEventListener('submit', (ev) => {
      if (ev.defaultPrevented) return; // El formulario ya gestionó su propio envío.
      ev.preventDefault();
      // Si el formulario no tiene botón de envío propio, Enter ejecuta la acción principal del modal.
      if (ev.target.closest('.modal-body') && !ev.target.querySelector('[type="submit"]')) {
        const idx = actions.findLastIndex((a) => a.submit || a.variant === 'primary');
        if (idx >= 0) dlg.querySelector(`[data-act="${idx}"]`)?.click();
      }
    });
    actions.forEach((a, i) => {
      dlg.querySelector(`[data-act="${i}"]`).addEventListener('click', async () => {
        if (a.handler) {
          const r = await a.handler(dlg);
          if (r === false) return; // El manejador mantiene el modal abierto (p. ej., validación).
          finish(r ?? a.value ?? true);
        } else finish(a.value ?? true);
      });
    });
    if (dismissible) dlg.addEventListener('click', (ev) => { if (ev.target === dlg) finish(undefined); });
    dlg.showModal();
    openStack++;
    onMount?.(dlg, finish);
    const focusTarget = dlg.querySelector('[autofocus]') || dlg.querySelector('.modal-body input, .modal-body select, .modal-body textarea, .modal-body button') || dlg.querySelector('.modal-actions .btn');
    focusTarget?.focus();
  });
}

/** Confirmación accesible (sustituye confirm()). Resuelve true/false. */
export async function confirmDialog({ title, message, confirmLabel, cancelLabel, danger = false, icon: ic = 'circle-help' }) {
  const r = await openModal({
    title, size: 'sm', labelledIcon: ic,
    body: `<p>${esc(message)}</p>`,
    actions: [
      { label: cancelLabel || t('common.cancel'), value: 'no', variant: 'ghost' },
      { label: confirmLabel || t('common.confirm'), value: 'yes', variant: danger ? 'danger' : 'primary' }
    ]
  });
  return r === 'yes';
}

export function isModalOpen() { return openStack > 0; }

/* ---------- Formularios ---------- */
export function formData(form) {
  const data = {};
  new FormData(form).forEach((v, k) => {
    if (k in data) data[k] = [].concat(data[k], v); else data[k] = typeof v === 'string' ? v.trim() : v;
  });
  return data;
}

/** Muestra errores de validación junto a cada campo y un resumen accesible. */
export function showErrors(form, errors) {
  form.querySelectorAll('.field-error').forEach((e) => e.remove());
  form.querySelectorAll('[aria-invalid]').forEach((e) => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  const entries = Object.entries(errors || {});
  if (!entries.length) return true;
  entries.forEach(([name, msg]) => {
    const input = form.querySelector(`[name="${name}"]`);
    if (!input) return;
    const id = `err-${name}-${Math.random().toString(36).slice(2, 7)}`;
    const p = document.createElement('p');
    p.className = 'field-error'; p.id = id;
    p.innerHTML = `${icon('circle-alert')}<span>${esc(msg)}</span>`;
    const anchor = input.closest('.field, fieldset') || input.parentElement;
    anchor.appendChild(p);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', id);
  });
  refreshIcons(form);
  const first = form.querySelector('[aria-invalid="true"]');
  first?.focus();
  announce(t('form.errorsSummary', { n: entries.length }), 'assertive');
  return false;
}
