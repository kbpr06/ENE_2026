// Componentes reutilizables de presentación de experiencias.
import { formatNumber, formatMinutes } from '../core/format.js';
import { esc, icon } from '../core/dom.js';
import { illustration } from './graphics.js';
import { distanceKm } from '../services/catalog.js';
import { CATEGORIES, TYPES } from '../config.js';

export const CATEGORY_ICONS = { historia: 'landmark', naturaleza: 'trees', cultura: 'palette' };
export const catLabel = (c) => CATEGORIES[c] || 'Sin categoría';
export const typeLabel = (t) => TYPES[t] || 'Sin tipo';

export function expMeta(exp) {
  return `<span>${icon('clock')}${esc(formatMinutes(exp.durationMin))}</span><span>${icon('route')}${esc(formatNumber(distanceKm(exp)))} km</span><span>${icon('map-pin')}${(exp.points || []).length} puntos</span>`;
}

/** Tarjeta de experiencia del catálogo: categoría, tipo, duración y acceso al detalle. */
export function expCard(exp, { brand, linked = true } = {}) {
  return `<article class="exp-card">
    <div class="exp-card-media">${illustration(exp.cover, { brand })}</div>
    <div class="exp-card-body">
      <p class="exp-card-cat">${icon(CATEGORY_ICONS[exp.category] || 'compass')}<span>${esc(catLabel(exp.category))} · ${esc(typeLabel(exp.type))}</span></p>
      <h3 class="exp-card-title">${linked ? `<a href="#/experiencia/${esc(exp.id)}" class="stretched">${esc(exp.name)}</a>` : esc(exp.name)}</h3>
      <p class="exp-card-summary">${esc(exp.description)}</p>
      <div class="exp-card-meta">${expMeta(exp)}</div>
    </div>
  </article>`;
}

export function emptyState({ iconName = 'search-x', title, text = '', action = '', heading = 'h2' }) {
  return `<div class="empty">${icon(iconName, 'empty-icon')}<${heading}>${esc(title)}</${heading}>${text ? `<p>${esc(text)}</p>` : ''}${action}</div>`;
}

export function pageHeader({ eyebrow = '', title, text = '', actions = '' }) {
  return `<header class="page-head">
    <div>${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}<h1>${esc(title)}</h1>${text ? `<p class="page-lead">${esc(text)}</p>` : ''}</div>
    ${actions ? `<div class="page-head-actions">${actions}</div>` : ''}
  </header>`;
}
