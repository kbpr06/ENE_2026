// BO-11. Mis experiencias: historial (con copia resumida de la experiencia) y favoritos.
import { app } from '../app.js';
import { t, loc, formatNumber, formatDate, formatDateTime } from '../core/i18n.js';
import { esc, icon, on, refreshIcons } from '../core/dom.js';
import { expCard, emptyState } from '../components/cards.js';
import { historyFor } from '../services/history.js';
import { favoritesOf } from '../services/library.js';
import { getExperience } from '../services/catalog.js';
import { bindFavorites, pageHeader, query } from './common.js';

export default function mine(root) {
  let tab = query().tab === 'favoritos' ? 'fav' : 'hist';

  const draw = (focusTab) => {
    const hist = historyFor(app.owner);
    const favs = favoritesOf(app.owner).map((f) => getExperience(f.experienceId))
      .filter((e) => e && e.status === 'published' && e.operatorId === app.operatorId);
    const hiddenFavs = favoritesOf(app.owner).length - favs.length;
    root.innerHTML = `
    <section class="page">
      <div class="container">
        ${pageHeader({ eyebrow: esc(t('mine.eyebrow')), title: esc(t('nav.mine')) })}
        ${app.isGuest ? `<div class="callout">${icon('info')}<div><strong>${esc(t('mine.guestTitle'))}</strong><p>${esc(t('mine.guestText'))}</p></div><a class="btn btn--sm btn--primary" href="#/acceso?tab=registro">${esc(t('summary.createAccount'))}</a></div>` : ''}
        <div class="tabs" role="tablist" aria-label="${esc(t('nav.mine'))}">
          <button type="button" role="tab" id="t-hist" aria-controls="p-hist" aria-selected="${tab === 'hist'}" tabindex="${tab === 'hist' ? 0 : -1}" data-tab="hist">${icon('history')}${esc(t('mine.history'))} <span class="count-badge">${hist.length}</span></button>
          <button type="button" role="tab" id="t-fav" aria-controls="p-fav" aria-selected="${tab === 'fav'}" tabindex="${tab === 'fav' ? 0 : -1}" data-tab="fav">${icon('heart')}${esc(t('mine.favorites'))} <span class="count-badge">${favs.length}</span></button>
        </div>
        <div role="tabpanel" id="p-hist" aria-labelledby="t-hist" ${tab === 'hist' ? '' : 'hidden'}>
          ${hist.length ? `<ul class="history-list">${hist.map((h) => `
            <li class="history-item">
              <div class="history-main">
                <h2 class="history-title"><a href="#/resumen/${esc(h.id)}">${esc(loc(h.snapshot?.name))}</a></h2>
                <p class="history-meta"><span class="tag ${h.status === 'completed' ? 'tag--ok' : 'tag--warn'}">${icon(h.status === 'completed' ? 'circle-check' : 'circle-minus')}${esc(t(`status.${h.status}`))}</span>
                  <span>${esc(formatNumber(h.distanceKm, 2))} km</span><span>${Math.round(h.elapsedMs / 60000)} min</span><span>+${h.pointsEarned} ${esc(t('common.pts'))}</span></p>
                <p class="muted small">${esc(formatDate(h.endedAt))}${h.expiresAt ? ` · ${esc(t('mine.expires', { date: formatDateTime(h.expiresAt) }))}` : ''}</p>
              </div>
              <div class="history-actions">
                <a class="btn btn--sm btn--outline" href="#/resumen/${esc(h.id)}">${esc(t('mine.viewSummary'))}</a>
                ${getExperience(h.experienceId)?.status === 'published' ? `<a class="btn btn--sm btn--ghost" href="#/experiencia/${esc(h.experienceId)}">${esc(t('mine.repeat'))}</a>` : `<span class="muted small">${esc(t('mine.unavailable'))}</span>`}
              </div>
            </li>`).join('')}</ul>`
            : emptyState({ iconName: 'bike', title: t('mine.noHistory'), text: t('mine.noHistoryText'), action: `<a class="btn btn--primary" href="#/explorar">${esc(t('home.ctaExplore'))}</a>` })}
        </div>
        <div role="tabpanel" id="p-fav" aria-labelledby="t-fav" ${tab === 'fav' ? '' : 'hidden'}>
          ${favs.length ? `<div class="card-grid">${favs.map((e) => expCard(e, { favorite: true, brand: app.operator.primaryColor })).join('')}</div>`
            : emptyState({ iconName: 'heart', title: t('mine.noFav'), text: t('mine.noFavText'), action: `<a class="btn btn--primary" href="#/explorar">${esc(t('home.ctaExplore'))}</a>` })}
          ${hiddenFavs > 0 ? `<p class="muted small">${esc(t('mine.otherOperatorFavs', { n: hiddenFavs }))}</p>` : ''}
        </div>
      </div>
    </section>`;
    refreshIcons(root);
    if (focusTab) root.querySelector(`#t-${tab}`)?.focus();
  };
  draw();

  const offs = [
    on(root, 'click', '[data-tab]', (ev, b) => { tab = b.dataset.tab; draw(true); }),
    on(root, 'keydown', '[role=tab]', (ev) => { if (['ArrowRight', 'ArrowLeft'].includes(ev.key)) { ev.preventDefault(); tab = tab === 'hist' ? 'fav' : 'hist'; draw(true); } }),
    bindFavorites(root, () => setTimeout(() => draw(), 400))
  ];
  return () => offs.forEach((f) => f());
}
