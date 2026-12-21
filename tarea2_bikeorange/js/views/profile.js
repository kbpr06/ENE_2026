// BO-06. Mi perfil: nombre, tipo de explorador, puntos, avatar, nivel, cuatro logros
// e historial de recorridos completados; cerrar sesión (RF-05, RF-06).
import { app } from '../app.js';
import { esc, icon, on, toast } from '../core/dom.js';
import { formatNumber, formatDate, formatDuration } from '../core/format.js';
import { avatarSVG } from '../components/avatar.js';
import { pageHeader, catLabel } from '../components/cards.js';
import { openAccess } from '../components/access.js';
import { endExplorerSession } from '../components/layout.js';
import * as auth from '../services/auth.js';
import { rewardsOf, levelFor, achievementProgress } from '../services/gamification.js';
import { historyFor } from '../services/history.js';
import { EXPLORER_TYPES, LEVELS } from '../config.js';

export default function profile(root) {
  const explorer = app.explorer;
  if (!explorer) {
    root.innerHTML = `
    <section class="page"><div class="container narrow">
      <div class="empty">${avatarSVG(1, { className: 'empty-avatar' })}
        <h1>Mi perfil</h1>
        <p>Inicia sesión para conservar tu historial y tus recompensas, o continúa como invitado para recorrer sin cuenta.</p>
        <div class="btn-row">
          <button type="button" class="btn btn--primary" data-access="login">${icon('log-in')}<span>Iniciar sesión</span></button>
          <button type="button" class="btn btn--outline" data-access="register">${icon('user-plus')}<span>Crear cuenta</span></button>
          <button type="button" class="btn btn--ghost" data-access="guest">${icon('footprints')}<span>Continuar como invitado</span></button>
        </div>
      </div>
    </div></section>`;
    const off = on(root, 'click', '[data-access]', (ev, b) => openAccess({ tab: b.dataset.access }));
    return () => off();
  }

  const rewards = rewardsOf(app.ownerId);
  const lvl = levelFor(rewards.points);
  const achievements = achievementProgress(rewards);
  const history = app.user ? historyFor(app.user.id) : [];
  const unlocked = achievements.filter((a) => a.unlocked).length;

  root.innerHTML = `
  <section class="page">
    <div class="container">
      ${pageHeader({ eyebrow: explorer.isGuest ? 'Sesión de invitado' : 'Cuenta demostrativa', title: 'Mi perfil' })}
      ${explorer.isGuest ? `<div class="callout">${icon('info')}<div><strong>Estás explorando como invitado</strong><p>Tus puntos y logros se conservan solo durante esta sesión, sin historial permanente.</p></div><button type="button" class="btn btn--sm btn--primary" data-access="register">Crear cuenta</button></div>` : ''}

      <div class="profile-grid">
        <section class="panel profile-card" aria-labelledby="pi-title">
          <div class="profile-avatar">${avatarSVG(lvl.level, { title: `Avatar nivel ${lvl.level}: ${lvl.name}` })}</div>
          <h2 id="pi-title" class="profile-name">${esc(explorer.isGuest ? 'Invitado' : explorer.name)}</h2>
          ${app.user ? `<p class="muted">${esc(app.user.email)}</p>` : ''}
          <fieldset class="fieldset"><legend>Tipo de explorador${explorer.isGuest ? ' (opcional)' : ''}</legend>
            <div class="segmented">${Object.entries(EXPLORER_TYPES).map(([v, l]) => `<label class="seg-option"><input type="radio" name="explorerType" value="${v}" ${explorer.explorerType === v ? 'checked' : ''}><span>${icon(v === 'tourist' ? 'luggage' : 'house')}${esc(l)}</span></label>`).join('')}</div>
          </fieldset>
          <button type="button" class="btn btn--outline btn--sm" data-action="logout">${icon('log-out')}<span>${explorer.isGuest ? 'Salir del modo invitado' : 'Cerrar sesión'}</span></button>
        </section>

        <section class="panel level-panel" aria-labelledby="lv-title">
          <h2 id="lv-title" class="panel-title">${icon('trophy')}Nivel y puntos</h2>
          <p class="level-big"><span>Nivel ${lvl.level}</span> <strong>${esc(lvl.name)}</strong></p>
          <p class="muted">${esc(lvl.look)}</p>
          <p class="points-big"><strong>${rewards.points}</strong> pts acumulados</p>
          ${lvl.next ? `<div class="progress" role="progressbar" aria-label="Avance hacia el nivel ${lvl.next.level}" aria-valuemin="${lvl.min}" aria-valuemax="${lvl.next.min}" aria-valuenow="${rewards.points}"><span style="width:${Math.round(lvl.progress * 100)}%"></span></div>
            <p class="small">Faltan ${lvl.missing} pts para «${esc(lvl.next.name)}» (nivel ${lvl.next.level}).</p>` : '<p class="small">Alcanzaste el nivel máximo.</p>'}
          <dl class="stat-grid stat-grid--small">
            <div><dt>Lugares distintos</dt><dd>${rewards.places.length}</dd></div>
            <div><dt>Desafíos distintos</dt><dd>${rewards.challenges.length}</dd></div>
            <div><dt>Recorridos completados</dt><dd>${rewards.completed}</dd></div>
          </dl>
        </section>
      </div>

      <section class="section-block" aria-labelledby="path-title">
        <h2 id="path-title" class="section-title">Evolución del avatar</h2>
        <ol class="level-path">
          ${LEVELS.map((l) => `<li class="level-step ${rewards.points >= l.min ? 'is-reached' : 'is-locked'} ${l.level === lvl.level ? 'is-current' : ''}" ${l.level === lvl.level ? 'aria-current="step"' : ''}>
            ${avatarSVG(l.level)}<span class="level-n">Nivel ${l.level}</span><span class="level-name">${esc(l.name)}</span><span class="level-min">${formatNumber(l.min, 0)} pts</span>
            <span class="sr-only">${rewards.points >= l.min ? 'Alcanzado' : 'Bloqueado'}</span></li>`).join('')}
        </ol>
      </section>

      <section class="section-block" aria-labelledby="ach-title">
        <div class="section-head"><h2 id="ach-title" class="section-title">Logros</h2><p class="count-text">${unlocked} de ${achievements.length} desbloqueados</p></div>
        <ul class="ach-grid">
          ${achievements.map((a) => `<li class="ach ${a.unlocked ? 'is-done' : ''}">
            <span class="ach-icon">${icon(a.unlocked ? a.icon : 'lock')}</span>
            <div><h3>${esc(a.name)}</h3><p class="muted small">${esc(a.text)}</p>
              <div class="progress progress--thin" role="progressbar" aria-label="Avance del logro ${esc(a.name)}" aria-valuemin="0" aria-valuemax="${a.target}" aria-valuenow="${a.value}"><span style="width:${Math.round((a.value / a.target) * 100)}%"></span></div>
              <p class="small">${a.unlocked ? `${icon('circle-check')}Desbloqueado${a.unlockedAt ? ` · ${esc(formatDate(a.unlockedAt))}` : ''}` : `${a.value} / ${a.target}`}</p></div>
          </li>`).join('')}
        </ul>
        <p class="muted small">Cada logro se desbloquea una sola vez y no entrega puntos adicionales.</p>
      </section>

      <section class="section-block" aria-labelledby="hist-title">
        <h2 id="hist-title" class="section-title">Historial de recorridos completados</h2>
        ${explorer.isGuest ? '<p class="muted">Los invitados no tienen historial permanente.</p>'
          : history.length ? `<div class="table-wrap"><table class="table">
            <caption class="sr-only">Recorridos completados</caption>
            <thead><tr><th scope="col">Experiencia</th><th scope="col">Fecha</th><th scope="col">Tiempo activo</th><th scope="col">Distancia</th><th scope="col">Desafíos</th><th scope="col">Puntos</th></tr></thead>
            <tbody>${history.map((h) => `<tr><th scope="row">${esc(h.experienceName)}<span class="cell-sub">${esc(catLabel(h.category))}</span></th><td>${esc(formatDate(h.endedAt))}</td><td>${esc(formatDuration(h.activeMs))}</td><td>${esc(formatNumber(h.distanceKm, 2))} km</td><td>${h.challengesCorrect}</td><td>+${h.pointsEarned}</td></tr>`).join('')}</tbody>
          </table></div>` : '<p class="muted">Aún no completas recorridos. <a href="#/explorar">Explora el catálogo</a>.</p>'}
      </section>
    </div>
  </section>`;

  const offs = [
    on(root, 'click', '[data-access]', (ev, b) => openAccess({ tab: b.dataset.access })),
    on(root, 'click', '[data-action="logout"]', () => endExplorerSession()),
    on(root, 'change', 'input[name="explorerType"]', (ev) => {
      const type = ev.target.value;
      if (app.user) auth.updateExplorerType(app.user.id, type); else auth.setGuestType(type);
      toast(`Tipo de explorador actualizado: ${EXPLORER_TYPES[type]}.`, { type: 'success' });
    })
  ];
  return () => offs.forEach((f) => f());
}
