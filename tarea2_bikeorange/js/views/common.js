// Comportamientos compartidos entre vistas del explorador.
import { app } from '../app.js';
import { t, loc } from '../core/i18n.js';
import { on, toast, announce } from '../core/dom.js';
import { toggleFavorite } from '../services/library.js';
import { getExperience } from '../services/catalog.js';

export function query() {
  const q = location.hash.split('?')[1] || '';
  return Object.fromEntries(new URLSearchParams(q));
}

/** Botones de favorito (RF-06): invitados guardan en el dispositivo; cuentas, en su perfil. */
export function bindFavorites(root, after) {
  return on(root, 'click', '[data-action="fav"]', (ev, btn) => {
    ev.preventDefault();
    const id = btn.dataset.id;
    const name = loc(getExperience(id)?.name);
    const nowOn = toggleFavorite(app.owner, id);
    btn.classList.toggle('is-on', nowOn);
    btn.setAttribute('aria-pressed', String(nowOn));
    btn.setAttribute('aria-label', t(nowOn ? 'fav.remove' : 'fav.add', { name }));
    const msg = t(nowOn ? 'fav.added' : 'fav.removed', { name }) + (nowOn && app.isGuest ? ` ${t('fav.guestNote')}` : '');
    toast(msg, { type: nowOn ? 'success' : 'info' });
    announce(msg);
    after?.(id, nowOn);
  });
}

export function pageHeader({ eyebrow = '', title, text = '', actions = '' }) {
  return `<header class="page-head">
    <div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h1>${title}</h1>${text ? `<p class="page-lead">${text}</p>` : ''}</div>
    ${actions ? `<div class="page-head-actions">${actions}</div>` : ''}
  </header>`;
}
