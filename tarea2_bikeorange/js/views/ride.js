// BO-07. Recorrido activo (simulación de desplazamiento) y BO-08. Ficha del punto turístico con desafío.
import { app } from '../app.js';
import { t, loc, locInfo, formatNumber, formatDuration } from '../core/i18n.js';
import { esc, icon, on, openModal, confirmDialog, toast, announce, refreshIcons, isModalOpen } from '../core/dom.js';
import { illustration } from '../components/graphics.js';
import { createMap, drawRoute, addPointMarkers, pointIcon, riderIcon, addZones, fitTo, offlineNotice, mapAvailable } from '../components/map.js';
import * as catalog from '../services/catalog.js';
import * as rideSvc from '../services/ride.js';
import { pointAt, project } from '../services/geo.js';
import { guide } from '../services/audio-instance.js';
import { autoPlays } from '../services/audioguide.js';
import { hasReward, rewardKey } from '../services/gamification.js';
import { openAccessibilityPanel } from '../components/layout.js';
import { LANGS, LANG_NAMES, REWARDS } from '../config.js';
import { catLabel } from '../components/cards.js';

const STEP_M = 50;

export default function ride(root) {
  const run = rideSvc.getActive(app.owner);
  if (!run) {
    root.innerHTML = `<section class="page"><div class="container"><div class="empty">${icon('bike', 'empty-icon')}<h1>${esc(t('ride.noneTitle'))}</h1><p>${esc(t('ride.noneText'))}</p><a class="btn btn--primary" href="#/explorar">${esc(t('home.ctaExplore'))}</a></div></div></section>`;
    return;
  }
  const exp = catalog.getExperience(run.experienceId);
  if (!exp) { rideSvc.discard(run); app.navigate('/explorar'); return; }
  app.applyEnvironment(exp.operatorId);
  const op = catalog.getOperator(exp.operatorId);
  const opS = app.opSettings(exp.operatorId);
  const model = catalog.routeModel(exp);
  const { route, points } = model;
  const narrations = catalog.narrationsOf(exp.id);
  const challenges = run.config.challenges ? catalog.challengesOf(exp.id) : [];
  const fresh = sessionStorage.getItem('bo_ride_fresh') === '1';
  sessionStorage.removeItem('bo_ride_fresh');

  let map = null, rider = null, markers = [], timer = null, autoTimer = null, saveCounter = 0, transcriptId = null;

  /* ---------- Estructura ---------- */
  root.innerHTML = `
  <div class="ride" data-status="${run.status}">
    <header class="ride-top">
      <a class="icon-btn" href="#/experiencia/${esc(exp.id)}" aria-label="${esc(t('ride.exit'))}" title="${esc(t('ride.exit'))}">${icon('arrow-left')}</a>
      <div class="ride-title">
        <p class="eyebrow">${esc(op.name)} · <span class="sim-badge">${icon('flask-conical')}${esc(t('ride.simMode'))}</span></p>
        <h1>${esc(loc(exp.name))}</h1>
      </div>
      <button type="button" class="icon-btn" data-action="settings" aria-label="${esc(t('ride.audioSettings'))}" title="${esc(t('ride.audioSettings'))}">${icon('settings-2')}</button>
      <button type="button" class="icon-btn" data-action="a11y" aria-label="${esc(t('a11y.open'))}">${icon('accessibility')}</button>
    </header>

    <section class="ride-metrics" aria-label="${esc(t('ride.metrics'))}">
      <div class="metric"><span class="metric-label">${esc(t('ride.time'))}</span><span class="metric-value" data-m="time">00:00</span></div>
      <div class="metric"><span class="metric-label">${esc(t('ride.distance'))}</span><span class="metric-value" data-m="dist">0,0</span></div>
      <div class="metric"><span class="metric-label">${esc(t('ride.speed'))}</span><span class="metric-value" data-m="speed">0,0</span></div>
      <div class="metric"><span class="metric-label">${esc(t('ride.avg'))}</span><span class="metric-value" data-m="avg">0,0</span></div>
      <div class="metric metric--wide">
        <span class="metric-label" id="prog-label">${esc(t('ride.progress'))}</span>
        <div class="progress" role="progressbar" aria-labelledby="prog-label" aria-valuemin="0" aria-valuemax="${points.length}" aria-valuenow="0" data-m="progbar"><span></span></div>
        <span class="metric-sub" data-m="stops"></span>
      </div>
    </section>

    <div class="ride-body">
      <div class="ride-map-col">
        <div class="map-box map-box--ride">
          <div id="ride-map" class="map" role="region" aria-label="${esc(t('map.labelRide'))}"></div>
          ${mapAvailable() ? '' : offlineNotice()}
          <p class="map-legend" aria-hidden="true"><span><i class="lg lg-rider"></i>${esc(t('map.you'))}</span><span><i class="lg lg-next"></i>${esc(t('map.next'))}</span><span><i class="lg lg-pending"></i>${esc(t('map.pending'))}</span><span><i class="lg lg-visited"></i>${esc(t('map.visited'))}</span></p>
        </div>
        <section class="sim-panel" aria-labelledby="sim-title">
          <h2 id="sim-title" class="sim-title">${icon('joystick')}${esc(t('ride.simTitle'))}</h2>
          <p class="muted small">${esc(t('ride.simHelp', { speed: opS.simSpeedKmh }))}</p>
          <div class="sim-controls">
            <button type="button" class="btn btn--outline" data-action="back" aria-keyshortcuts="ArrowLeft">${icon('chevrons-left')}<span>${esc(t('ride.back50'))}</span></button>
            <button type="button" class="btn btn--outline" data-action="fwd" aria-keyshortcuts="ArrowRight">${icon('chevrons-right')}<span>${esc(t('ride.fwd50'))}</span></button>
            <button type="button" class="btn btn--outline" data-action="next-stop">${icon('skip-forward')}<span>${esc(t('ride.toNext'))}</span></button>
            <button type="button" class="btn btn--outline" data-action="auto" aria-pressed="false">${icon('fast-forward')}<span>${esc(t('ride.auto'))}</span></button>
          </div>
          <p class="small muted">${icon('keyboard')}<span>${esc(t('ride.keysHelp'))}</span></p>
        </section>
      </div>

      <aside class="ride-panel">
        <section class="next-card" aria-live="polite" data-next></section>

        <section class="audio-card" aria-labelledby="audio-title">
          <h2 id="audio-title" class="panel-title">${icon('headphones')}${esc(t('audio.title'))}</h2>
          <div data-audio-notice></div>
          <div class="player" data-player></div>
          <details class="narr-list">
            <summary>${esc(t('audio.available'))}</summary>
            <ul data-narrations></ul>
          </details>
        </section>

        <section class="stops-card" aria-labelledby="stops-title">
          <h2 id="stops-title" class="panel-title">${icon('list-ordered')}${esc(t('ride.stopsTitle'))}</h2>
          <ol class="stop-status" data-stops></ol>
        </section>

        <div class="ride-actions">
          <button type="button" class="btn btn--outline btn--lg" data-action="toggle"></button>
          <button type="button" class="btn btn--danger btn--lg" data-action="finish">${icon('flag')}<span>${esc(t('ride.finish'))}</span></button>
        </div>
      </aside>
    </div>
  </div>`;
  refreshIcons(root);

  /* ---------- Mapa ---------- */
  map = createMap(root.querySelector('#ride-map'), {
    onTilesFailed: () => root.querySelector('.map-box').insertAdjacentHTML('beforeend', offlineNotice())
  });
  if (map) {
    drawRoute(map, route.coords);
    addZones(map, points, opS.arrivalRadius);
    markers = addPointMarkers(map, points.map((p) => ({ ...p, title: loc(p.name) })), stateOf, (p) => openPoint(p, { manual: true }));
    const L = globalThis.L;
    rider = L.marker(pointAt(route, run.s), { icon: riderIcon(), draggable: true, zIndexOffset: 1000, keyboard: false, title: t('map.you') }).addTo(map);
    rider.on('drag', (ev) => {
      const ll = ev.target.getLatLng();
      ev.target.setLatLng(pointAt(route, project(route, [ll.lat, ll.lng]).s)); // Ajuste al trazado referencial.
    });
    rider.on('dragend', (ev) => {
      const ll = ev.target.getLatLng();
      moveTo(project(route, [ll.lat, ll.lng]).s);
    });
    fitTo(map, route.coords);
  }

  function stateOf(p) {
    if (run.visited.includes(p.id)) return 'visited';
    return nextPoint()?.id === p.id ? 'next' : 'pending';
  }
  function nextPoint() { return points.find((p) => !run.visited.includes(p.id)) || null; }

  /* ---------- Narraciones ---------- */
  function narrationItem(n) {
    const info = locInfo(n.text, run.config.lang);
    const point = n.pointId ? points.find((p) => p.id === n.pointId) : null;
    return {
      id: n.id, text: info.text, lang: info.lang, fallback: info.fallback, type: n.type,
      label: `${t(`narr.${n.type}`)}${point ? ` · ${loc(point.name)}` : ''}`,
      onStart: () => rideSvc.markPlayed(run, n.id)
    };
  }
  function autoNarrate(n) {
    if (!n || !run.config.audio || !autoPlays(run.config.mode, n.type)) return;
    if (run.played.includes(n.id)) return; // RN-39
    const item = narrationItem(n);
    if (item.fallback) toast(t('audio.fallback', { lang: LANG_NAMES[run.config.lang] }), { type: 'info' });
    guide.enqueue(item);
  }
  const findNarr = (type, pointId = null) => narrations.find((n) => n.type === type && (n.pointId || null) === pointId);

  /* ---------- Movimiento y eventos ---------- */
  function moveTo(s) {
    if (run.status !== 'active') { announce(t('ride.pausedNoMove'), 'assertive'); renderAll(); return; }
    const res = rideSvc.moveTo(run, model, s, opS, { narrations });
    if (rider) rider.setLatLng(res.position || pointAt(route, run.s));
    res.events.forEach(handleEvent);
    renderAll();
  }

  function handleEvent(ev) {
    if (ev.type === 'approach') {
      autoNarrate(findNarr('approach', ev.point.id));
      announce(t('ride.approaching', { name: loc(ev.point.name) }));
    } else if (ev.type === 'zone') {
      autoNarrate(ev.narration);
    } else if (ev.type === 'arrival') {
      const rewards = rideSvc.rewardArrival(run, ev.point);
      const pts = rewards.reduce((s, r) => s + r.points, 0);
      toast(pts ? t('ride.arrivedPts', { name: loc(ev.point.name), n: pts }) : t('ride.arrived', { name: loc(ev.point.name) }), { type: pts ? 'reward' : 'success' });
      autoNarrate(findNarr('arrival', ev.point.id));
      stopAuto();
      if (!isModalOpen()) openPoint(ev.point, { rewards: pts });
    } else if (ev.type === 'allVisited') {
      autoNarrate(findNarr('final'));
      stopAuto();
      toast(t('ride.allVisited'), { type: 'success', timeout: 7000 });
    }
  }

  /* ---------- Ficha de punto turístico (BO-08) ---------- */
  function openPoint(p, { rewards = 0, manual = false } = {}) {
    const ch = challenges.find((c) => c.pointId === p.id);
    const visited = run.visited.includes(p.id);
    const nArr = findNarr('arrival', p.id);
    const answer = ch ? run.answers[ch.id] : null;
    const earnedBefore = ch ? hasReward(run.ownerId, rewardKey.challenge(ch.id)) : false;
    const challengeHtml = !ch ? '' : !visited
      ? `<p class="notice">${icon('lock')}<span>${esc(t('point.challengeLocked'))}</span></p>`
      : `<form class="challenge" data-ch="${esc(ch.id)}" novalidate>
          <fieldset ${answer ? 'disabled' : ''}>
            <legend><span class="challenge-head">${icon('puzzle')}${esc(t('point.challenge'))}<span class="pts">${earnedBefore && !answer ? esc(t('point.alreadyEarned')) : `+${ch.points} ${esc(t('common.pts'))}`}</span></span>
            <span class="challenge-q">${esc(loc(ch.question, run.config.lang))}</span></legend>
            ${ch.options.map((o, i) => {
              const cls = answer ? (i === ch.correctIndex ? 'is-correct' : i === answer.choice ? 'is-wrong' : '') : '';
              return `<label class="option ${cls}"><input type="radio" name="opt" value="${i}" ${answer?.choice === i ? 'checked' : ''}><span>${esc(loc(o, run.config.lang))}</span>${cls === 'is-correct' ? icon('circle-check') : cls === 'is-wrong' ? icon('circle-x') : ''}</label>`;
            }).join('')}
          </fieldset>
          <p class="challenge-result" role="status">${answer ? esc(answer.correct ? t('point.correct') : t('point.incorrect')) : ''}</p>
          ${answer ? '' : `<p class="small muted">${icon('hand')}<span>${esc(t('point.stopFirst'))}</span></p><button type="submit" class="btn btn--primary">${esc(t('point.check'))}</button>`}
        </form>`;
    openModal({
      title: loc(p.name), size: 'lg',
      body: `<div class="point-sheet">
        <div class="point-art">${illustration((p.tags && p.tags[0]) || exp.cover, { brand: op.primaryColor })}</div>
        <div class="point-info">
          <p class="point-flags">
            ${visited ? `<span class="tag tag--ok">${icon('circle-check')}${esc(t('point.discovered'))}</span>` : `<span class="tag">${icon('map-pin')}${esc(t(manual ? 'point.info' : 'point.pending'))}</span>`}
            ${p.special ? `<span class="tag tag--special">${icon('gem')}${esc(t('point.special'))} +${REWARDS.special}</span>` : ''}
            ${rewards ? `<span class="tag tag--reward">${icon('sparkles')}+${rewards} ${esc(t('common.pts'))}</span>` : ''}
          </p>
          <p class="muted small">${esc((p.tags || []).map(catLabel).join(' · '))}</p>
          <p>${esc(loc(p.description, run.config.lang))}</p>
          ${nArr ? `<button type="button" class="btn btn--outline btn--sm" data-play="${esc(nArr.id)}">${icon('volume-2')}<span>${esc(t('point.listen'))}</span></button>
            <details class="transcript"><summary>${esc(t('audio.transcript'))}</summary><p>${esc(locInfo(nArr.text, run.config.lang).text)}</p></details>` : ''}
          ${challengeHtml}
        </div>
      </div>`,
      actions: [{ label: t('point.continue'), variant: 'primary', icon: 'bike' }],
      onMount: (dlg) => {
        dlg.querySelector('[data-play]')?.addEventListener('click', (e) => playManual(e.currentTarget.dataset.play));
        const form = dlg.querySelector('form.challenge');
        form?.addEventListener('submit', (e) => {
          e.preventDefault();
          const sel = form.querySelector('input[name=opt]:checked');
          const result = form.querySelector('.challenge-result');
          if (!sel) { result.textContent = t('point.chooseOne'); form.querySelector('input')?.focus(); return; }
          const r = rideSvc.answerChallenge(run, ch, sel.value, catalog.challengesOf(exp.id));
          const pts = r.rewards.reduce((s, x) => s + x.points, 0);
          form.querySelector('fieldset').disabled = true;
          form.querySelectorAll('.option').forEach((lab, i) => {
            if (i === ch.correctIndex) lab.classList.add('is-correct');
            else if (i === r.choice) lab.classList.add('is-wrong');
          });
          result.textContent = r.correct ? `${t('point.correct')}${pts ? ` +${pts} ${t('common.pts')}` : ` ${t('point.noRepeatPts')}`}` : t('point.incorrect');
          form.querySelector('button[type=submit]')?.remove();
          if (pts) toast(t('point.challengePts', { n: pts }), { type: 'reward' });
          renderAll();
        });
      }
    });
  }

  function playManual(id) {
    const n = narrations.find((x) => x.id === id);
    if (!n) return;
    if (!guide.supported) { toast(t('audio.unsupported'), { type: 'warning' }); return; }
    const item = narrationItem(n);
    if (item.fallback) toast(t('audio.fallback', { lang: LANG_NAMES[run.config.lang] }), { type: 'info' });
    guide.playNow(item);
  }

  /* ---------- Renderizado de estado ---------- */
  const $ = (s) => root.querySelector(s);
  function renderMetrics() {
    const moving = run.status === 'active' && run.lastMoveAt && Date.now() - run.lastMoveAt < 3000;
    $('[data-m="time"]').textContent = formatDuration(rideSvc.elapsedMs(run));
    $('[data-m="dist"]').textContent = `${formatNumber(run.distanceM / 1000, 2)} km`;
    $('[data-m="speed"]').textContent = `${formatNumber(moving ? opS.simSpeedKmh : 0)} km/h`;
    $('[data-m="avg"]').textContent = `${formatNumber(rideSvc.avgSpeedKmh(run))} km/h`;
  }
  function renderAll() {
    renderMetrics();
    root.querySelector('.ride').dataset.status = run.status;
    const n = run.visited.length;
    const bar = $('[data-m="progbar"]');
    bar.setAttribute('aria-valuenow', String(n));
    bar.querySelector('span').style.width = `${points.length ? (n / points.length) * 100 : 0}%`;
    $('[data-m="stops"]').textContent = t('ride.stopsOf', { n, total: points.length });

    const next = nextPoint();
    const nextIdx = next ? points.indexOf(next) + 1 : 0;
    $('[data-next]').innerHTML = next
      ? `<p class="eyebrow">${esc(t('ride.nextStop'))} · ${esc(t('ride.inMeters', { m: Math.max(0, Math.round(next.s - run.s)) }))}</p>
         <h2 class="next-name">${esc(loc(next.name))}</h2>
         <p class="muted small">${esc(t('ride.stopN', { n: nextIdx, total: points.length }))}</p>
         <button type="button" class="btn btn--sm btn--ghost" data-open="${esc(next.id)}">${icon('info')}<span>${esc(t('ride.viewInfo'))}</span></button>`
      : `<p class="eyebrow">${esc(t('ride.allDoneEyebrow'))}</p><h2 class="next-name">${esc(t('ride.allVisited'))}</h2>
         <button type="button" class="btn btn--primary" data-action="finish">${icon('flag')}<span>${esc(t('ride.finishNow'))}</span></button>`;

    $('[data-stops]').innerHTML = points.map((p, i) => {
      const st = stateOf(p);
      return `<li class="stop-state stop-state--${st}"><span class="stop-n" aria-hidden="true">${st === 'visited' ? '✓' : i + 1}</span>
        <span class="stop-text"><span>${esc(loc(p.name))}</span><small>${esc(t(`map.${st}`))}${p.special ? ` · ${esc(t('point.special'))}` : ''}</small></span>
        <button type="button" class="btn btn--link btn--sm" data-open="${esc(p.id)}">${esc(t('ride.viewInfo'))}<span class="sr-only"> ${esc(loc(p.name))}</span></button></li>`;
    }).join('');

    $('[data-narrations]').innerHTML = narrations.map((nItem) => {
      const item = narrationItem(nItem);
      const played = run.played.includes(nItem.id);
      return `<li><div class="narr-row"><span class="narr-label">${esc(item.label)}${played ? ` <span class="muted small">· ${esc(t('audio.played'))}</span>` : ''}</span>
        <button type="button" class="btn btn--sm btn--ghost" data-play="${esc(nItem.id)}" ${guide.supported ? '' : 'disabled'}>${icon('play')}<span class="sr-only">${esc(t('audio.play'))} ${esc(item.label)}</span></button>
        <button type="button" class="btn btn--sm btn--link" data-transcript="${esc(nItem.id)}" aria-expanded="${transcriptId === nItem.id}">${esc(t('audio.transcript'))}</button></div>
        ${transcriptId === nItem.id ? `<p class="transcript-text">${esc(item.text)}${item.fallback ? ` <em class="muted">(${esc(t('audio.fallbackShort'))})</em>` : ''}</p>` : ''}</li>`;
    }).join('');

    const toggle = $('[data-action="toggle"]');
    toggle.innerHTML = run.status === 'active' ? `${icon('pause')}<span>${esc(t('ride.pause'))}</span>` : `${icon('play')}<span>${esc(t('ride.resume'))}</span>`;
    root.querySelectorAll('.sim-controls button').forEach((b) => { b.disabled = run.status !== 'active'; });
    if (rider?.dragging) run.status === 'active' ? rider.dragging.enable() : rider.dragging.disable();
    markers.forEach((m, i) => m.setIcon(pointIcon(i + 1, stateOf(points[i]))));
    renderAudio();
    refreshIcons(root);
  }

  function renderAudio(state = null) {
    const s = state || { status: guide.status, current: guide.current, progress: guide.progress, unlocked: guide.unlocked, supported: guide.supported };
    let notice = '';
    if (!s.supported) notice = `<p class="notice notice--warn">${icon('volume-x')}<span>${esc(t('audio.unsupported'))}</span></p>`;
    else if (!run.config.audio) notice = `<p class="notice">${icon('volume-x')}<span>${esc(t('audio.off'))}</span></p>`;
    else if (!s.unlocked) notice = `<p class="notice notice--warn">${icon('volume-2')}<span>${esc(t('audio.locked'))}</span><button type="button" class="btn btn--sm btn--primary" data-action="unlock">${esc(t('audio.enable'))}</button></p>`;
    else if (!guide.engine.hasVoice(run.config.lang)) notice = `<p class="notice notice--warn">${icon('info')}<span>${esc(t('audio.noVoice', { lang: LANG_NAMES[run.config.lang] }))}</span></p>`;
    else notice = `<p class="muted small">${esc(t('audio.modeNow', { mode: t(`mode.${run.config.mode}`), lang: LANG_NAMES[run.config.lang] }))}</p>`;
    const nEl = $('[data-audio-notice]');
    if (nEl.dataset.html !== notice) { nEl.innerHTML = notice; nEl.dataset.html = notice; }
    const cur = s.current;
    $('[data-player]').innerHTML = cur
      ? `<p class="player-label">${icon(s.status === 'paused' ? 'pause' : 'audio-lines')}<span>${esc(cur.label)}</span></p>
         <div class="progress progress--thin" aria-hidden="true"><span style="width:${Math.round(s.progress * 100)}%"></span></div>
         <div class="player-actions">
           ${s.status === 'playing' ? `<button type="button" class="btn btn--sm btn--outline" data-audio="pause">${icon('pause')}<span>${esc(t('audio.pause'))}</span></button>` : `<button type="button" class="btn btn--sm btn--outline" data-audio="resume">${icon('play')}<span>${esc(t('audio.resume'))}</span></button>`}
           <button type="button" class="btn btn--sm btn--ghost" data-audio="stop">${icon('square')}<span>${esc(t('audio.stop'))}</span></button>
         </div>
         <details class="transcript"><summary>${esc(t('audio.transcript'))}</summary><p>${esc(cur.text)}</p></details>`
      : `<p class="muted small">${esc(t('audio.idle'))}</p>`;
    refreshIcons($('[data-player]'));
    refreshIcons(nEl);
  }

  /* ---------- Controles ---------- */
  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    const b = $('[data-action="auto"]');
    if (b) b.setAttribute('aria-pressed', 'false');
  }
  function toggleAuto() {
    if (autoTimer) { stopAuto(); return; }
    if (run.status !== 'active') return;
    $('[data-action="auto"]').setAttribute('aria-pressed', 'true');
    autoTimer = setInterval(() => {
      if (isModalOpen()) return;
      if (run.s >= route.total) { stopAuto(); return; }
      moveTo(run.s + 25);
    }, 300);
  }

  async function finishRide() {
    stopAuto();
    const complete = points.every((p) => run.visited.includes(p.id));
    const ok = await confirmDialog({
      title: t(complete ? 'ride.finishTitle' : 'ride.finishEarlyTitle'),
      message: complete ? t('ride.finishText') : t('ride.finishEarlyText', { n: run.visited.length, total: points.length }),
      confirmLabel: t('ride.finish'), danger: !complete, icon: 'flag'
    });
    if (!ok) return;
    guide.stop();
    const result = rideSvc.finish(run, exp, model, { challengesTotal: catalog.challengesOf(exp.id).length });
    sessionStorage.setItem(`bo_summary_${result.entry.id}`, JSON.stringify({
      levelBefore: result.levelBefore.level, levelAfter: result.levelAfter.level, achievements: result.achievements.map((a) => a.id)
    }));
    finished = true;
    app.navigate(`/resumen/${result.entry.id}`);
  }
  let finished = false;

  function openSettings() {
    openModal({
      title: t('ride.audioSettings'), labelledIcon: 'headphones', size: 'md',
      body: `<form class="config-form">
        <label class="switch"><input type="checkbox" name="audio" ${run.config.audio ? 'checked' : ''} ${guide.supported ? '' : 'disabled'}><span class="switch-track" aria-hidden="true"></span><span class="switch-text"><span>${esc(t('config.audio'))}</span><small>${esc(t('config.audioHint'))}</small></span></label>
        <fieldset class="fieldset"><legend>${esc(t('config.mode'))}</legend>
        ${['full', 'points', 'manual'].map((m) => `<label class="radio-card"><input type="radio" name="mode" value="${m}" ${run.config.mode === m || (run.config.mode === 'off' && m === 'full') ? 'checked' : ''}><span><strong>${esc(t(`mode.${m}`))}</strong><small>${esc(t(`mode.${m}.d`))}</small></span></label>`).join('')}
        </fieldset>
        <label class="field"><span class="field-label">${esc(t('config.lang'))}</span><select name="lang">${LANGS.map((l) => `<option value="${l}" ${run.config.lang === l ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select></label>
        <p class="muted small">${esc(t('ride.settingsKeep'))}</p></form>`,
      actions: [{ label: t('common.cancel'), variant: 'ghost' }, { label: t('common.save'), variant: 'primary', handler: (dlg) => {
        const f = dlg.querySelector('form');
        rideSvc.updateConfig(run, { audio: f.audio.checked, mode: f.mode.value, lang: f.lang.value }); // RN-25
        if (run.config.audio) guide.unlock(); else guide.stop();
        renderAll();
        toast(t('ride.settingsSaved'), { type: 'success' });
      } }]
    });
  }

  const offAudio = guide.onChange((s) => renderAudio(s));
  const onKey = (ev) => {
    if (isModalOpen() || ev.target.closest('input, select, textarea')) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); moveTo(run.s + STEP_M); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); moveTo(run.s - STEP_M); }
  };
  document.addEventListener('keydown', onKey);

  const offs = [
    on(root, 'click', '[data-action="fwd"]', () => moveTo(run.s + STEP_M)),
    on(root, 'click', '[data-action="back"]', () => moveTo(run.s - STEP_M)),
    on(root, 'click', '[data-action="next-stop"]', () => { const n = nextPoint(); if (n) moveTo(n.s); }),
    on(root, 'click', '[data-action="auto"]', toggleAuto),
    on(root, 'click', '[data-action="toggle"]', () => {
      if (run.status === 'active') { stopAuto(); rideSvc.pause(run); guide.pause(); announce(t('ride.paused')); }
      else { rideSvc.resume(run); announce(t('ride.resumed')); }
      renderAll();
    }),
    on(root, 'click', '[data-action="finish"]', finishRide),
    on(root, 'click', '[data-action="settings"]', openSettings),
    on(root, 'click', '[data-action="a11y"]', () => openAccessibilityPanel()),
    on(root, 'click', '[data-action="unlock"]', () => { guide.unlock(); renderAudio(); }),
    on(root, 'click', '[data-open]', (ev, b) => { const p = points.find((x) => x.id === b.dataset.open); if (p) openPoint(p, { manual: true }); }),
    on(root, 'click', '[data-play]', (ev, b) => playManual(b.dataset.play)),
    on(root, 'click', '[data-transcript]', (ev, b) => { transcriptId = transcriptId === b.dataset.transcript ? null : b.dataset.transcript; renderAll(); root.querySelector(`[data-transcript="${b.dataset.transcript}"]`)?.focus(); }),
    on(root, 'click', '[data-audio]', (ev, b) => { const a = b.dataset.audio; if (a === 'pause') guide.pause(); else if (a === 'resume') guide.resume(); else guide.stop(); })
  ];

  // Contador de tiempo activo (RN-27) y guardado periódico (RN-33).
  timer = setInterval(() => {
    if (run.status !== 'active') return;
    rideSvc.tick(run);
    renderMetrics();
    if (++saveCounter % 5 === 0) rideSvc.persist(run);
  }, 1000);

  if (run.status === 'paused' && !fresh) toast(t('ride.recovered'), { type: 'info' });
  renderAll();
  if (fresh) {
    autoNarrate(findNarr('welcome'));
    // Si el recorrido comienza junto a un punto turístico, se registra la llegada sin exigir desplazamiento.
    setTimeout(() => { if (run.status === 'active' && !finished) moveTo(run.s); }, 700);
  }

  return () => {
    clearInterval(timer); stopAuto();
    offs.forEach((f) => f()); offAudio();
    document.removeEventListener('keydown', onKey);
    guide.stop();
    // Al salir de la vista sin finalizar, el recorrido queda pausado y recuperable.
    if (!finished && rideSvc.getActive(app.owner)?.id === run.id && run.status === 'active') rideSvc.pause(run);
    map?.remove();
  };
}
