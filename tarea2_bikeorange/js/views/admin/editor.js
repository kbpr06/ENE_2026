// BO-17. Editor de experiencias por pestañas: general, recorrido, contenidos, desafíos,
// accesibilidad, idiomas y publicación (RN-64, RN-65, RN-68).
import { app } from '../../app.js';
import { t, loc, formatNumber } from '../../core/i18n.js';
import { esc, icon, on, openModal, confirmDialog, toast, showErrors, formData, refreshIcons, announce } from '../../core/dom.js';
import * as admin from '../../services/admin.js';
import * as catalog from '../../services/catalog.js';
import { routeLengthKm } from '../../services/geo.js';
import { createMap, drawRoute, addPointMarkers, fitTo, offlineNotice } from '../../components/map.js';
import { expCard, catLabel } from '../../components/cards.js';
import { CATEGORIES, NARRATION_TYPES } from '../../config.js';
import { statusBadge } from './experiences.js';
import { query } from '../common.js';

const TABS = ['general', 'route', 'content', 'challenges', 'access', 'langs', 'publish'];
const TAB_ICONS = { general: 'info', route: 'route', content: 'file-audio', challenges: 'puzzle', access: 'accessibility', langs: 'languages', publish: 'globe' };
const COVERS = ['historia', 'cultura', 'naturaleza', 'parques', 'gastronomia', 'arte', 'arquitectura', 'descubrimiento'];

export default function editor(root, { params, admin: ctx }) {
  const opId = ctx.operatorId;
  let exp;
  try { exp = admin.ownExperience(params.id, opId); } catch {
    root.innerHTML = `<section class="admin-page"><div class="empty">${icon('shield-x', 'empty-icon')}<h1>${esc(t('admin.denied'))}</h1><p>${esc(t('admin.deniedText'))}</p><a class="btn btn--primary" href="#/admin/experiencias">${esc(t('admin.nav.experiences'))}</a></div></section>`;
    return;
  }
  if (exp.status === 'archived') {
    root.innerHTML = `<section class="admin-page"><div class="empty">${icon('archive', 'empty-icon')}<h1>${esc(t('admin.archivedTitle'))}</h1><p>${esc(t('admin.archivedText'))}</p><a class="btn btn--primary" href="#/admin/experiencias">${esc(t('admin.nav.experiences'))}</a></div></section>`;
    return;
  }
  let tab = TABS.includes(query().tab) ? query().tab : 'general';
  let map = null, drawMode = 'none', transLang = 'en';

  const reload = () => { exp = admin.ownExperience(params.id, opId); };

  function draw(focusTab = false) {
    map?.remove(); map = null;
    reload();
    const issues = catalog.publicationIssues(exp);
    root.innerHTML = `
    <section class="admin-page">
      <nav class="crumbs" aria-label="${esc(t('common.breadcrumb'))}"><a href="#/admin/experiencias">${icon('arrow-left')}${esc(t('admin.nav.experiences'))}</a></nav>
      <header class="page-head"><div><p class="eyebrow">${esc(t('admin.editor'))}</p><h1>${esc(loc(exp.name))}</h1>
        <p class="page-lead">${statusBadge(exp.status)} ${issues.length ? `<span class="warn-text">${esc(t('admin.nIssues', { n: issues.length }))}</span>` : `<span class="ok-text">${icon('circle-check')}${esc(t('admin.readyToPublish'))}</span>`}</p></div></header>
      <div class="tabs tabs--scroll" role="tablist" aria-label="${esc(t('admin.editorTabs'))}">
        ${TABS.map((k) => `<button type="button" role="tab" id="et-${k}" aria-controls="ep-${k}" aria-selected="${tab === k}" tabindex="${tab === k ? 0 : -1}" data-tab="${k}">${icon(TAB_ICONS[k])}<span>${esc(t(`admin.tab.${k}`))}</span></button>`).join('')}
      </div>
      <div role="tabpanel" id="ep-${tab}" aria-labelledby="et-${tab}" class="tab-panel">${panel(tab, issues)}</div>
    </section>`;
    refreshIcons(root);
    if (tab === 'route') mountRouteMap();
    if (focusTab) root.querySelector(`#et-${tab}`)?.focus();
  }

  /* ---------- Contenido de cada pestaña ---------- */
  function panel(k, issues) {
    const pts = catalog.pointsOf(exp.id);
    if (k === 'general') {
      const sel = (name, opts, cur) => `<select id="g-${name}" name="${name}">${opts.map(([v, l]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
      return `<form class="form form--grid" data-form="general" novalidate>
        <div class="field span-2"><label class="field-label" for="g-name">${esc(t('admin.f.name'))}</label><input id="g-name" name="name" value="${esc(exp.name.es)}" maxlength="80" required></div>
        <div class="field span-2"><label class="field-label" for="g-summary">${esc(t('admin.f.summary'))}</label><input id="g-summary" name="summary" value="${esc(exp.summary?.es || '')}" maxlength="160"></div>
        <div class="field span-2"><label class="field-label" for="g-desc">${esc(t('admin.f.description'))}</label><textarea id="g-desc" name="description" rows="4" maxlength="1200">${esc(exp.description?.es || '')}</textarea></div>
        <fieldset class="fieldset span-2"><legend>${esc(t('admin.f.categories'))}</legend><div class="check-grid">
          ${CATEGORIES.map((c) => `<label class="check"><input type="checkbox" name="categories" value="${c}" ${exp.categories.includes(c) ? 'checked' : ''}><span>${esc(catLabel(c))}</span></label>`).join('')}</div>
          <p class="field-hint">${esc(t('admin.f.categoriesHint'))}</p></fieldset>
        <div class="field"><label class="field-label" for="g-difficulty">${esc(t('detail.difficulty'))}</label>${sel('difficulty', ['easy', 'moderate', 'hard'].map((d) => [d, t(`difficulty.${d}`)]), exp.difficulty)}</div>
        <div class="field"><label class="field-label" for="g-dur">${esc(t('admin.f.duration'))}</label><input id="g-dur" name="durationMin" type="number" min="10" max="600" step="5" value="${esc(exp.durationMin)}" inputmode="numeric"></div>
        <div class="field"><label class="field-label" for="g-audience">${esc(t('admin.f.audience'))}</label>${sel('audience', ['tourist', 'local', 'both'].map((a) => [a, t(`audience.${a}`)]), exp.audience)}</div>
        <div class="field"><label class="field-label" for="g-discovery">${esc(t('admin.f.discovery'))}</label>${sel('discovery', ['iconic', 'hidden', 'mixed'].map((a) => [a, t(`survey.discovery.${a}`)]), exp.discovery)}</div>
        <div class="field"><label class="field-label" for="g-cover">${esc(t('admin.f.cover'))}</label>${sel('cover', COVERS.map((c) => [c, t(`cover.${c}`)]), exp.cover)}</div>
        <div class="field"><label class="field-label" for="g-mode">${esc(t('admin.f.mode'))}</label>${sel('mode', [['full', t('admin.full')], ['preview', t('exp.preview')]], exp.mode)}<p class="field-hint">${esc(t('admin.f.modeHint'))}</p></div>
        <div class="field"><label class="field-label" for="g-ref">${esc(t('admin.f.refDistance'))}</label><input id="g-ref" name="referenceDistanceKm" type="number" min="0" max="200" step="0.1" value="${esc(exp.referenceDistanceKm || 0)}"><p class="field-hint">${esc(t('admin.f.refDistanceHint'))}</p></div>
        <div class="field span-2"><label class="field-label" for="g-safety">${esc(t('admin.f.safety'))}</label><input id="g-safety" name="safety" value="${esc(exp.safety?.es || '')}" maxlength="300"></div>
        <div class="form-actions span-2"><button type="submit" class="btn btn--primary">${icon('save')}<span>${esc(t('common.save'))}</span></button></div>
      </form>`;
    }
    if (k === 'route') {
      return `<div class="editor-route">
        <div class="map-col">
          <div class="map-toolbar" role="toolbar" aria-label="${esc(t('admin.routeTools'))}">
            <button type="button" class="btn btn--sm ${drawMode === 'point' ? 'btn--primary' : 'btn--outline'}" data-mode="point" aria-pressed="${drawMode === 'point'}">${icon('map-pin-plus')}<span>${esc(t('admin.addPoint'))}</span></button>
            <button type="button" class="btn btn--sm ${drawMode === 'trace' ? 'btn--primary' : 'btn--outline'}" data-mode="trace" aria-pressed="${drawMode === 'trace'}">${icon('pen-line')}<span>${esc(t('admin.drawRoute'))}</span></button>
            <button type="button" class="btn btn--sm btn--ghost" data-route="undo" ${exp.route.length ? '' : 'disabled'}>${icon('undo-2')}<span>${esc(t('admin.undo'))}</span></button>
            <button type="button" class="btn btn--sm btn--ghost" data-route="from-points" ${pts.length >= 2 ? '' : 'disabled'}>${icon('waypoints')}<span>${esc(t('admin.fromPoints'))}</span></button>
            <button type="button" class="btn btn--sm btn--ghost" data-route="clear" ${exp.route.length ? '' : 'disabled'}>${icon('eraser')}<span>${esc(t('admin.clearRoute'))}</span></button>
          </div>
          <div class="map-box"><div id="editor-map" class="map map--editor" role="region" aria-label="${esc(t('admin.mapEditor'))}"></div></div>
          <p class="muted small" aria-live="polite">${icon('info')}<span>${esc(t(drawMode === 'point' ? 'admin.modePoint' : drawMode === 'trace' ? 'admin.modeTrace' : 'admin.modeNone'))}</span></p>
          <p class="route-stats"><strong>${esc(t('admin.traceKm', { km: formatNumber(routeLengthKm(exp.route)) }))}</strong> · ${esc(t('admin.vertices', { n: exp.route.length }))}</p>
          <details class="manual-add"><summary>${esc(t('admin.addByCoords'))}</summary>
            <form class="form form--inline" data-form="add-point" novalidate>
              <div class="field"><label class="field-label" for="ap-name">${esc(t('admin.f.pointName'))}</label><input id="ap-name" name="name" maxlength="80"></div>
              <div class="field"><label class="field-label" for="ap-lat">${esc(t('admin.f.lat'))}</label><input id="ap-lat" name="lat" inputmode="decimal" placeholder="-33.4378"></div>
              <div class="field"><label class="field-label" for="ap-lng">${esc(t('admin.f.lng'))}</label><input id="ap-lng" name="lng" inputmode="decimal" placeholder="-70.6505"></div>
              <button type="submit" class="btn btn--outline btn--sm">${icon('plus')}<span>${esc(t('admin.addPoint'))}</span></button>
            </form></details>
        </div>
        <section class="points-col" aria-labelledby="pts-title">
          <h2 id="pts-title" class="panel-title">${esc(t('admin.routePoints'))} <span class="count-badge">${pts.length}</span></h2>
          ${pts.length ? `<ol class="edit-points">${pts.map((p, i) => `<li>
            <span class="stop-n" aria-hidden="true">${i + 1}</span>
            <span class="ep-text"><strong>${esc(loc(p.name))}</strong>${p.special ? ` <span class="tag tag--special">${esc(t('point.special'))}</span>` : ''}<small>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.description?.es ? '' : ` · <span class="warn-text">${esc(t('admin.noDescription'))}</span>`}</small></span>
            <span class="ep-actions">
              <button type="button" class="icon-btn icon-btn--sm" data-move="-1" data-id="${p.id}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(t('admin.moveUp', { name: loc(p.name) }))}">${icon('arrow-up')}</button>
              <button type="button" class="icon-btn icon-btn--sm" data-move="1" data-id="${p.id}" ${i === pts.length - 1 ? 'disabled' : ''} aria-label="${esc(t('admin.moveDown', { name: loc(p.name) }))}">${icon('arrow-down')}</button>
              <button type="button" class="icon-btn icon-btn--sm" data-edit-point="${p.id}" aria-label="${esc(t('admin.editPoint', { name: loc(p.name) }))}">${icon('pencil')}</button>
              <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del-point="${p.id}" aria-label="${esc(t('admin.deletePoint', { name: loc(p.name) }))}">${icon('trash-2')}</button>
            </span></li>`).join('')}</ol>` : `<p class="muted">${esc(t('admin.noPoints'))}</p>`}
          <p class="muted small">${esc(t('admin.pointsRule'))}</p>
        </section>
      </div>`;
    }
    if (k === 'content') {
      const nars = catalog.narrationsOf(exp.id);
      return `<div class="panel-stack">
        <div class="section-head"><h2 class="panel-title">${esc(t('admin.narrations'))}</h2><button type="button" class="btn btn--primary btn--sm" data-narr="new">${icon('plus')}<span>${esc(t('admin.addNarration'))}</span></button></div>
        <p class="muted small">${esc(t('admin.narrationsHint'))}</p>
        ${NARRATION_TYPES.map((type) => {
          const list = nars.filter((n) => n.type === type);
          return `<section class="narr-group"><h3>${esc(t(`narr.${type}`))} <span class="count-badge">${list.length}</span></h3>
            ${list.length ? `<ul class="narr-admin">${list.map((n) => {
              const p = pts.find((x) => x.id === n.pointId);
              return `<li><div><p>${esc(n.text.es)}</p><p class="muted small">${esc(triggerLabel(n, p))} · ${['en', 'pt'].map((l) => `${l.toUpperCase()} ${n.text[l] ? '✓' : '—'}`).join(' · ')}</p></div>
                <span class="ep-actions"><button type="button" class="icon-btn icon-btn--sm" data-narr="${n.id}" aria-label="${esc(t('admin.edit'))}">${icon('pencil')}</button>
                <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del-narr="${n.id}" aria-label="${esc(t('admin.delete'))}">${icon('trash-2')}</button></span></li>`;
            }).join('')}</ul>` : `<p class="muted small">${esc(t('admin.noneYet'))}</p>`}</section>`;
        }).join('')}
      </div>`;
    }
    if (k === 'challenges') {
      const chs = catalog.challengesOf(exp.id);
      return `<div class="panel-stack">
        <div class="section-head"><h2 class="panel-title">${esc(t('admin.tab.challenges'))}</h2><button type="button" class="btn btn--primary btn--sm" data-ch="new" ${pts.length ? '' : 'disabled'}>${icon('plus')}<span>${esc(t('admin.addChallenge'))}</span></button></div>
        <p class="muted small">${esc(t('admin.challengesHint'))}</p>
        ${chs.length ? `<ul class="narr-admin">${chs.map((c) => {
          const p = pts.find((x) => x.id === c.pointId);
          return `<li><div><p><strong>${esc(c.question.es)}</strong></p><ol class="opt-list">${c.options.map((o, i) => `<li class="${i === c.correctIndex ? 'is-correct' : ''}">${esc(o.es)}${i === c.correctIndex ? ` ${icon('circle-check')}<span class="sr-only">${esc(t('admin.correct'))}</span>` : ''}</li>`).join('')}</ol>
            <p class="muted small">${esc(p ? loc(p.name) : '—')} · +${c.points} ${esc(t('common.pts'))}</p></div>
            <span class="ep-actions"><button type="button" class="icon-btn icon-btn--sm" data-ch="${c.id}" aria-label="${esc(t('admin.edit'))}">${icon('pencil')}</button>
            <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del-ch="${c.id}" aria-label="${esc(t('admin.delete'))}">${icon('trash-2')}</button></span></li>`;
        }).join('')}</ul>` : `<p class="muted">${esc(t('admin.noChallenges'))}</p>`}
      </div>`;
    }
    if (k === 'access') {
      const a = exp.accessibility || {};
      const ta = (name, label) => `<div class="field span-2"><label class="field-label" for="ac-${name}">${esc(label)}</label><textarea id="ac-${name}" name="${name}" rows="2" maxlength="300">${esc(a[name]?.es || '')}</textarea></div>`;
      return `<form class="form form--grid" data-form="access" novalidate>
        <div class="field"><label class="field-label" for="ac-slope">${esc(t('detail.slope'))}</label><select id="ac-slope" name="slope">${['low', 'medium', 'high', 'unknown'].map((s) => `<option value="${s}" ${a.slope === s ? 'selected' : ''}>${esc(t(`slope.${s}`))}</option>`).join('')}</select></div>
        <label class="check span-1"><input type="checkbox" name="verified" ${a.verified ? 'checked' : ''}><span>${esc(t('admin.f.verified'))}</span></label>
        ${ta('terrain', t('detail.terrain'))}${ta('surface', t('detail.surface'))}${ta('obstacles', t('detail.obstacles'))}${ta('services', t('detail.services'))}
        <p class="notice notice--warn span-2">${icon('shield-question')}<span>${esc(t('admin.verifiedHint'))}</span></p>
        <div class="form-actions span-2"><button type="submit" class="btn btn--primary">${icon('save')}<span>${esc(t('common.save'))}</span></button></div>
      </form>`;
    }
    if (k === 'langs') {
      const nars = catalog.narrationsOf(exp.id);
      const chs = catalog.challengesOf(exp.id);
      const fields = [
        ['experience', exp.id, 'name', t('admin.f.name'), exp.name],
        ['experience', exp.id, 'summary', t('admin.f.summary'), exp.summary],
        ['experience', exp.id, 'description', t('admin.f.description'), exp.description, true],
        ...pts.flatMap((p) => [['point', p.id, 'name', `${t('admin.point')} · ${loc(p.name)}`, p.name], ['point', p.id, 'description', `${t('admin.point')} · ${t('admin.f.description')}`, p.description, true]]),
        ...nars.map((n) => ['narration', n.id, 'text', `${t('admin.narration')} · ${t(`narr.${n.type}`)}`, n.text, true]),
        ...chs.flatMap((c) => [['challenge', c.id, 'question', `${t('admin.challenge')} · ${t('admin.f.question')}`, c.question], ...c.options.map((o, i) => ['challenge', c.id, 'options', `${t('admin.challenge')} · ${t('admin.f.option', { n: i + 1 })}`, o, false, i])])
      ].filter((f) => f[4]?.es);
      const done = fields.filter((f) => f[4][transLang]).length;
      return `<div class="panel-stack">
        <div class="toolbar"><label class="field field--inline"><span class="field-label">${esc(t('admin.transLang'))}</span><select data-trans-lang><option value="en" ${transLang === 'en' ? 'selected' : ''}>English</option><option value="pt" ${transLang === 'pt' ? 'selected' : ''}>Português</option></select></label>
          <p class="count-text">${esc(t('admin.transProgress', { n: done, total: fields.length }))}</p></div>
        <div class="progress progress--thin" aria-hidden="true"><span style="width:${fields.length ? Math.round((done / fields.length) * 100) : 0}%"></span></div>
        <p class="muted small">${esc(t('admin.transHint'))}</p>
        <form class="trans-list" data-form="trans" novalidate>
          ${fields.map(([kind, id, field, label, value, long, index], i) => `<div class="trans-row">
            <label class="field-label" for="tr-${i}">${esc(label)}</label>
            <p class="trans-src" lang="es">${esc(value.es)}</p>
            ${long ? `<textarea id="tr-${i}" rows="2" data-kind="${kind}" data-id="${id}" data-field="${field}" ${index != null ? `data-index="${index}"` : ''} lang="${transLang}">${esc(value[transLang] || '')}</textarea>`
              : `<input id="tr-${i}" data-kind="${kind}" data-id="${id}" data-field="${field}" ${index != null ? `data-index="${index}"` : ''} value="${esc(value[transLang] || '')}" lang="${transLang}">`}
          </div>`).join('')}
        </form>
      </div>`;
    }
    // publish
    const st = exp.status;
    return `<div class="publish-grid">
      <section class="panel" aria-labelledby="chk-title">
        <h2 id="chk-title" class="panel-title">${esc(t('admin.checklist'))}</h2>
        <ul class="checklist">
          ${['admin.issue.name', 'admin.issue.description', 'admin.issue.category', 'admin.issue.difficulty', 'admin.issue.duration', 'admin.issue.distance', 'admin.issue.route', 'admin.issue.points', 'admin.issue.pointData']
            .map((key) => `<li class="${issues.includes(key) ? 'is-bad' : 'is-ok'}">${icon(issues.includes(key) ? 'circle-x' : 'circle-check')}<span>${esc(t(`${key}.ok`))}</span><span class="sr-only">: ${esc(t(issues.includes(key) ? 'admin.pending' : 'admin.completed'))}</span></li>`).join('')}
        </ul>
        <p class="muted small">${esc(t('admin.checklistNote', { n: catalog.narrationsOf(exp.id).length, c: catalog.challengesOf(exp.id).length }))}</p>
        <div class="publish-actions">
          <p>${esc(t('admin.currentStatus'))}: ${statusBadge(st)}</p>
          ${['draft', 'unpublished'].includes(st) ? `<button type="button" class="btn btn--primary" data-status="publish" ${issues.length ? 'aria-describedby="pub-block"' : ''}>${icon('globe')}<span>${esc(t('admin.publish'))}</span></button>` : ''}
          ${st === 'published' ? `<button type="button" class="btn btn--outline" data-status="unpublish">${icon('eye-off')}<span>${esc(t('admin.unpublish'))}</span></button>` : ''}
          <button type="button" class="btn btn--ghost" data-status="archive">${icon('archive')}<span>${esc(t('admin.archive'))}</span></button>
          ${issues.length && st !== 'published' ? `<p id="pub-block" class="warn-text small">${esc(t('admin.publishBlocked'))}</p>` : ''}
        </div>
      </section>
      <section class="panel" aria-labelledby="prev-title">
        <h2 id="prev-title" class="panel-title">${esc(t('admin.previewTitle'))}</h2>
        <div class="preview-card">${expCard(exp, { showFav: false, brand: catalog.getOperator(opId).primaryColor })}</div>
        ${st === 'published' ? `<button type="button" class="btn btn--outline btn--sm" data-action="view-public">${icon('external-link')}<span>${esc(t('admin.viewPublic'))}</span></button>` : `<p class="muted small">${esc(t('admin.notPublicYet'))}</p>`}
      </section>
    </div>`;
  }

  function triggerLabel(n, p) {
    if (n.trigger.kind === 'start') return t('trigger.start');
    if (n.trigger.kind === 'end') return t('trigger.end');
    if (n.trigger.kind === 'zone') return t('trigger.zone', { r: n.trigger.radius });
    return `${t(`trigger.${n.trigger.kind}`)} · ${p ? loc(p.name) : '—'}`;
  }

  /* ---------- Mapa del editor ---------- */
  function mountRouteMap() {
    const pts = catalog.pointsOf(exp.id);
    const el = root.querySelector('#editor-map');
    map = createMap(el, { onTilesFailed: () => el.parentElement.insertAdjacentHTML('beforeend', offlineNotice()) });
    if (!map) { el.parentElement.insertAdjacentHTML('beforeend', offlineNotice()); return; }
    drawRoute(map, exp.route);
    addPointMarkers(map, pts.map((p) => ({ ...p, title: loc(p.name) })), () => 'pending', (p) => editPoint(p.id));
    const all = [...exp.route, ...pts.map((p) => [p.lat, p.lng])];
    if (all.length) fitTo(map, all); else map.setView([-33.4378, -70.6505], 13);
    map.getContainer().style.cursor = drawMode === 'none' ? '' : 'crosshair';
    map.on('click', (ev) => {
      const { lat, lng } = ev.latlng;
      if (drawMode === 'point') {
        admin.addPoint(exp.id, opId, { lat, lng });
        toast(t('admin.pointAdded'), { type: 'success' });
        draw();
      } else if (drawMode === 'trace') {
        admin.setRoute(exp.id, opId, [...exp.route, [lat, lng]]);
        draw();
      }
    });
  }

  /* ---------- Modales de edición ---------- */
  async function editPoint(id) {
    const p = catalog.pointsOf(exp.id).find((x) => x.id === id);
    if (!p) return;
    await openModal({
      title: t('admin.editPoint', { name: loc(p.name) }), labelledIcon: 'map-pin', size: 'lg',
      body: `<form class="form form--grid" novalidate>
        <div class="field span-2"><label class="field-label" for="pe-name">${esc(t('admin.f.pointName'))}</label><input id="pe-name" name="name" value="${esc(p.name.es)}" maxlength="80"></div>
        <div class="field span-2"><label class="field-label" for="pe-desc">${esc(t('admin.f.description'))}</label><textarea id="pe-desc" name="description" rows="3" maxlength="600">${esc(p.description?.es || '')}</textarea></div>
        <div class="field"><label class="field-label" for="pe-lat">${esc(t('admin.f.lat'))}</label><input id="pe-lat" name="lat" value="${p.lat}" inputmode="decimal"></div>
        <div class="field"><label class="field-label" for="pe-lng">${esc(t('admin.f.lng'))}</label><input id="pe-lng" name="lng" value="${p.lng}" inputmode="decimal"></div>
        <label class="check span-2"><input type="checkbox" name="special" ${p.special ? 'checked' : ''}><span>${esc(t('admin.f.special'))}</span></label>
        <fieldset class="fieldset span-2"><legend>${esc(t('admin.f.tags'))}</legend><div class="check-grid">${CATEGORIES.map((c) => `<label class="check"><input type="checkbox" name="tags" value="${c}" ${p.tags?.includes(c) ? 'checked' : ''}><span>${esc(catLabel(c))}</span></label>`).join('')}</div></fieldset>
      </form>`,
      actions: [{ label: t('common.cancel'), variant: 'ghost' }, { label: t('common.save'), variant: 'primary', handler: (dlg) => {
        const form = dlg.querySelector('form');
        const data = formData(form);
        data.special = form.special.checked;
        data.tags = [...form.querySelectorAll('input[name=tags]:checked')].map((i) => i.value);
        const res = admin.updatePoint(id, opId, data);
        if (res.errors) { showErrors(form, tr(res.errors)); return false; }
        toast(t('admin.saved'), { type: 'success' });
        return true;
      } }]
    }).then((r) => { if (r) draw(); });
  }

  async function editNarration(id) {
    const pts = catalog.pointsOf(exp.id);
    const n = id === 'new' ? null : catalog.narrationsOf(exp.id).find((x) => x.id === id);
    const trg = n?.trigger || {};
    const r = await openModal({
      title: t(n ? 'admin.editNarration' : 'admin.addNarration'), labelledIcon: 'file-audio', size: 'lg',
      body: `<form class="form form--grid" novalidate>
        <div class="field"><label class="field-label" for="nr-type">${esc(t('admin.f.type'))}</label><select id="nr-type" name="type">${NARRATION_TYPES.map((ty) => `<option value="${ty}" ${n?.type === ty ? 'selected' : ''}>${esc(t(`narr.${ty}`))}</option>`).join('')}</select></div>
        <div class="field" data-for="point"><label class="field-label" for="nr-point">${esc(t('admin.point'))}</label><select id="nr-point" name="pointId"><option value="">—</option>${pts.map((p) => `<option value="${p.id}" ${n?.pointId === p.id ? 'selected' : ''}>${esc(loc(p.name))}</option>`).join('')}</select></div>
        <div class="field span-2"><label class="field-label" for="nr-text">${esc(t('admin.f.text'))}</label><textarea id="nr-text" name="text" rows="4" maxlength="800">${esc(n?.text.es || '')}</textarea></div>
        <fieldset class="fieldset span-2" data-for="zone"><legend>${esc(t('admin.f.zone'))}</legend><div class="form--grid">
          <div class="field"><label class="field-label" for="nr-lat">${esc(t('admin.f.lat'))}</label><input id="nr-lat" name="lat" value="${trg.lat ?? ''}" inputmode="decimal"></div>
          <div class="field"><label class="field-label" for="nr-lng">${esc(t('admin.f.lng'))}</label><input id="nr-lng" name="lng" value="${trg.lng ?? ''}" inputmode="decimal"></div>
          <div class="field"><label class="field-label" for="nr-r">${esc(t('admin.f.radius'))}</label><input id="nr-r" name="radius" type="number" min="20" max="500" value="${trg.radius ?? 80}"></div></div>
          <p class="field-hint">${esc(t('admin.f.zoneHint'))}</p></fieldset>
        <p class="form-error span-2" data-error hidden role="alert"></p>
      </form>`,
      actions: [{ label: t('common.cancel'), variant: 'ghost' }, { label: t('common.save'), variant: 'primary', handler: (dlg) => {
        const data = formData(dlg.querySelector('form'));
        try { admin.saveNarration(exp.id, opId, { ...data, id: n?.id }); return true; } catch (err) {
          const e = dlg.querySelector('[data-error]'); e.hidden = false; e.textContent = t(err.message); return false;
        }
      } }],
      onMount: (dlg) => {
        const sync = () => {
          const ty = dlg.querySelector('#nr-type').value;
          dlg.querySelector('[data-for="point"]').hidden = !['approach', 'arrival'].includes(ty);
          dlg.querySelector('[data-for="zone"]').hidden = ty !== 'segment';
        };
        dlg.querySelector('#nr-type').addEventListener('change', sync); sync();
      }
    });
    if (r) { toast(t('admin.saved'), { type: 'success' }); draw(); }
  }

  async function editChallenge(id) {
    const pts = catalog.pointsOf(exp.id);
    const c = id === 'new' ? null : catalog.challengesOf(exp.id).find((x) => x.id === id);
    const opts = c ? c.options.map((o) => o.es) : ['', '', ''];
    while (opts.length < 4) opts.push('');
    const r = await openModal({
      title: t(c ? 'admin.editChallenge' : 'admin.addChallenge'), labelledIcon: 'puzzle', size: 'lg',
      body: `<form class="form form--grid" novalidate>
        <div class="field"><label class="field-label" for="cq-point">${esc(t('admin.point'))}</label><select id="cq-point" name="pointId">${pts.map((p) => `<option value="${p.id}" ${c?.pointId === p.id ? 'selected' : ''}>${esc(loc(p.name))}</option>`).join('')}</select></div>
        <div class="field"><label class="field-label" for="cq-pts">${esc(t('admin.f.points'))}</label><input id="cq-pts" name="points" type="number" min="5" max="50" value="${c?.points ?? 20}"></div>
        <div class="field span-2"><label class="field-label" for="cq-q">${esc(t('admin.f.question'))}</label><input id="cq-q" name="question" value="${esc(c?.question.es || '')}" maxlength="200"></div>
        <fieldset class="fieldset span-2"><legend>${esc(t('admin.f.options'))}</legend>
          ${opts.map((o, i) => `<div class="opt-edit"><label class="check"><input type="radio" name="correctIndex" value="${i}" ${(c?.correctIndex ?? 0) === i ? 'checked' : ''}><span class="sr-only">${esc(t('admin.markCorrect', { n: i + 1 }))}</span></label>
            <label class="sr-only" for="cq-o${i}">${esc(t('admin.f.option', { n: i + 1 }))}</label><input id="cq-o${i}" name="options" value="${esc(o)}" placeholder="${esc(t('admin.f.option', { n: i + 1 }))}" maxlength="120"></div>`).join('')}
          <p class="field-hint">${esc(t('admin.f.optionsHint'))}</p></fieldset>
        <p class="form-error span-2" data-error hidden role="alert"></p>
      </form>`,
      actions: [{ label: t('common.cancel'), variant: 'ghost' }, { label: t('common.save'), variant: 'primary', handler: (dlg) => {
        const form = dlg.querySelector('form');
        const raw = [...form.querySelectorAll('input[name=options]')].map((i) => i.value.trim());
        const checked = Number(form.querySelector('input[name=correctIndex]:checked')?.value ?? -1);
        // Se reindexa la respuesta correcta al descartar alternativas vacías.
        const filled = raw.map((v, i) => [v, i]).filter(([v]) => v);
        const correctIndex = filled.findIndex(([, i]) => i === checked);
        try {
          admin.saveChallenge(exp.id, opId, { id: c?.id, pointId: form.pointId.value, points: form.points.value, question: form.question.value, options: filled.map(([v]) => v), correctIndex });
          return true;
        } catch (err) { const e = form.querySelector('[data-error]'); e.hidden = false; e.textContent = t(err.message); return false; }
      } }]
    });
    if (r) { toast(t('admin.saved'), { type: 'success' }); draw(); }
  }

  const tr = (errors) => Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

  draw();

  const offs = [
    on(root, 'click', '[data-tab]', (ev, b) => { tab = b.dataset.tab; drawMode = 'none'; draw(true); }),
    on(root, 'keydown', '[role=tab]', (ev) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(ev.key)) return;
      ev.preventDefault();
      const i = TABS.indexOf(tab);
      tab = TABS[(i + (ev.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
      draw(true);
    }),
    on(root, 'submit', '[data-form="general"]', (ev, form) => {
      ev.preventDefault();
      const data = formData(form);
      data.categories = [...form.querySelectorAll('input[name=categories]:checked')].map((i) => i.value);
      const res = admin.updateGeneral(exp.id, opId, data);
      if (res.errors) { showErrors(form, tr(res.errors)); return; }
      toast(t('admin.saved'), { type: 'success' });
      draw();
    }),
    on(root, 'submit', '[data-form="access"]', (ev, form) => {
      ev.preventDefault();
      const d = formData(form);
      admin.updateFields(exp.id, opId, (e) => ({
        accessibility: {
          slope: d.slope, verified: form.verified.checked,
          ...Object.fromEntries(['terrain', 'surface', 'obstacles', 'services'].map((k) => [k, { ...(e.accessibility?.[k] || {}), es: d[k] || '' }]))
        }
      }));
      toast(t('admin.saved'), { type: 'success' });
      draw();
    }),
    on(root, 'submit', '[data-form="add-point"]', (ev, form) => {
      ev.preventDefault();
      const d = formData(form);
      try { admin.addPoint(exp.id, opId, d); toast(t('admin.pointAdded'), { type: 'success' }); draw(); }
      catch (err) { showErrors(form, { lat: t(err.message) }); }
    }),
    on(root, 'click', '[data-mode]', (ev, b) => { drawMode = drawMode === b.dataset.mode ? 'none' : b.dataset.mode; draw(); announce(t(drawMode === 'point' ? 'admin.modePoint' : drawMode === 'trace' ? 'admin.modeTrace' : 'admin.modeNone')); }),
    on(root, 'click', '[data-route]', async (ev, b) => {
      const a = b.dataset.route;
      if (a === 'undo') admin.setRoute(exp.id, opId, exp.route.slice(0, -1));
      if (a === 'from-points') admin.setRoute(exp.id, opId, catalog.pointsOf(exp.id).map((p) => [p.lat, p.lng]));
      if (a === 'clear') {
        if (!(await confirmDialog({ title: t('admin.clearRoute'), message: t('admin.clearRouteText'), danger: true, icon: 'eraser' }))) return;
        admin.setRoute(exp.id, opId, []);
      }
      draw();
    }),
    on(root, 'click', '[data-move]', (ev, b) => { admin.movePoint(b.dataset.id, opId, Number(b.dataset.move)); draw(); }),
    on(root, 'click', '[data-edit-point]', (ev, b) => editPoint(b.dataset.editPoint)),
    on(root, 'click', '[data-del-point]', async (ev, b) => {
      const p = catalog.pointsOf(exp.id).find((x) => x.id === b.dataset.delPoint);
      if (!(await confirmDialog({ title: t('admin.deletePoint', { name: loc(p.name) }), message: t('admin.deletePointText'), danger: true, icon: 'trash-2' }))) return;
      admin.removePoint(p.id, opId); toast(t('admin.deleted'), { type: 'success' }); draw();
    }),
    on(root, 'click', '[data-narr]', (ev, b) => editNarration(b.dataset.narr)),
    on(root, 'click', '[data-del-narr]', async (ev, b) => {
      if (!(await confirmDialog({ title: t('admin.delete'), message: t('admin.deleteNarrText'), danger: true, icon: 'trash-2' }))) return;
      admin.removeNarration(b.dataset.delNarr, opId); draw();
    }),
    on(root, 'click', '[data-ch]', (ev, b) => editChallenge(b.dataset.ch)),
    on(root, 'click', '[data-del-ch]', async (ev, b) => {
      if (!(await confirmDialog({ title: t('admin.delete'), message: t('admin.deleteChText'), danger: true, icon: 'trash-2' }))) return;
      admin.removeChallenge(b.dataset.delCh, opId); draw();
    }),
    on(root, 'change', '[data-trans-lang]', (ev) => { transLang = ev.target.value; draw(); }),
    on(root, 'change', '[data-form="trans"] [data-kind]', (ev) => {
      const el = ev.target;
      admin.saveTranslation(opId, { kind: el.dataset.kind, id: el.dataset.id, field: el.dataset.field, index: el.dataset.index, lang: transLang, value: el.value });
      toast(t('admin.transSaved'), { type: 'success', timeout: 1800 });
    }),
    on(root, 'click', '[data-status]', async (ev, b) => {
      const action = b.dataset.status;
      if (['unpublish', 'archive'].includes(action)) {
        const ok = await confirmDialog({ title: t(`admin.confirm.${action}`), message: t(`admin.confirm.${action}.text`, { name: loc(exp.name) }), danger: action === 'archive' });
        if (!ok) return;
      }
      try {
        const res = admin.changeStatus(exp.id, opId, action);
        toast(t(`admin.done.${action}`, { name: loc(exp.name), status: t(`expStatus.${res.status}`) }), { type: 'success' });
        if (action === 'archive') app.navigate('/admin/experiencias'); else draw();
      } catch (err) {
        toast(err.issues ? t('admin.publishBlocked') : t(err.message), { type: 'error' });
      }
    }),
    on(root, 'click', '[data-action="view-public"]', () => { app.setOperator(opId); window.open(`#/experiencia/${exp.id}`, '_blank', 'noopener'); })
  ];
  return () => { offs.forEach((f) => f()); map?.remove(); };
}
