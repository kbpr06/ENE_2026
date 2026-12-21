// BO-07. Editor de experiencias: información general, puntos ordenados y trazado, desafíos y publicación (RF-07).
import { app } from '../../app.js';
import { esc, icon, on, openModal, confirmDialog, toast, showErrors, formData, refreshIcons, announce } from '../../core/dom.js';
import { formatNumber } from '../../core/format.js';
import * as admin from '../../services/admin.js';
import * as catalog from '../../services/catalog.js';
import { routeLengthKm } from '../../services/geo.js';
import { createMap, drawRoute, addPointMarkers, fitTo, offlineNotice } from '../../components/map.js';
import { expCard } from '../../components/cards.js';
import { statusBadge, changeStatus } from './experiences.js';
import { CATEGORIES, TYPES } from '../../config.js';

const TABS = [['general', 'General', 'info'], ['route', 'Puntos y trazado', 'route'], ['challenges', 'Desafíos', 'puzzle'], ['publish', 'Publicación', 'globe']];
const MODE_TEXT = {
  none: 'Usa los botones para agregar puntos o dibujar el trazado sobre el mapa.',
  point: 'Modo agregar punto: haz clic en el mapa para ubicar un nuevo punto.',
  trace: 'Modo dibujar trazado: cada clic agrega un vértice al final del trazado.'
};

export default function editor(root, { params }) {
  let exp;
  try { exp = admin.experience(params.id); } catch (err) {
    root.innerHTML = `<section class="admin-page"><div class="empty">${icon('file-x', 'empty-icon')}<h1>Experiencia no encontrada</h1><p>${esc(err.message)}</p><a class="btn btn--primary" href="#/admin/experiencias">Volver a experiencias</a></div></section>`;
    return;
  }
  let tab = 'general', mode = 'none', map = null;

  function draw(focusTab = false) {
    map?.remove(); map = null;
    exp = admin.experience(params.id);
    const issues = catalog.publicationIssues(exp);
    root.innerHTML = `
    <section class="admin-page">
      <nav class="crumbs" aria-label="Ruta de navegación"><a href="#/admin/experiencias">${icon('arrow-left')}Experiencias</a></nav>
      <header class="page-head"><div><p class="eyebrow">Editor</p><h1>${esc(exp.name)}</h1>
        <p class="page-lead">${statusBadge(exp.status)} ${issues.length ? `<span class="warn-text">${issues.length} requisitos pendientes para publicar</span>` : `<span class="ok-text">${icon('circle-check')}Lista para publicar</span>`}</p></div></header>
      <div class="tabs tabs--scroll" role="tablist" aria-label="Secciones del editor">
        ${TABS.map(([k, l, ic]) => `<button type="button" role="tab" id="et-${k}" aria-controls="ep-${k}" aria-selected="${tab === k}" tabindex="${tab === k ? 0 : -1}" data-tab="${k}">${icon(ic)}<span>${l}</span></button>`).join('')}
      </div>
      <div role="tabpanel" id="ep-${tab}" aria-labelledby="et-${tab}" class="tab-panel">${panel(issues)}</div>
    </section>`;
    refreshIcons(root);
    if (tab === 'route') mountMap();
    if (focusTab) root.querySelector(`#et-${tab}`)?.focus();
  }

  function panel(issues) {
    if (tab === 'general') {
      const sel = (name, label, opts) => `<div class="field"><label class="field-label" for="g-${name}">${label}</label><select id="g-${name}" name="${name}"><option value="">Selecciona…</option>${Object.entries(opts).map(([v, l]) => `<option value="${v}" ${exp[name] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
      return `<form class="form form--grid" data-form="general" novalidate>
        <div class="field span-2"><label class="field-label" for="g-name">Nombre</label><input id="g-name" name="name" value="${esc(exp.name)}" maxlength="80" required></div>
        <div class="field span-2"><label class="field-label" for="g-description">Descripción</label><textarea id="g-description" name="description" rows="4" maxlength="800">${esc(exp.description)}</textarea></div>
        ${sel('category', 'Categoría', CATEGORIES)}
        ${sel('type', 'Tipo', TYPES)}
        <div class="field"><label class="field-label" for="g-dur">Duración estimada (min)</label><input id="g-dur" name="durationMin" type="number" min="10" max="300" step="5" value="${esc(exp.durationMin)}" inputmode="numeric"></div>
        <div class="field"><span class="field-label">Distancia</span><p class="readonly">${esc(formatNumber(routeLengthKm(exp.route)))} km <span class="muted small">(calculada desde el trazado)</span></p></div>
        <div class="form-actions span-2"><button type="submit" class="btn btn--primary">${icon('save')}<span>Guardar</span></button></div>
      </form>`;
    }
    if (tab === 'route') {
      const pts = exp.points;
      const btn = (m, ic, l) => `<button type="button" class="btn btn--sm ${mode === m ? 'btn--primary' : 'btn--outline'}" data-mode="${m}" aria-pressed="${mode === m}">${icon(ic)}<span>${l}</span></button>`;
      return `<div class="editor-route">
        <div class="map-col">
          <div class="map-toolbar" role="toolbar" aria-label="Herramientas del trazado">
            ${btn('point', 'map-pin-plus', 'Agregar punto en el mapa')}
            ${btn('trace', 'pen-line', 'Dibujar trazado')}
            <button type="button" class="btn btn--sm btn--ghost" data-route="from-points" ${pts.length >= 2 ? '' : 'disabled'}>${icon('waypoints')}<span>Unir puntos en orden</span></button>
            <button type="button" class="btn btn--sm btn--ghost" data-route="undo" ${exp.route.length ? '' : 'disabled'}>${icon('undo-2')}<span>Deshacer vértice</span></button>
            <button type="button" class="btn btn--sm btn--ghost" data-route="clear" ${exp.route.length ? '' : 'disabled'}>${icon('eraser')}<span>Borrar trazado</span></button>
          </div>
          <div class="map-box"><div id="editor-map" class="map map--editor" role="region" aria-label="Mapa del editor de recorrido"></div></div>
          <p class="muted small" aria-live="polite">${icon('info')}<span>${MODE_TEXT[mode]}</span></p>
          <p class="route-stats"><strong>Trazado: ${esc(formatNumber(routeLengthKm(exp.route)))} km</strong> · ${exp.route.length} vértices</p>
        </div>
        <section class="points-col" aria-labelledby="pts-title">
          <div class="section-head"><h2 id="pts-title" class="panel-title">Puntos de interés <span class="count-badge">${pts.length}</span></h2>
            <button type="button" class="btn btn--sm btn--primary" data-point="new">${icon('plus')}<span>Agregar por coordenadas</span></button></div>
          ${pts.length ? `<ol class="edit-points">${pts.map((p, i) => `<li>
            <span class="stop-n" aria-hidden="true">${i + 1}</span>
            <span class="ep-text"><strong>${esc(p.name)}</strong><small>${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}${p.description ? '' : ' · <span class="warn-text">Sin descripción</span>'}</small></span>
            <span class="ep-actions">
              <button type="button" class="icon-btn icon-btn--sm" data-move="-1" data-id="${esc(p.id)}" ${i === 0 ? 'disabled' : ''} aria-label="Subir ${esc(p.name)}">${icon('arrow-up')}</button>
              <button type="button" class="icon-btn icon-btn--sm" data-move="1" data-id="${esc(p.id)}" ${i === pts.length - 1 ? 'disabled' : ''} aria-label="Bajar ${esc(p.name)}">${icon('arrow-down')}</button>
              <button type="button" class="icon-btn icon-btn--sm" data-point="${esc(p.id)}" aria-label="Editar ${esc(p.name)}">${icon('pencil')}</button>
              <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del-point="${esc(p.id)}" aria-label="Eliminar ${esc(p.name)}">${icon('trash-2')}</button>
            </span></li>`).join('')}</ol>` : '<p class="muted">Aún no hay puntos. Agrega al menos uno con coordenadas y descripción.</p>'}
          <p class="muted small">El orden de la lista define el orden del recorrido. Cada punto debe quedar a menos de 30 m del trazado para registrarse como visitado.</p>
        </section>
      </div>`;
    }
    if (tab === 'challenges') {
      return `<div class="panel-stack">
        <div class="section-head"><h2 class="panel-title">Desafíos de selección simple</h2><button type="button" class="btn btn--primary btn--sm" data-ch="new" ${exp.points.length ? '' : 'disabled'}>${icon('plus')}<span>Agregar desafío</span></button></div>
        <p class="muted small">Opcionales, uno por punto. Se habilitan al visitar el punto y otorgan 20 pts si se responden correctamente.</p>
        ${exp.challenges.length ? `<ul class="narr-admin">${exp.challenges.map((c) => {
          const p = exp.points.find((x) => x.id === c.pointId);
          return `<li><div><p><strong>${esc(c.question)}</strong></p><ol class="opt-list">${c.options.map((o, i) => `<li class="${i === c.answer ? 'is-correct' : ''}">${esc(o)}${i === c.answer ? ` ${icon('circle-check')}<span class="sr-only">(correcta)</span>` : ''}</li>`).join('')}</ol>
            <p class="muted small">Punto: ${esc(p ? p.name : '—')}${c.feedback ? ` · Retroalimentación: ${esc(c.feedback)}` : ''}</p></div>
            <span class="ep-actions"><button type="button" class="icon-btn icon-btn--sm" data-ch="${esc(c.id)}" aria-label="Editar desafío">${icon('pencil')}</button>
            <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del-ch="${esc(c.id)}" aria-label="Eliminar desafío">${icon('trash-2')}</button></span></li>`;
        }).join('')}</ul>` : `<p class="muted">${exp.points.length ? 'Aún no hay desafíos.' : 'Agrega puntos antes de crear desafíos.'}</p>`}
      </div>`;
    }
    return `<div class="publish-grid">
      <section class="panel" aria-labelledby="chk-title">
        <h2 id="chk-title" class="panel-title">Requisitos de publicación</h2>
        <ul class="checklist">
          ${catalog.PUBLICATION_CHECKS.map(([k, l]) => `<li class="${issues.includes(k) ? 'is-bad' : 'is-ok'}">${icon(issues.includes(k) ? 'circle-x' : 'circle-check')}<span>${esc(l)}</span><span class="sr-only">: ${issues.includes(k) ? 'pendiente' : 'completo'}</span></li>`).join('')}
        </ul>
        <div class="publish-actions">
          <p>Estado actual: ${statusBadge(exp.status)}</p>
          ${exp.status === 'published'
            ? `<button type="button" class="btn btn--outline" data-status="unpublish">${icon('eye-off')}<span>Despublicar</span></button>`
            : `<button type="button" class="btn btn--primary" data-status="publish">${icon('globe')}<span>Publicar</span></button>`}
        </div>
      </section>
      <section class="panel" aria-labelledby="prev-title">
        <h2 id="prev-title" class="panel-title">Vista previa de la tarjeta</h2>
        <div class="preview-card">${expCard(exp, { brand: app.brand.color, linked: false })}</div>
        ${exp.status === 'published' ? `<a class="btn btn--outline btn--sm" href="#/experiencia/${esc(exp.id)}">${icon('external-link')}<span>Ver en el sitio público</span></a>` : '<p class="muted small">Se mostrará en el catálogo al publicarla.</p>'}
      </section>
    </div>`;
  }

  /* ---------- Mapa del editor ---------- */
  function mountMap() {
    const el = root.querySelector('#editor-map');
    map = createMap(el, { onTilesFailed: () => el.parentElement.insertAdjacentHTML('beforeend', offlineNotice()) });
    if (!map) { el.parentElement.insertAdjacentHTML('beforeend', offlineNotice()); return; }
    drawRoute(map, exp.route);
    addPointMarkers(map, exp.points.map((p) => ({ ...p, title: p.name })), () => 'pending', (p) => editPoint(p.id));
    const all = [...exp.route, ...exp.points.map((p) => [p.lat, p.lng])];
    if (all.length) fitTo(map, all); else map.setView([-33.4378, -70.6505], 13, { animate: false });
    map.getContainer().style.cursor = mode === 'none' ? '' : 'crosshair';
    map.on('click', (ev) => {
      const { lat, lng } = ev.latlng;
      if (mode === 'point') editPoint('new', { lat: lat.toFixed(6), lng: lng.toFixed(6) });
      else if (mode === 'trace') { admin.setRoute(exp.id, [...exp.route, [lat, lng]]); draw(); }
    });
  }

  /* ---------- Modales de edición ---------- */
  function editPoint(id, preset = {}) {
    const p = id === 'new' ? { name: '', description: '', ...preset } : exp.points.find((x) => x.id === id);
    if (!p) return;
    openModal({
      title: id === 'new' ? 'Nuevo punto de interés' : `Editar ${p.name}`, labelledIcon: 'map-pin', size: 'md',
      body: `<form class="form form--grid" novalidate>
        <div class="field span-2"><label class="field-label" for="pe-name">Nombre</label><input id="pe-name" name="name" value="${esc(p.name)}" maxlength="80"></div>
        <div class="field span-2"><label class="field-label" for="pe-desc">Descripción breve</label><textarea id="pe-desc" name="description" rows="3" maxlength="500">${esc(p.description)}</textarea></div>
        <div class="field"><label class="field-label" for="pe-lat">Latitud</label><input id="pe-lat" name="lat" value="${esc(p.lat ?? '')}" inputmode="decimal" placeholder="-33.4378"></div>
        <div class="field"><label class="field-label" for="pe-lng">Longitud</label><input id="pe-lng" name="lng" value="${esc(p.lng ?? '')}" inputmode="decimal" placeholder="-70.6505"></div>
      </form>`,
      actions: [{ label: 'Cancelar', variant: 'ghost' }, { label: 'Guardar', variant: 'primary', handler: (dlg) => {
        const form = dlg.querySelector('form');
        const res = admin.savePoint(exp.id, { ...formData(form), id: id === 'new' ? undefined : id });
        if (res.errors) { showErrors(form, res.errors); return false; }
        return true;
      } }]
    }).then((r) => { if (r === true) { toast('Punto guardado.', { type: 'success' }); draw(); } });
  }

  function editChallenge(id) {
    const c = id === 'new' ? null : exp.challenges.find((x) => x.id === id);
    const opts = c ? [...c.options] : ['', '', ''];
    while (opts.length < 4) opts.push('');
    openModal({
      title: c ? 'Editar desafío' : 'Nuevo desafío', labelledIcon: 'puzzle', size: 'lg',
      body: `<form class="form form--grid" novalidate>
        <div class="field span-2"><label class="field-label" for="cq-point">Punto asociado</label><select id="cq-point" name="pointId"><option value="">Selecciona…</option>${exp.points.map((p) => `<option value="${esc(p.id)}" ${c?.pointId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
        <div class="field span-2"><label class="field-label" for="cq-q">Pregunta</label><input id="cq-q" name="question" value="${esc(c?.question || '')}" maxlength="200"></div>
        <fieldset class="fieldset span-2"><legend>Alternativas (marca la correcta)</legend>
          ${opts.map((o, i) => `<div class="opt-edit"><label class="check"><input type="radio" name="answer" value="${i}" ${(c?.answer ?? 0) === i ? 'checked' : ''}><span class="sr-only">Alternativa ${i + 1} es la correcta</span></label>
            <label class="sr-only" for="cq-o${i}">Alternativa ${i + 1}</label><input id="cq-o${i}" name="options" value="${esc(o)}" placeholder="Alternativa ${i + 1}" maxlength="120"></div>`).join('')}
          <p class="field-hint">Entre 2 y 4 alternativas. Las vacías se descartan.</p></fieldset>
        <div class="field span-2"><label class="field-label" for="cq-fb">Retroalimentación</label><input id="cq-fb" name="feedback" value="${esc(c?.feedback || '')}" maxlength="300"></div>
      </form>`,
      actions: [{ label: 'Cancelar', variant: 'ghost' }, { label: 'Guardar', variant: 'primary', handler: (dlg) => {
        const form = dlg.querySelector('form');
        const raw = [...form.querySelectorAll('input[name=options]')].map((i) => i.value.trim());
        const checked = Number(form.querySelector('input[name=answer]:checked')?.value ?? -1);
        // La respuesta correcta se reindexa al descartar alternativas vacías.
        const filled = raw.map((v, i) => [v, i]).filter(([v]) => v);
        const res = admin.saveChallenge(exp.id, {
          id: c?.id, pointId: form.pointId.value, question: form.question.value, feedback: form.feedback.value,
          options: filled.map(([v]) => v), answer: filled.findIndex(([, i]) => i === checked)
        });
        if (res.errors) { showErrors(form, res.errors); return false; }
        return true;
      } }]
    }).then((r) => { if (r === true) { toast('Desafío guardado.', { type: 'success' }); draw(); } });
  }

  draw();

  const offs = [
    on(root, 'click', '[data-tab]', (ev, b) => { tab = b.dataset.tab; mode = 'none'; draw(true); }),
    on(root, 'keydown', '[role=tab]', (ev) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(ev.key)) return;
      ev.preventDefault();
      const i = TABS.findIndex(([k]) => k === tab);
      tab = TABS[(i + (ev.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0];
      mode = 'none';
      draw(true);
    }),
    on(root, 'submit', '[data-form="general"]', (ev, form) => {
      ev.preventDefault();
      const res = admin.updateGeneral(exp.id, formData(form));
      if (res.errors) { showErrors(form, res.errors); return; }
      toast('Información general guardada.', { type: 'success' });
      draw();
    }),
    on(root, 'click', '[data-mode]', (ev, b) => { mode = mode === b.dataset.mode ? 'none' : b.dataset.mode; draw(); announce(MODE_TEXT[mode]); }),
    on(root, 'click', '[data-route]', async (ev, b) => {
      const a = b.dataset.route;
      if (a === 'undo') admin.setRoute(exp.id, exp.route.slice(0, -1));
      if (a === 'from-points') admin.routeFromPoints(exp.id);
      if (a === 'clear') {
        if (!(await confirmDialog({ title: 'Borrar trazado', message: 'Se eliminarán todos los vértices del trazado. Los puntos se conservan.', confirmLabel: 'Borrar', danger: true, icon: 'eraser' }))) return;
        admin.setRoute(exp.id, []);
      }
      draw();
    }),
    on(root, 'click', '[data-move]', (ev, b) => { admin.movePoint(exp.id, b.dataset.id, Number(b.dataset.move)); draw(); }),
    on(root, 'click', '[data-point]', (ev, b) => editPoint(b.dataset.point)),
    on(root, 'click', '[data-del-point]', async (ev, b) => {
      const p = exp.points.find((x) => x.id === b.dataset.delPoint);
      if (!(await confirmDialog({ title: `Eliminar ${p.name}`, message: 'También se eliminará su desafío, si tiene uno.', confirmLabel: 'Eliminar', danger: true, icon: 'trash-2' }))) return;
      admin.removePoint(exp.id, p.id); toast('Punto eliminado.', { type: 'success' }); draw();
    }),
    on(root, 'click', '[data-ch]', (ev, b) => editChallenge(b.dataset.ch)),
    on(root, 'click', '[data-del-ch]', async (ev, b) => {
      if (!(await confirmDialog({ title: 'Eliminar desafío', message: 'Esta acción no se puede deshacer.', confirmLabel: 'Eliminar', danger: true, icon: 'trash-2' }))) return;
      admin.removeChallenge(exp.id, b.dataset.delCh); draw();
    }),
    on(root, 'click', '[data-status]', async (ev, b) => { if (await changeStatus(exp, b.dataset.status)) draw(); })
  ];
  return () => { offs.forEach((f) => f()); map?.remove(); };
}
