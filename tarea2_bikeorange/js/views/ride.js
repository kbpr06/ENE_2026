// BO-04. Recorrido: mapa, marcador manual, tiempo activo, distancia simulada, progreso,
// ficha de punto y desafío; pausar, reanudar y finalizar (RF-04, RF-05).
import { app } from '../app.js';
import { esc, icon, on, openModal, confirmDialog, toast, announce, refreshIcons, isModalOpen } from '../core/dom.js';
import { formatNumber, formatDuration } from '../core/format.js';
import { createMap, drawRoute, addPointMarkers, pointIcon, riderIcon, fitTo, offlineNotice, mapAvailable } from '../components/map.js';
import * as rideSvc from '../services/ride.js';
import { project, pointAt } from '../services/geo.js';
import { applyRun } from '../services/gamification.js';
import { recordCompleted } from '../services/history.js';
import { setSummary } from './summary.js';
import { REWARDS, STEP_M } from '../config.js';

export default function ride(root) {
  const run = rideSvc.getActive();
  if (!run) {
    root.innerHTML = `<section class="page"><div class="container"><div class="empty">${icon('bike', 'empty-icon')}<h1>No hay un recorrido en curso</h1><p>Elige una experiencia del catálogo para comenzar.</p><a class="btn btn--primary" href="#/explorar">Explorar experiencias</a></div></div></section>`;
    return;
  }
  const { route, points } = run;
  let map = null, rider = null, markers = [], finished = false;
  const $ = (s) => root.querySelector(s);

  root.innerHTML = `
  <div class="ride" data-status="${run.status}">
    <header class="ride-top">
      <a class="icon-btn" href="#/experiencia/${esc(run.experienceId)}" aria-label="Salir al detalle (el recorrido queda en pausa)" title="Salir (queda en pausa)">${icon('arrow-left')}</a>
      <div class="ride-title">
        <p class="eyebrow"><span class="sim-badge">${icon('flask-conical')}Simulación</span></p>
        <h1>${esc(run.experienceName)}</h1>
      </div>
    </header>

    <section class="ride-metrics" aria-label="Estado del recorrido">
      <div class="metric"><span class="metric-label">Tiempo activo</span><span class="metric-value" data-m="time">00:00</span></div>
      <div class="metric"><span class="metric-label">Distancia simulada</span><span class="metric-value" data-m="dist">0,00 km</span></div>
      <div class="metric"><span class="metric-label">Puntos obtenidos</span><span class="metric-value" data-m="pts">0</span></div>
      <div class="metric"><span class="metric-label">Estado</span><span class="metric-value metric-value--text" data-m="status"></span></div>
      <div class="metric metric--wide">
        <span class="metric-label" id="prog-label">Progreso</span>
        <div class="progress" role="progressbar" aria-labelledby="prog-label" aria-valuemin="0" aria-valuemax="${points.length}" aria-valuenow="0" data-m="progbar"><span></span></div>
        <span class="metric-sub" data-m="stops"></span>
      </div>
    </section>

    <div class="ride-body">
      <div class="ride-map-col">
        <div class="map-box map-box--ride">
          <div id="ride-map" class="map" role="region" aria-label="Mapa del recorrido con tu posición simulada"></div>
          ${mapAvailable() ? '' : offlineNotice()}
          <p class="map-legend" aria-hidden="true"><span><i class="lg lg-rider"></i>Tu posición</span><span><i class="lg lg-next"></i>Próximo</span><span><i class="lg lg-pending"></i>Pendiente</span><span><i class="lg lg-visited"></i>Visitado ✓</span></p>
        </div>
        <section class="sim-panel" aria-labelledby="sim-title">
          <h2 id="sim-title" class="sim-title">${icon('move')}Desplazamiento simulado</h2>
          <p class="muted small">Arrastra el marcador sobre el trazado o usa estos controles. La visita se registra al alcanzar cada punto.</p>
          <div class="sim-controls">
            <button type="button" class="btn btn--outline" data-action="back" aria-keyshortcuts="ArrowLeft">${icon('chevrons-left')}<span>Retroceder ${STEP_M} m</span></button>
            <button type="button" class="btn btn--outline" data-action="fwd" aria-keyshortcuts="ArrowRight">${icon('chevrons-right')}<span>Avanzar ${STEP_M} m</span></button>
            <button type="button" class="btn btn--outline" data-action="next-stop">${icon('skip-forward')}<span>Ir al próximo punto</span></button>
          </div>
          <p class="small muted">${icon('keyboard')}<span>Teclado: flechas izquierda y derecha para retroceder o avanzar.</span></p>
          <p class="notice notice--warn small">${icon('hand')}<span>En un recorrido real, detén la bicicleta antes de interactuar con la aplicación.</span></p>
        </section>
      </div>

      <aside class="ride-panel">
        <section class="next-card" aria-live="polite" data-next></section>
        <section class="stops-card" aria-labelledby="stops-title">
          <h2 id="stops-title" class="panel-title">${icon('list-ordered')}Puntos del recorrido</h2>
          <ol class="stop-status" data-stops></ol>
        </section>
        <div class="ride-actions">
          <button type="button" class="btn btn--outline btn--lg" data-action="toggle"></button>
          <button type="button" class="btn btn--danger btn--lg" data-action="finish">${icon('flag')}<span>Finalizar</span></button>
        </div>
      </aside>
    </div>
  </div>`;

  /* ---------- Mapa ---------- */
  map = createMap($('#ride-map'), { onTilesFailed: () => $('.map-box').insertAdjacentHTML('beforeend', offlineNotice()) });
  if (map) {
    drawRoute(map, route.coords);
    markers = addPointMarkers(map, points.map((p) => ({ ...p, title: p.name })), stateOf, (p) => openPoint(p));
    const L = globalThis.L;
    rider = L.marker(rideSvc.position(run), { icon: riderIcon(), draggable: true, zIndexOffset: 1000, keyboard: false, title: 'Tu posición simulada' }).addTo(map);
    // El marcador se ajusta al trazado referencial mientras se arrastra.
    rider.on('drag', (ev) => { const ll = ev.target.getLatLng(); ev.target.setLatLng(pointAt(route, project(route, [ll.lat, ll.lng]).s)); });
    rider.on('dragend', (ev) => { const ll = ev.target.getLatLng(); moveTo(project(route, [ll.lat, ll.lng]).s); });
    fitTo(map, route.coords);
  }

  function stateOf(p) {
    if (run.visited.includes(p.id)) return 'visited';
    return rideSvc.nextPoint(run)?.id === p.id ? 'next' : 'pending';
  }
  const stateLabel = { visited: 'Visitado', next: 'Próximo destino', pending: 'Pendiente' };

  /* ---------- Movimiento ---------- */
  function moveTo(s) {
    if (run.status !== 'active') {
      announce('El recorrido está en pausa: reanúdalo para avanzar.', 'assertive');
      if (rider) rider.setLatLng(rideSvc.position(run));
      return;
    }
    const res = rideSvc.moveTo(run, s);
    if (rider) rider.setLatLng(rideSvc.position(run));
    renderAll();
    res.arrivals.forEach((p) => toast(`Llegaste a ${p.name}: +${REWARDS.visit} pts`, { type: 'reward' }));
    if (res.arrivals.length) {
      const last = res.arrivals[res.arrivals.length - 1];
      if (!isModalOpen()) openPoint(last, { arrived: true });
      if (!rideSvc.nextPoint(run)) announce('Visitaste todos los puntos. Ya puedes finalizar el recorrido.');
    }
  }

  /* ---------- Ficha del punto y desafío ---------- */
  function openPoint(p, { arrived = false } = {}) {
    const ch = run.challenges.find((c) => c.pointId === p.id);
    const visited = run.visited.includes(p.id);
    const answer = ch ? run.answers[ch.id] : null;
    const challengeHtml = !ch ? '' : !visited
      ? `<p class="notice">${icon('lock')}<span>Este punto tiene un desafío opcional. Se habilita al llegar al lugar.</span></p>`
      : `<form class="challenge" novalidate>
          <fieldset ${answer ? 'disabled' : ''}>
            <legend><span class="challenge-head">${icon('puzzle')}Desafío opcional<span class="pts">+${REWARDS.challenge} pts</span></span>
            <span class="challenge-q">${esc(ch.question)}</span></legend>
            ${ch.options.map((o, i) => {
              const cls = answer ? (i === ch.answer ? 'is-correct' : i === answer.choice ? 'is-wrong' : '') : '';
              return `<label class="option ${cls}"><input type="radio" name="opt" value="${i}" ${answer?.choice === i ? 'checked' : ''}><span>${esc(o)}</span>${cls === 'is-correct' ? icon('circle-check') : cls === 'is-wrong' ? icon('circle-x') : ''}</label>`;
            }).join('')}
          </fieldset>
          <div class="challenge-result" role="status">${answer ? feedback(ch, answer.correct) : ''}</div>
          ${answer ? '' : `<p class="small muted">${icon('info')}<span>Tienes un intento por recorrido.</span></p><button type="submit" class="btn btn--primary">Responder</button>`}
        </form>`;
    openModal({
      title: p.name, size: 'md', labelledIcon: visited ? 'circle-check' : 'map-pin',
      body: `<div class="point-info">
        <p class="point-flags">${visited ? `<span class="tag tag--ok">${icon('circle-check')}Visitado</span>` : `<span class="tag">${icon('map-pin')}Pendiente</span>`}
          ${arrived ? `<span class="tag tag--reward">${icon('sparkles')}+${REWARDS.visit} pts</span>` : ''}</p>
        <p>${esc(p.description)}</p>
        ${visited ? '' : '<p class="muted small">Consultar la ficha no registra la visita: debes alcanzar el punto en el mapa.</p>'}
        ${challengeHtml}
      </div>`,
      actions: [{ label: 'Seguir pedaleando', variant: 'primary', icon: 'bike' }],
      onMount: (dlg) => {
        const form = dlg.querySelector('form.challenge');
        form?.addEventListener('submit', (e) => {
          e.preventDefault();
          const sel = form.querySelector('input[name=opt]:checked');
          const result = form.querySelector('.challenge-result');
          if (!sel) { result.textContent = 'Selecciona una alternativa.'; form.querySelector('input')?.focus(); return; }
          const r = rideSvc.answerChallenge(run, ch.id, sel.value);
          form.querySelector('fieldset').disabled = true;
          form.querySelectorAll('.option').forEach((lab, i) => {
            if (i === ch.answer) lab.classList.add('is-correct');
            else if (i === r.choice) lab.classList.add('is-wrong');
          });
          result.innerHTML = feedback(ch, r.correct);
          form.querySelector('button[type=submit]')?.remove();
          if (r.earned) toast(`Desafío correcto: +${r.earned} pts`, { type: 'reward' });
          refreshIcons(form);
          renderAll();
        });
      }
    });
  }
  const feedback = (ch, correct) => `<p class="${correct ? 'ok-text' : 'warn-text'}">${icon(correct ? 'circle-check' : 'circle-x')}<strong>${correct ? '¡Correcto!' : 'Respuesta incorrecta.'}</strong></p>${ch.feedback ? `<p>${esc(ch.feedback)}</p>` : ''}`;

  /* ---------- Estado en pantalla ---------- */
  function renderMetrics() {
    $('[data-m="time"]').textContent = formatDuration(run.activeMs);
    $('[data-m="dist"]').textContent = `${formatNumber(rideSvc.distanceM(run) / 1000, 2)} km`;
    $('[data-m="pts"]').textContent = String(rideSvc.runPoints(run));
  }
  function renderAll() {
    renderMetrics();
    $('.ride').dataset.status = run.status;
    $('[data-m="status"]').textContent = run.status === 'active' ? 'En curso' : 'En pausa';
    const n = run.visited.length;
    const bar = $('[data-m="progbar"]');
    bar.setAttribute('aria-valuenow', String(n));
    bar.setAttribute('aria-valuetext', `${n} de ${points.length} puntos visitados`);
    bar.querySelector('span').style.width = `${rideSvc.progress(run) * 100}%`;
    $('[data-m="stops"]').textContent = `${n} de ${points.length} puntos visitados`;

    const next = rideSvc.nextPoint(run);
    $('[data-next]').innerHTML = next
      ? `<p class="eyebrow">Próximo punto · a ${Math.max(0, Math.round(next.s - run.s))} m</p>
         <h2 class="next-name">${esc(next.name)}</h2>
         <button type="button" class="btn btn--sm btn--ghost" data-open="${esc(next.id)}">${icon('info')}<span>Ver ficha</span></button>`
      : `<p class="eyebrow">Todos los puntos visitados</p><h2 class="next-name">¡Recorrido listo para completar!</h2>
         <button type="button" class="btn btn--primary" data-action="finish">${icon('flag')}<span>Finalizar y ver resumen</span></button>`;

    $('[data-stops]').innerHTML = points.map((p, i) => {
      const st = stateOf(p);
      return `<li class="stop-state stop-state--${st}"><span class="stop-n" aria-hidden="true">${st === 'visited' ? '✓' : i + 1}</span>
        <span class="stop-text"><span>${esc(p.name)}</span><small>${stateLabel[st]}${run.challenges.some((c) => c.pointId === p.id) ? ' · con desafío' : ''}</small></span>
        <button type="button" class="btn btn--link btn--sm" data-open="${esc(p.id)}">Ver ficha<span class="sr-only"> de ${esc(p.name)}</span></button></li>`;
    }).join('');

    $('[data-action="toggle"]').innerHTML = run.status === 'active' ? `${icon('pause')}<span>Pausar</span>` : `${icon('play')}<span>Reanudar</span>`;
    root.querySelectorAll('.sim-controls button').forEach((b) => { b.disabled = run.status !== 'active'; });
    if (rider?.dragging) { if (run.status === 'active') rider.dragging.enable(); else rider.dragging.disable(); }
    markers.forEach((m, i) => m.setIcon(pointIcon(i + 1, stateOf(points[i]))));
    refreshIcons(root);
  }

  /* ---------- Finalización ---------- */
  async function finishRide() {
    const complete = !rideSvc.nextPoint(run);
    const ok = await confirmDialog({
      title: complete ? 'Finalizar recorrido' : '¿Finalizar antes de tiempo?',
      message: complete ? 'Visitaste todos los puntos. Se otorgará el bono de recorrido completado.'
        : `Llevas ${run.visited.length} de ${points.length} puntos. Conservarás los puntos obtenidos, pero sin el bono de finalización.`,
      confirmLabel: 'Finalizar', danger: !complete, icon: 'flag'
    });
    if (!ok || rideSvc.getActive() !== run) return;
    const result = rideSvc.finish(run);
    const owner = app.ownerId;
    const rewards = owner ? applyRun(owner, result) : null; // Registrados: se guardan aunque finalicen antes (RN-10).
    if (app.user && result.completed) recordCompleted(app.user.id, result); // El historial incluye solo recorridos completados.
    setSummary({ result, rewards, guest: !app.user });
    finished = true;
    app.navigate('/resumen');
  }

  /* ---------- Controles ---------- */
  const onKey = (ev) => {
    if (isModalOpen() || ev.target.closest('input, select, textarea, .leaflet-container')) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); moveTo(run.s + STEP_M); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); moveTo(run.s - STEP_M); }
  };
  document.addEventListener('keydown', onKey);

  const offs = [
    on(root, 'click', '[data-action="fwd"]', () => moveTo(run.s + STEP_M)),
    on(root, 'click', '[data-action="back"]', () => moveTo(run.s - STEP_M)),
    on(root, 'click', '[data-action="next-stop"]', () => { const n = rideSvc.nextPoint(run); if (n) moveTo(n.s); }),
    on(root, 'click', '[data-action="toggle"]', () => {
      if (run.status === 'active') { rideSvc.pause(run); announce('Recorrido en pausa. El tiempo y el avance se detienen.'); }
      else { rideSvc.resume(run); announce('Recorrido reanudado.'); }
      renderAll();
    }),
    on(root, 'click', '[data-action="finish"]', finishRide),
    on(root, 'click', '[data-open]', (ev, b) => { const p = points.find((x) => x.id === b.dataset.open); if (p) openPoint(p); })
  ];

  // Contador de tiempo activo (RN-06: se detiene en pausa).
  const timer = setInterval(() => { if (run.status === 'active') { rideSvc.tick(run); renderMetrics(); } }, 1000);

  renderAll();
  if (run.status === 'paused') toast('El recorrido está en pausa. Reanúdalo para continuar.', { type: 'info' });
  // Si el recorrido comienza junto al primer punto, la visita se registra sin exigir desplazamiento.
  else if (run.s === 0 && !run.visited.length) setTimeout(() => { if (!finished && rideSvc.getActive() === run) moveTo(0); }, 400);

  return () => {
    clearInterval(timer);
    offs.forEach((f) => f());
    document.removeEventListener('keydown', onKey);
    // Al salir de la pantalla sin finalizar, el recorrido se conserva en memoria y queda en pausa.
    if (!finished && rideSvc.getActive() === run && run.status === 'active') {
      rideSvc.pause(run);
      toast('Recorrido en pausa. Puedes retomarlo desde el aviso superior.', { type: 'info' });
    }
    map?.remove();
  };
}
