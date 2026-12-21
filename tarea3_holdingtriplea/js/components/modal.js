// Ventanas modales basadas en <dialog>: foco contenido, cierre con Escape y retorno del foco al control que la abrió.
import { icon, refreshIcons } from '../core/dom.js';
import { escapeHtml } from '../core/format.js';

let counter = 0;

export function openModal({ title, subtitle = '', content, size = 'md' }) {
  const id = `modal-title-${++counter}`;
  const opener = document.activeElement;
  const dlg = document.createElement('dialog');
  dlg.className = `modal modal--${size}`;
  dlg.setAttribute('aria-labelledby', id);
  dlg.innerHTML = `
    <div class="modal__header">
      <div><h2 class="modal__title" id="${id}">${escapeHtml(title)}</h2>
      ${subtitle ? `<p class="modal__subtitle">${escapeHtml(subtitle)}</p>` : ''}</div>
      <button type="button" class="icon-btn" data-close aria-label="Cerrar ventana">${icon('x')}</button>
    </div>
    <div class="modal__body">${content}</div>`;
  document.body.append(dlg);
  refreshIcons();
  dlg.showModal();
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => {
    dlg.remove();
    if (opener && document.contains(opener)) opener.focus();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) close();
    else if (e.target === dlg) close(); // Clic fuera del contenido.
  });
  const first = dlg.querySelector('.modal__body input:not([type=hidden]):not([disabled]), .modal__body select, .modal__body button');
  first?.focus();
  return { el: dlg, close };
}
