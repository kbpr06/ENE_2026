// BO-05. Detalle de experiencia y BO-06. Configuración del recorrido (ventana modal).
import { app } from '../app.js';
import { t, loc, formatNumber, formatMinutes, formatDate } from '../core/i18n.js';
import { esc, icon, on, openModal, toast, refreshIcons } from '../core/dom.js';
import { illustration } from '../components/graphics.js';
import { difficultyBadge, catLabel, stars, emptyState } from '../components/cards.js';
import { createMap, drawRoute, addPointMarkers, fitTo, offlineNotice, mapAvailable } from '../components/map.js';
import * as catalog from '../services/catalog.js';
import { potentialPoints } from '../services/gamification.js';
import { isFavorite, reviewsOf, ratingSummary } from '../services/library.js';
import * as rideSvc from '../services/ride.js';
import { getPreferences } from '../services/preferences.js';
import { guide } from '../services/audio-instance.js';
import { openAccessibilityPanel } from '../components/layout.js';
import { bindFavorites } from './common.js';
import { LANGS, LANG_NAMES } from '../config.js';

export default function detail(root, { params }) {
  const exp = catalog.getExperience(params.id);
  // RN-15 / RN-66: no se muestran experiencias no publicadas o de otro operador.
  if (!exp || exp.status !== 'published' || exp.operatorId !== app.operatorId) {
    root.innerHTML = `<section class="page"><div class="container">${emptyState({ iconName: 'map-pin-off', title: t('detail.notFound'), text: t('detail.notFoundText'), action: `<a class="btn btn--primary" href="#/explorar">${esc(t('home.ctaExplore'))}</a>` })}</div></section>`;
    return;
  }
  const op = app.operator;
  const { route, points } = catalog.routeModel(exp);
  const challenges = catalog.challengesOf(exp.id);
  const narrations = catalog.narrationsOf(exp.id);
  const playable = catalog.isPlayable(exp);
  const potential = potentialPoints(app.owner, { points, challenges, experienceId: exp.id });
  const rating = ratingSummary(exp.id);
  const reviews = reviewsOf(exp.id).filter((r) => r.comment).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  const active = rideSvc.getActive(app.owner);
  const langs = catalog.languagesOf(exp);
  const a = exp.accessibility || {};
  const fav = isFavorite(app.owner, exp.id);
  const name = loc(exp.name);

  root.innerHTML = `
  <article class="detail">
    <div class="detail-hero">
      <div class="detail-hero-art">${illustration(exp.cover, { brand: op.primaryColor })}</div>
      <div class="container detail-hero-body">
        <nav class="crumbs" aria-label="${esc(t('common.breadcrumb'))}"><a href="#/explorar">${icon('arrow-left')}${esc(t('nav.explore'))}</a></nav>
        <p class="eyebrow">${esc(exp.categories.map(catLabel).join(' · '))}</p>
        <h1>${esc(name)}</h1>
        <p class="detail-rating">${rating.count ? `${stars(rating.avg)}<strong>${esc(formatNumber(rating.avg))}</strong><span class="muted">${esc(t('detail.reviews', { n: rating.count }))}</span>` : `<span class="muted">${esc(t('detail.noReviews'))}</span>`}
          ${exp.mode === 'preview' ? `<span class="tag tag--preview">${icon('eye')}${esc(t('exp.preview'))}</span>` : ''}</p>
      </div>
    </div>

    <div class="container detail-grid">
      <div class="detail-main">
        <p class="lead">${esc(loc(exp.description))}</p>
        <dl class="stat-row">
          <div><dt>${esc(t('detail.distance'))}</dt><dd>${esc(formatNumber(catalog.distanceKm(exp)))} km</dd></div>
          <div><dt>${esc(t('detail.duration'))}</dt><dd>${esc(formatMinutes(exp.durationMin))}</dd></div>
          <div><dt>${esc(t('detail.difficulty'))}</dt><dd>${difficultyBadge(exp.difficulty)}</dd></div>
          <div><dt>${esc(t('detail.stops'))}</dt><dd>${points.length}</dd></div>
        </dl>
        <p class="muted small">${icon('info')}<span>${esc(t(exp.mode === 'full' ? 'detail.distanceNoteFull' : 'detail.distanceNotePreview'))}</span></p>

        <section class="detail-section" aria-labelledby="route-title">
          <h2 id="route-title">${esc(t('detail.yourRoute'))}</h2>
          <div class="map-box"><div id="detail-map" class="map" role="region" aria-label="${esc(t('map.label', { name }))}"></div>${mapAvailable() ? '' : offlineNotice()}</div>
          <ol class="stop-list" aria-label="${esc(t('map.textAlt'))}">
            ${points.map((p, i) => `<li><span class="stop-n" aria-hidden="true">${i + 1}</span><div><p class="stop-name">${esc(loc(p.name))}${p.special ? ` <span class="tag tag--special">${icon('gem')}${esc(t('point.special'))}</span>` : ''}</p><p class="muted">${esc(loc(p.description))}</p><p class="small muted">${esc(t('detail.atKm', { km: formatNumber(p.s / 1000) }))}</p></div></li>`).join('')}
          </ol>
        </section>

        <section class="detail-section" aria-labelledby="a11y-title">
          <h2 id="a11y-title">${esc(t('detail.physical'))}</h2>
          <dl class="info-list">
            <div><dt>${icon('mountain')}${esc(t('detail.slope'))}</dt><dd>${esc(t(`slope.${a.slope || 'unknown'}`))}</dd></div>
            <div><dt>${icon('route')}${esc(t('detail.terrain'))}</dt><dd>${esc(loc(a.terrain) || t('detail.unknownInfo'))}</dd></div>
            <div><dt>${icon('layers')}${esc(t('detail.surface'))}</dt><dd>${esc(loc(a.surface) || t('detail.unknownInfo'))}</dd></div>
            <div><dt>${icon('triangle-alert')}${esc(t('detail.obstacles'))}</dt><dd>${esc(loc(a.obstacles) || t('detail.unknownInfo'))}</dd></div>
            <div><dt>${icon('coffee')}${esc(t('detail.services'))}</dt><dd>${esc(loc(a.services) || t('detail.unknownInfo'))}</dd></div>
          </dl>
          <p class="notice ${a.verified ? 'notice--ok' : 'notice--warn'}">${icon(a.verified ? 'badge-check' : 'shield-question')}<span>${esc(t(a.verified ? 'detail.verified' : 'detail.notVerified'))}</span></p>
        </section>

        <section class="detail-section" aria-labelledby="safety-title">
          <h2 id="safety-title">${esc(t('detail.safety'))}</h2>
          <ul class="bullet-list">
            ${loc(exp.safety) ? `<li>${esc(loc(exp.safety))}</li>` : ''}
            <li>${esc(t('detail.safetyStop'))}</li>
            <li>${esc(t('detail.safetySim'))}</li>
          </ul>
        </section>

        <section class="detail-section" aria-labelledby="rev-title">
          <h2 id="rev-title">${esc(t('detail.reviewsTitle'))}</h2>
          ${reviews.length ? `<ul class="review-list">${reviews.map((r) => `<li><p>${stars(r.rating)}<span class="muted small">${esc(formatDate(r.createdAt))}</span></p><p>${esc(r.comment)}</p></li>`).join('')}</ul>` : `<p class="muted">${esc(t('detail.noComments'))}</p>`}
        </section>
      </div>

      <aside class="detail-aside" aria-label="${esc(t('detail.features'))}">
        <div class="aside-card">
          <h2 class="aside-title">${esc(t('detail.features'))}</h2>
          <ul class="feature-list">
            <li>${icon('headphones')}<span>${esc(t(narrations.length ? 'detail.audio' : 'detail.noAudio'))}</span></li>
            <li>${icon('languages')}<span>${esc(langs.map((l) => LANG_NAMES[l]).join(', '))}</span></li>
            <li>${icon('puzzle')}<span>${esc(t('detail.challenges', { n: challenges.length }))}</span></li>
            <li>${icon('sparkles')}<span>${esc(t('detail.potential', { n: potential }))}</span></li>
          </ul>
          ${playable
            ? (active && active.experienceId === exp.id
              ? `<a class="btn btn--primary btn--block btn--lg" href="#/recorrido">${icon('play')}<span>${esc(t('ride.recover'))}</span></a>`
              : `<button type="button" class="btn btn--primary btn--block btn--lg" data-action="start">${icon('bike')}<span>${esc(t('detail.start'))}</span></button>`)
            : `<button type="button" class="btn btn--block btn--lg" disabled aria-describedby="prev-note">${icon('lock')}<span>${esc(t('detail.start'))}</span></button><p id="prev-note" class="muted small">${esc(t('detail.previewNote'))}</p>`}
          <button type="button" class="btn btn--outline btn--block fav-inline ${fav ? 'is-on' : ''}" data-action="fav" data-id="${esc(exp.id)}" aria-pressed="${fav}" aria-label="${esc(t(fav ? 'fav.remove' : 'fav.add', { name }))}">${icon('heart')}<span>${esc(t('fav.label'))}</span></button>
          <p class="muted small center">${icon('map-pin')}<span>${esc(t('detail.simNote'))}</span></p>
        </div>
      </aside>
    </div>
  </article>`;
  refreshIcons(root);

  const map = createMap(root.querySelector('#detail-map'), {
    onTilesFailed: () => root.querySelector('.map-box').insertAdjacentHTML('beforeend', offlineNotice())
  });
  if (map) {
    drawRoute(map, route.coords);
    addPointMarkers(map, points.map((p) => ({ ...p, title: loc(p.name) })));
    fitTo(map, route.coords.length ? route.coords : points.map((p) => [p.lat, p.lng]));
  }

  const offs = [
    bindFavorites(root),
    on(root, 'click', '[data-action="start"]', async () => {
      const current = rideSvc.getActive(app.owner);
      if (current && current.experienceId !== exp.id) {
        const other = catalog.getExperience(current.experienceId);
        const go = await openModal({
          title: t('ride.oneActiveTitle'), labelledIcon: 'circle-alert', size: 'sm',
          body: `<p>${esc(t('ride.oneActiveText', { name: loc(other?.name) }))}</p>`,
          actions: [{ label: t('common.cancel'), variant: 'ghost', value: 'no' }, { label: t('ride.recover'), variant: 'primary', value: 'go' }]
        });
        if (go === 'go') app.navigate('/recorrido');
        return;
      }
      configure(exp, langs, challenges.length);
    })
  ];
  return () => { offs.forEach((f) => f()); map?.remove(); };
}

/** BO-06: audioguía, modalidad, idioma, desafíos, accesibilidad y recordatorio de seguridad. */
function configure(exp, langs, challengeCount) {
  const uiLang = app.settings.lang;
  const defLang = langs.includes(uiLang) ? uiLang : 'es';
  const supported = guide.supported;
  openModal({
    title: t('config.title'), labelledIcon: 'settings-2', size: 'md',
    body: `
    <form class="config-form" novalidate>
      <label class="switch"><input type="checkbox" name="audio" ${supported ? 'checked' : ''} ${supported ? '' : 'disabled'}><span class="switch-track" aria-hidden="true"></span>
        <span class="switch-text"><span>${esc(t('config.audio'))}</span><small>${esc(t(supported ? 'config.audioHint' : 'audio.unsupported'))}</small></span></label>
      <fieldset class="fieldset" data-mode-set>
        <legend>${esc(t('config.mode'))}</legend>
        ${['full', 'points', 'manual'].map((m, i) => `<label class="radio-card"><input type="radio" name="mode" value="${m}" ${i === 0 ? 'checked' : ''}><span><strong>${esc(t(`mode.${m}`))}</strong><small>${esc(t(`mode.${m}.d`))}</small></span></label>`).join('')}
      </fieldset>
      <label class="field"><span class="field-label">${esc(t('config.lang'))}</span>
        <select name="lang">${LANGS.map((l) => `<option value="${l}" ${l === defLang ? 'selected' : ''}>${LANG_NAMES[l]}${langs.includes(l) ? '' : ` — ${t('config.partial')}`}</option>`).join('')}</select>
        <span class="field-hint">${esc(t('config.langHint'))}</span></label>
      ${challengeCount ? `<label class="switch"><input type="checkbox" name="challenges" checked><span class="switch-track" aria-hidden="true"></span><span class="switch-text"><span>${esc(t('config.challenges'))}</span><small>${esc(t('config.challengesHint'))}</small></span></label>` : ''}
      <p class="notice">${icon('file-text')}<span>${esc(t('config.textAlways'))}</span></p>
      <div class="config-a11y"><span>${icon('accessibility')}${esc(t('config.a11y'))}</span><button type="button" class="btn btn--sm btn--ghost" data-open-a11y>${esc(t('config.a11yEdit'))}</button></div>
      <p class="notice notice--warn">${icon('hand')}<span>${esc(t('config.safety'))}</span></p>
    </form>`,
    actions: [
      { label: t('common.cancel'), variant: 'ghost', value: 'cancel' },
      { label: t('config.start'), variant: 'primary', icon: 'play', handler: (dlg) => {
        const f = dlg.querySelector('form');
        const config = { audio: f.audio.checked, mode: f.mode.value, lang: f.lang.value, challenges: f.challenges ? f.challenges.checked : false };
        if (config.audio) guide.unlock(); // Habilitación del audio mediante interacción explícita.
        try {
          const pref = getPreferences(app.owner);
          rideSvc.start(app.owner, exp, config, { profile: pref?.profile || null });
        } catch (err) {
          toast(t(err.message === 'ride.alreadyActive' ? 'ride.oneActiveTitle' : 'error.save'), { type: 'error' });
          return false;
        }
        sessionStorage.setItem('bo_ride_fresh', '1');
        return 'go';
      } }
    ],
    onMount: (dlg) => {
      const f = dlg.querySelector('form');
      const sync = () => { dlg.querySelector('[data-mode-set]').disabled = !f.audio.checked; };
      f.audio.addEventListener('change', sync); sync();
      dlg.querySelector('[data-open-a11y]').addEventListener('click', () => openAccessibilityPanel());
    }
  }).then((r) => { if (r === 'go') app.navigate('/recorrido'); });
}
