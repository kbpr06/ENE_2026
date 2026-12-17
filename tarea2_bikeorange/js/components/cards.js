// Componentes reutilizables de presentación de experiencias.
import { t, loc, formatNumber, formatMinutes, formatInt } from '../core/i18n.js';
import { esc, icon } from '../core/dom.js';
import { illustration } from './graphics.js';
import { distanceKm } from '../services/catalog.js';
import { ratingSummary } from '../services/library.js';

export const catLabel = (c) => t(`cat.${c}`);
export const diffLabel = (d) => t(`difficulty.${d}`);

export function difficultyBadge(d) {
  const level = { easy: 1, moderate: 2, hard: 3 }[d] || 0;
  return `<span class="diff diff--${esc(d)}" title="${esc(t('detail.difficulty'))}">
    <span class="diff-bars" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span>${esc(diffLabel(d))}</span>`;
}

export function matchBadge(score) {
  if (!score) return '';
  const tier = score.total >= 80 ? 'high' : score.total >= 60 ? 'good' : score.total >= 40 ? 'mid' : 'low';
  return `<span class="match match--${tier}">${icon('sparkles')}<span>${esc(t('match.percent', { n: formatInt(score.total) }))}</span><span class="sr-only">. ${esc(t(score.level))}</span></span>`;
}

export function expMeta(exp) {
  const km = distanceKm(exp);
  return `<span>${icon('route')}${esc(formatNumber(km))} km</span><span>${icon('clock')}${esc(formatMinutes(exp.durationMin))}</span>`;
}

/** Tarjeta de experiencia para el catálogo. */
export function expCard(exp, { score = null, favorite = false, showFav = true, brand, compact = false } = {}) {
  const r = ratingSummary(exp.id);
  const name = loc(exp.name);
  return `<article class="exp-card ${compact ? 'exp-card--compact' : ''}">
    <div class="exp-card-media">
      ${illustration(exp.cover, { brand })}
      ${exp.mode === 'preview' ? `<span class="tag tag--preview">${icon('eye')}${esc(t('exp.preview'))}</span>` : ''}
      ${matchBadge(score)}
    </div>
    <div class="exp-card-body">
      <p class="exp-card-cat">${esc(exp.categories.map(catLabel).join(' · '))}</p>
      <h3 class="exp-card-title"><a href="#/experiencia/${esc(exp.id)}" class="stretched">${esc(name)}</a></h3>
      <p class="exp-card-summary">${esc(loc(exp.summary))}</p>
      <div class="exp-card-meta">${expMeta(exp)}${difficultyBadge(exp.difficulty)}</div>
      ${r.count ? `<p class="exp-card-rating">${icon('star')}<span>${esc(formatNumber(r.avg))}</span><span class="muted">(${r.count})</span></p>` : ''}
    </div>
    ${showFav ? `<button type="button" class="fav-btn ${favorite ? 'is-on' : ''}" data-action="fav" data-id="${esc(exp.id)}" aria-pressed="${favorite}" aria-label="${esc(t(favorite ? 'fav.remove' : 'fav.add', { name }))}">${icon('heart')}</button>` : ''}
  </article>`;
}

export function emptyState({ iconName = 'search-x', title, text = '', action = '' }) {
  return `<div class="empty">${icon(iconName, 'empty-icon')}<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${action}</div>`;
}

export function stars(n, { label = true } = {}) {
  const full = Math.round(n);
  return `<span class="stars" ${label ? `aria-label="${esc(t('review.starsLabel', { n: formatNumber(n) }))}"` : 'aria-hidden="true"'}>${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= full ? 'on' : ''}" aria-hidden="true">★</i>`).join('')}</span>`;
}
