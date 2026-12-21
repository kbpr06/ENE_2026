// BO-03. Detalle: descripción, mapa, distancia y duración referenciales, puntos ordenados e inicio (RF-03).
import { app } from '../app.js';
import { esc, icon, on, openModal, toast, refreshIcons } from '../core/dom.js';
import { formatNumber, formatMinutes } from '../core/format.js';
import { illustration } from '../components/graphics.js';
import { catLabel, typeLabel, emptyState, CATEGORY_ICONS } from '../components/cards.js';
import { createMap, drawRoute, addPointMarkers, fitTo, offlineNotice, mapAvailable } from '../components/map.js';
import * as auth from '../services/auth.js';
import * as catalog from '../services/catalog.js';
import * as rideSvc from '../services/ride.js';
import { REWARDS } from '../config.js';

export default function detail(root, { params }) {
  const exp = catalog.getPublished(params.id);
  // RN-03: las experiencias no publicadas no se muestran al público.
  if (!exp) {
    root.innerHTML = `<section class="page"><div class="container">${emptyState({ heading: 'h1', iconName: 'map-pin-off', title: 'Experiencia no disponible', text: 'La experiencia no existe o no está publicada.', action: `<a class="btn btn--primary" href="#/explorar">Volver al catálogo</a>` })}</div></section>`;
    return;
  }
  const { route, points } = catalog.routeModel(exp);
  const maxPoints = points.length * REWARDS.visit + exp.challenges.length * REWARDS.challenge + REWARDS.complete;

  const startButton = () => {
    const run = rideSvc.getActive();
    if (run?.experienceId === exp.id) return `<a class="btn btn--primary btn--block btn--lg" href="#/recorrido">${icon('play')}<span>Volver al recorrido</span></a>`;
    return `<button type="button" class="btn btn--primary btn--block btn--lg" data-action="start">${icon('bike')}<span>Iniciar recorrido</span></button>`;
  };

  root.innerHTML = `
  <article class="detail">
    <div class="detail-hero">
      <div class="detail-hero-art">${illustration(exp.cover, { brand: app.brand.color })}</div>
      <div class="container detail-hero-body">
        <nav class="crumbs" aria-label="Ruta de navegación"><a href="#/explorar">${icon('arrow-left')}Explorar</a></nav>
        <p class="eyebrow">${icon(CATEGORY_ICONS[exp.category])}${esc(catLabel(exp.category))} · ${esc(typeLabel(exp.type))}</p>
        <h1>${esc(exp.name)}</h1>
      </div>
    </div>

    <div class="container detail-grid">
      <div class="detail-main">
        <p class="lead">${esc(exp.description)}</p>
        <dl class="stat-row">
          <div><dt>Distancia</dt><dd>${esc(formatNumber(route.total / 1000))} km</dd></div>
          <div><dt>Duración</dt><dd>${esc(formatMinutes(exp.durationMin))}</dd></div>
          <div><dt>Puntos</dt><dd>${points.length}</dd></div>
          <div><dt>Desafíos</dt><dd>${exp.challenges.length}</dd></div>
        </dl>
        <p class="muted small">${icon('info')}<span>Distancia calculada sobre el trazado referencial; la duración es estimada. No son rutas verificadas para circular.</span></p>

        <section class="detail-section" aria-labelledby="route-title">
          <h2 id="route-title">Recorrido</h2>
          <div class="map-box"><div id="detail-map" class="map" role="region" aria-label="Mapa del recorrido ${esc(exp.name)}"></div>${mapAvailable() ? '' : offlineNotice()}</div>
          <h3 class="list-title">Puntos en orden</h3>
          <ol class="stop-list" aria-label="Listado textual de puntos del recorrido">
            ${points.map((p, i) => `<li><span class="stop-n" aria-hidden="true">${i + 1}</span><div><p class="stop-name">${esc(p.name)}${catalog.challengeFor(exp, p.id) ? ` <span class="tag">${icon('puzzle')}Desafío</span>` : ''}</p><p class="muted">${esc(p.description)}</p><p class="small muted">A ${esc(formatNumber(p.s / 1000))} km del inicio</p></div></li>`).join('')}
          </ol>
        </section>
      </div>

      <aside class="detail-aside" aria-label="Iniciar el recorrido">
        <div class="aside-card">
          <h2 class="aside-title">Recompensas</h2>
          <ul class="feature-list">
            <li>${icon('map-pin')}<span>+${REWARDS.visit} pts por cada punto visitado</span></li>
            <li>${icon('puzzle')}<span>+${REWARDS.challenge} pts por desafío correcto (opcional)</span></li>
            <li>${icon('flag')}<span>+${REWARDS.complete} pts al completar el recorrido</span></li>
            <li>${icon('sparkles')}<span>Hasta ${maxPoints} pts en esta experiencia</span></li>
          </ul>
          <div data-start>${startButton()}</div>
          <p class="muted small">${icon('hand')}<span>Simulación: el desplazamiento se realiza con el marcador del mapa. En un recorrido real, detén la bicicleta antes de interactuar con la aplicación.</span></p>
        </div>
      </aside>
    </div>
  </article>`;

  const map = createMap(root.querySelector('#detail-map'), {
    onTilesFailed: () => root.querySelector('.map-box').insertAdjacentHTML('beforeend', offlineNotice())
  });
  if (map) {
    drawRoute(map, route.coords);
    addPointMarkers(map, points.map((p) => ({ ...p, title: p.name })));
    fitTo(map, route.coords);
  }

  async function start() {
    const run = rideSvc.getActive();
    if (run && run.experienceId !== exp.id) {
      const go = await openModal({
        title: 'Ya tienes un recorrido en curso', labelledIcon: 'circle-alert', size: 'sm',
        body: `<p>Solo puedes tener un recorrido activo. Finaliza «${esc(run.experienceName)}» antes de iniciar otro.</p>`,
        actions: [{ label: 'Cancelar', variant: 'ghost', value: 'no' }, { label: 'Volver al recorrido', variant: 'primary', value: 'go' }]
      });
      if (go === 'go') app.navigate('/recorrido');
      return;
    }
    try {
      rideSvc.start(exp);
    } catch (err) {
      toast(err.message, { type: 'error' });
      return;
    }
    // Sin cuenta, el recorrido comienza directamente en modo invitado.
    if (!app.explorer) {
      auth.startGuest();
      toast('Recorres como invitado. Tus resultados se conservan solo durante esta sesión.', { type: 'info' });
    }
    app.navigate('/recorrido');
  }

  const off = on(root, 'click', '[data-action="start"]', start);
  refreshIcons(root);
  return () => { off(); map?.remove(); };
}
