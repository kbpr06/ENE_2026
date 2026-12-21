// BO-05. Resumen: estado final, tiempo, distancia, puntos visitados y recompensas. Volver al catálogo.
// El resumen corresponde al último recorrido finalizado en esta sesión (se conserva en memoria).
import { esc, icon } from '../core/dom.js';
import { formatNumber, formatDuration } from '../core/format.js';
import { avatarSVG } from '../components/avatar.js';
import { emptyState } from '../components/cards.js';
import { REWARDS } from '../config.js';

let last = null;
export function setSummary(data) { last = data; }

export default function summary(root) {
  if (!last) {
    root.innerHTML = `<section class="page"><div class="container">${emptyState({ heading: 'h1', iconName: 'file-x', title: 'No hay un resumen disponible', text: 'El resumen aparece al finalizar un recorrido durante esta sesión.', action: '<a class="btn btn--primary" href="#/explorar">Volver al catálogo</a>' })}</div></section>`;
    return;
  }
  const { result: r, rewards, guest } = last;
  const lvl = rewards?.levelAfter;
  const leveledUp = rewards && rewards.levelAfter.level > rewards.levelBefore.level;

  root.innerHTML = `
  <section class="page summary">
    <div class="container narrow">
      <header class="summary-head ${r.completed ? 'is-complete' : 'is-early'}">
        <span class="summary-icon">${icon(r.completed ? 'party-popper' : 'flag')}</span>
        <p class="eyebrow">${esc(r.experienceName)}</p>
        <h1>${r.completed ? '¡Recorrido completado!' : 'Recorrido finalizado anticipadamente'}</h1>
        <p class="page-lead">${r.completed ? 'Visitaste todos los puntos de la experiencia.' : 'Conservas los puntos obtenidos, sin el bono de finalización.'}</p>
        <span class="tag ${r.completed ? 'tag--ok' : 'tag--warn'}">${icon(r.completed ? 'circle-check' : 'circle-minus')}${r.completed ? 'Completado' : 'Finalizado anticipadamente'}</span>
      </header>

      <dl class="stat-grid">
        <div><dt>Tiempo activo</dt><dd>${esc(formatDuration(r.activeMs))}</dd></div>
        <div><dt>Distancia simulada</dt><dd>${esc(formatNumber(r.distanceKm, 2))} km</dd></div>
        <div><dt>Puntos visitados</dt><dd>${r.visited.length} / ${r.totalPoints}</dd></div>
        <div><dt>Desafíos correctos</dt><dd>${r.correct.length} / ${r.challengesTotal}</dd></div>
      </dl>

      <section class="reward-card" aria-labelledby="rw-title">
        ${lvl ? `<div class="reward-avatar">${avatarSVG(lvl.level, { title: `Avatar nivel ${lvl.level}: ${lvl.name}` })}</div>` : ''}
        <div>
          <h2 class="eyebrow" id="rw-title">Recompensas de este recorrido</h2>
          <p class="reward-points">+${r.points} <span>pts</span></p>
          <ul class="reward-breakdown">
            <li>Visitas: ${r.visited.length} × ${REWARDS.visit} = ${r.visited.length * REWARDS.visit} pts</li>
            <li>Desafíos: ${r.correct.length} × ${REWARDS.challenge} = ${r.correct.length * REWARDS.challenge} pts</li>
            <li>Recorrido completado: ${r.completed ? `+${REWARDS.complete} pts` : 'sin bono (finalización anticipada)'}</li>
          </ul>
          ${lvl ? `<p>Total acumulado: <strong>${rewards.after.points} pts</strong> · Nivel ${lvl.level}: ${esc(lvl.name)}</p>` : ''}
          ${leveledUp ? `<p class="levelup">${icon('circle-arrow-up')}<strong>¡Subiste de nivel!</strong> Ahora eres «${esc(lvl.name)}».</p>` : ''}
          ${rewards?.newAchievements.length ? `<ul class="ach-mini">${rewards.newAchievements.map((a) => `<li>${icon(a.icon)}<span>Logro desbloqueado: <strong>${esc(a.name)}</strong></span></li>`).join('')}</ul>` : ''}
        </div>
      </section>

      ${guest ? `<div class="callout callout--warn">${icon('info')}<div><strong>Resultados de invitado</strong><p>Se conservan solo durante esta sesión y no forman parte de un historial permanente.</p></div></div>` : ''}
      ${!guest && !r.completed ? `<p class="muted small">${icon('info')}<span>Los puntos se sumaron a tu cuenta. El historial incluye solo los recorridos completados.</span></p>` : ''}

      <section class="summary-section" aria-labelledby="visited-title">
        <h2 id="visited-title">Puntos visitados</h2>
        ${r.visitedNames.length ? `<ul class="tick-list">${r.visitedNames.map((n) => `<li>${icon('circle-check')}<span>${esc(n)}</span></li>`).join('')}</ul>` : '<p class="muted">No visitaste puntos en este recorrido.</p>'}
      </section>

      <div class="summary-actions">
        <a class="btn btn--primary btn--lg" href="#/explorar">${icon('compass')}<span>Volver al catálogo</span></a>
        <a class="btn btn--outline btn--lg" href="#/perfil">${icon('user-round')}<span>Ver mi perfil</span></a>
      </div>
    </div>
  </section>`;
}
