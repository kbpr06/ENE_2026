// BO-04. Explorar experiencias: recomendaciones, descubrimiento, populares, catálogo completo, búsqueda y filtros.
import { app } from '../app.js';
import { t, loc, formatInt, formatNumber } from '../core/i18n.js';
import { esc, icon, on, openModal, announce, refreshIcons } from '../core/dom.js';
import { expCard, emptyState, catLabel } from '../components/cards.js';
import { publicExperiences, distanceKm, pointsOf } from '../services/catalog.js';
import { rank, discoverNew, score } from '../services/recommendations.js';
import { popularity } from '../services/stats.js';
import { isFavorite, favoritesOf } from '../services/library.js';
import { getPreferences, setProfileType } from '../services/preferences.js';
import { historyFor } from '../services/history.js';
import { bindFavorites, query } from './common.js';
import { CATEGORIES } from '../config.js';

const state = { q: '', cat: 'all', difficulty: 'any', maxDuration: 'any', maxDistance: 'any', lowSlope: false, playable: false };

export default function explore(root) {
  const qp = query();
  if (qp.cat && (CATEGORIES.includes(qp.cat) || qp.cat === 'all')) state.cat = qp.cat;

  const draw = ({ keepFocus } = {}) => {
    const op = app.operator;
    const pref = getPreferences(app.owner);
    const exps = publicExperiences(op.id);
    const ranked = rank(exps, pref, popularity);
    const filtered = ranked.filter(({ exp }) => matches(exp));
    const filtering = state.q || state.cat !== 'all' || state.difficulty !== 'any' || state.maxDuration !== 'any' || state.maxDistance !== 'any' || state.lowSlope || state.playable;
    const done = historyFor(app.owner).map((h) => h.experienceId);
    const favs = favoritesOf(app.owner).map((f) => exps.find((e) => e.id === f.experienceId)).filter(Boolean);
    const card = (r, opts = {}) => expCard(r.exp, { score: r.score, favorite: isFavorite(app.owner, r.exp.id), brand: op.primaryColor, ...opts });
    const recommended = ranked.slice(0, 3);
    const discover = discoverNew(ranked, done).slice(0, 3);
    const popular = [...ranked].sort((a, b) => b.popularity - a.popularity).slice(0, 3);

    root.innerHTML = `
    <section class="page">
      <div class="container">
        <header class="explore-head">
          <div>
            <p class="eyebrow">${esc(t('explore.eyebrow', { op: op.name }))}</p>
            <h1>${esc(t('explore.title'))}</h1>
          </div>
          <div class="profile-switch" role="group" aria-label="${esc(t('explore.profileLabel'))}">
            <span class="profile-switch-label">${esc(t('explore.iAm'))}</span>
            ${['tourist', 'local'].map((p) => `<button type="button" class="chip ${pref?.profile === p ? 'is-on' : ''}" aria-pressed="${pref?.profile === p}" data-action="profile" data-value="${p}">${icon(p === 'tourist' ? 'luggage' : 'house')}${esc(t(`survey.profile.${p}`))}</button>`).join('')}
          </div>
        </header>

        <form class="search-bar" role="search" data-form="search">
          <label for="q" class="sr-only">${esc(t('explore.search'))}</label>
          ${icon('search', 'search-ic')}
          <input id="q" name="q" type="search" value="${esc(state.q)}" placeholder="${esc(t('explore.searchPh'))}" autocomplete="off">
          <button type="submit" class="btn btn--primary btn--sm">${esc(t('explore.searchBtn'))}</button>
        </form>

        <div class="chips" role="group" aria-label="${esc(t('explore.categories'))}">
          ${['all', ...CATEGORIES].map((c) => `<button type="button" class="chip ${state.cat === c ? 'is-on' : ''}" aria-pressed="${state.cat === c}" data-action="cat" data-value="${c}">${esc(c === 'all' ? t('explore.all') : catLabel(c))}</button>`).join('')}
        </div>

        <details class="filters" ${filtering && !state.q && state.cat === 'all' ? 'open' : ''}>
          <summary>${icon('sliders-horizontal')}<span>${esc(t('explore.filters'))}</span>${activeCount() ? `<span class="count-badge">${activeCount()}</span>` : ''}</summary>
          <form class="filters-grid" data-form="filters">
            ${select('difficulty', t('detail.difficulty'), [['any', t('explore.anyDifficulty')], ['easy', t('difficulty.easy')], ['moderate', t('difficulty.moderate')], ['hard', t('difficulty.hard')]])}
            ${select('maxDuration', t('explore.maxDuration'), [['any', t('explore.anyTime')], ['60', '≤ 60 min'], ['90', '≤ 90 min'], ['120', '≤ 2 h'], ['180', '≤ 3 h']])}
            ${select('maxDistance', t('explore.maxDistance'), [['any', t('explore.anyDistance')], ['5', '≤ 5 km'], ['8', '≤ 8 km'], ['12', '≤ 12 km']])}
            <label class="check"><input type="checkbox" name="lowSlope" ${state.lowSlope ? 'checked' : ''}><span>${esc(t('explore.lowSlope'))}</span></label>
            <label class="check"><input type="checkbox" name="playable" ${state.playable ? 'checked' : ''}><span>${esc(t('explore.playable'))}</span></label>
            <button type="button" class="btn btn--ghost btn--sm" data-action="clear">${icon('x')}<span>${esc(t('explore.clear'))}</span></button>
          </form>
        </details>

        ${!pref?.completed ? `<div class="callout">${icon('sparkles')}<div><strong>${esc(t('explore.generalTitle'))}</strong><p>${esc(t('explore.generalText'))}</p></div><a class="btn btn--sm btn--primary" href="#/encuesta">${esc(t('home.ctaPersonalize'))}</a></div>` : ''}

        <div id="results" aria-live="polite">
        ${filtering ? `
          <section class="section-block" aria-labelledby="res-title">
            <h2 id="res-title" class="section-title">${esc(t('explore.results', { n: filtered.length }))}</h2>
            ${filtered.length ? `<div class="card-grid">${filtered.map((r) => card(r)).join('')}</div>`
              : emptyState({ title: t('explore.noResults'), text: t('explore.noResultsText'), action: `<button type="button" class="btn btn--outline" data-action="clear">${esc(t('explore.clear'))}</button>` })}
          </section>` : `
          <section class="section-block" aria-labelledby="rec-title">
            <div class="section-head"><h2 id="rec-title" class="section-title">${esc(t(pref?.completed ? 'explore.forYou' : 'explore.general'))}</h2>
            ${pref?.completed ? `<a class="link-more" href="#/encuesta">${icon('sliders-horizontal')}${esc(t('home.ctaUpdate'))}</a>` : ''}</div>
            <div class="card-grid">${recommended.map((r) => `<div class="card-wrap">${card(r)}${r.score ? `<button type="button" class="why-btn" data-action="why" data-id="${esc(r.exp.id)}">${icon('info')}<span>${esc(t('explore.why'))}</span></button>` : ''}</div>`).join('')}</div>
          </section>
          ${discover.length ? `<section class="section-block" aria-labelledby="disc-title">
            <h2 id="disc-title" class="section-title">${esc(t('explore.discover'))}</h2>
            <div class="card-grid">${discover.map((r) => card(r)).join('')}</div>
          </section>` : ''}
          <section class="section-block" aria-labelledby="pop-title">
            <h2 id="pop-title" class="section-title">${esc(t('explore.popular'))}</h2>
            <div class="card-grid">${popular.map((r) => card(r)).join('')}</div>
          </section>
          ${favs.length ? `<section class="section-block" aria-labelledby="fav-title">
            <h2 id="fav-title" class="section-title">${esc(t('explore.favorites'))}</h2>
            <div class="card-grid">${favs.map((e) => expCard(e, { favorite: true, brand: op.primaryColor, score: pref?.completed ? score(pref, e) : null })).join('')}</div>
          </section>` : ''}
          <section class="section-block" aria-labelledby="all-title">
            <h2 id="all-title" class="section-title">${esc(t('explore.allExp', { n: ranked.length }))}</h2>
            <div class="card-grid">${ranked.map((r) => card(r)).join('')}</div>
          </section>`}
        </div>
        <p class="muted small">${icon('info')}<span>${esc(t('explore.refNote'))}</span></p>
      </div>
    </section>`;
    refreshIcons(root);
    if (keepFocus) root.querySelector(keepFocus)?.focus();
  };

  draw();

  const offs = [
    bindFavorites(root),
    on(root, 'submit', '[data-form="search"]', (ev, form) => {
      ev.preventDefault();
      state.q = form.q.value.trim();
      draw({ keepFocus: '#q' });
      announce(t('explore.resultsAnnounce', { n: root.querySelectorAll('#results .exp-card').length }));
    }),
    on(root, 'input', '#q', (ev) => { if (!ev.target.value) { state.q = ''; draw({ keepFocus: '#q' }); } }),
    on(root, 'click', '[data-action="cat"]', (ev, b) => { state.cat = b.dataset.value; draw({ keepFocus: `[data-action="cat"][data-value="${b.dataset.value}"]` }); }),
    on(root, 'change', '[data-form="filters"]', (ev) => {
      const el = ev.target;
      state[el.name] = el.type === 'checkbox' ? el.checked : el.value;
      draw({ keepFocus: `[name="${el.name}"]` });
      root.querySelector('details.filters').open = true;
    }),
    on(root, 'click', '[data-action="clear"]', () => {
      Object.assign(state, { q: '', cat: 'all', difficulty: 'any', maxDuration: 'any', maxDistance: 'any', lowSlope: false, playable: false });
      draw({ keepFocus: '#q' });
    }),
    on(root, 'click', '[data-action="profile"]', (ev, b) => {
      // RF-01 / RN-02 / RN-13: cambiar perfil actualiza las recomendaciones.
      setProfileType(app.owner, b.dataset.value);
      draw({ keepFocus: `[data-action="profile"][data-value="${b.dataset.value}"]` });
      announce(t('explore.profileChanged', { p: t(`survey.profile.${b.dataset.value}`) }));
    }),
    on(root, 'click', '[data-action="why"]', (ev, b) => showBreakdown(b.dataset.id))
  ];
  return () => offs.forEach((f) => f());
}

// Búsqueda sin distinguir mayúsculas ni tildes; incluye los nombres de los puntos turísticos.
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function matches(exp) {
  const q = fold(state.q);
  if (q) {
    const hay = fold([loc(exp.name), loc(exp.summary), loc(exp.description), ...exp.categories.map(catLabel),
      ...pointsOf(exp.id).map((p) => loc(p.name))].join(' '));
    if (!q.split(/\s+/).every((word) => hay.includes(word))) return false;
  }
  if (state.cat !== 'all' && !exp.categories.includes(state.cat)) return false;
  if (state.difficulty !== 'any' && exp.difficulty !== state.difficulty) return false;
  if (state.maxDuration !== 'any' && exp.durationMin > Number(state.maxDuration)) return false;
  if (state.maxDistance !== 'any' && distanceKm(exp) > Number(state.maxDistance)) return false;
  if (state.lowSlope && exp.accessibility?.slope !== 'low') return false;
  if (state.playable && exp.mode !== 'full') return false;
  return true;
}

function activeCount() {
  return ['difficulty', 'maxDuration', 'maxDistance'].filter((k) => state[k] !== 'any').length + (state.lowSlope ? 1 : 0) + (state.playable ? 1 : 0);
}

function select(name, label, options) {
  return `<label class="field"><span class="field-label">${esc(label)}</span><select name="${name}">${options.map(([v, l]) => `<option value="${v}" ${String(state[name]) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
}

function showBreakdown(id) {
  const exp = publicExperiences(app.operatorId).find((e) => e.id === id);
  const pref = getPreferences(app.owner);
  if (!exp || !pref) return;
  const s = score(pref, exp);
  openModal({
    title: t('explore.whyTitle', { name: loc(exp.name) }), labelledIcon: 'sparkles',
    body: `<p class="why-total"><strong>${esc(t('match.percent', { n: formatInt(s.total) }))}</strong> · ${esc(t(s.level))}</p>
      <table class="table">
        <caption class="sr-only">${esc(t('explore.whyCaption'))}</caption>
        <thead><tr><th scope="col">${esc(t('explore.criterion'))}</th><th scope="col">${esc(t('explore.weight'))}</th><th scope="col">${esc(t('explore.matchCol'))}</th><th scope="col">${esc(t('explore.points'))}</th></tr></thead>
        <tbody>${s.breakdown.map((b) => `<tr><th scope="row">${esc(t(`criteria.${b.key}`))}</th><td>${Math.round(b.weight * 100)} %</td><td>${Math.round(b.match * 100)} %</td><td>+${esc(formatNumber(b.contribution, 1))}</td></tr>`).join('')}</tbody>
      </table>
      <p class="muted small">${esc(t('explore.whyNote'))}</p>`,
    actions: [{ label: t('common.close'), variant: 'primary' }]
  });
}
