// BO-12. Mi evolución: avatar, niveles, puntos y logros calculados desde las acciones registradas.
import { app } from '../app.js';
import { t, formatNumber, formatDate } from '../core/i18n.js';
import { esc, icon, refreshIcons } from '../core/dom.js';
import { avatarSVG } from '../components/avatar.js';
import { historyFor } from '../services/history.js';
import { userStats, levelFor, achievementProgress, unlockedAchievements, ledger } from '../services/gamification.js';
import { LEVELS, REWARDS } from '../config.js';

export default function evolution(root) {
  const owner = app.owner;
  const stats = userStats(owner, historyFor(owner));
  const lvl = levelFor(stats.points);
  const unlocked = new Map(unlockedAchievements(owner).map((a) => [a.achievementId, a]));
  const progress = achievementProgress(stats);
  const guest = app.isGuest;
  const doneCount = progress.filter((a) => (guest ? a.done : unlocked.has(a.id))).length;
  const recent = ledger(owner).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  root.innerHTML = `
  <section class="page evo">
    <div class="evo-hero">
      <div class="container evo-hero-inner">
        <div class="evo-avatar">${avatarSVG(lvl.level, { title: t('evo.avatarAlt', { name: t(lvl.key) }) })}</div>
        <div class="evo-copy">
          <p class="eyebrow eyebrow--light">${esc(t('evo.eyebrow'))}</p>
          <h1>${esc(t('nav.evolution'))}</h1>
          <p class="evo-level">${esc(t('evo.levelOf', { n: lvl.level }))}</p>
          <p class="evo-name">${esc(t(lvl.key))}</p>
          <p class="evo-points"><strong>${stats.points}</strong> ${esc(t('common.pts'))}</p>
          ${lvl.next ? `
            <div class="progress progress--light" role="progressbar" aria-label="${esc(t('evo.toNext'))}" aria-valuemin="${lvl.min}" aria-valuemax="${lvl.next.min}" aria-valuenow="${stats.points}"><span style="width:${Math.round(lvl.progress * 100)}%"></span></div>
            <p class="small">${esc(t('evo.missing', { n: lvl.missing, name: t(lvl.next.key) }))}</p>` : `<p>${esc(t('evo.maxLevel'))}</p>`}
        </div>
      </div>
    </div>

    <div class="container">
      ${guest ? `<div class="callout">${icon('info')}<div><strong>${esc(t('evo.guestTitle'))}</strong><p>${esc(t('evo.guestText'))}</p></div><a class="btn btn--sm btn--primary" href="#/acceso?tab=registro">${esc(t('summary.createAccount'))}</a></div>` : ''}

      <section class="section-block" aria-labelledby="path-title">
        <h2 id="path-title" class="section-title">${esc(t('evo.path'))}</h2>
        <ol class="level-path">
          ${LEVELS.map((l) => {
            const reached = stats.points >= l.min;
            return `<li class="level-step ${reached ? 'is-reached' : 'is-locked'} ${l.level === lvl.level ? 'is-current' : ''}" ${l.level === lvl.level ? 'aria-current="step"' : ''}>
              ${avatarSVG(l.level, { title: t(l.key) })}
              <span class="level-n">${esc(t('evo.levelShort', { n: l.level }))}</span>
              <span class="level-name">${esc(t(l.key))}</span>
              <span class="level-min">${formatNumber(l.min, 0)} ${esc(t('common.pts'))}</span>
              <span class="sr-only">${esc(t(reached ? 'evo.reached' : 'evo.locked'))}</span>
            </li>`;
          }).join('')}
        </ol>
      </section>

      <section class="section-block" aria-labelledby="ach-title">
        <div class="section-head"><h2 id="ach-title" class="section-title">${esc(t('evo.achievements'))}</h2><p class="count-text">${esc(t('evo.achCount', { n: doneCount, total: progress.length }))}</p></div>
        <ul class="ach-grid">
          ${progress.map((a) => {
            const rec = unlocked.get(a.id);
            const done = guest ? a.done : !!rec;
            return `<li class="ach ${done ? 'is-done' : ''}">
              <span class="ach-icon">${icon(done ? a.icon : 'lock')}</span>
              <div><h3>${esc(t(`ach.${a.id}`))}</h3><p class="muted small">${esc(t(`ach.${a.id}.d`))}</p>
              <div class="progress progress--thin" role="progressbar" aria-label="${esc(t(`ach.${a.id}`))}" aria-valuemin="0" aria-valuemax="${a.target}" aria-valuenow="${a.value}"><span style="width:${Math.round((a.value / a.target) * 100)}%"></span></div>
              <p class="small">${done ? `${icon('circle-check')}${esc(t('evo.unlocked'))}${rec ? ` · ${esc(formatDate(rec.unlockedAt))}` : ''}` : `${formatNumber(a.value, a.metric === 'totalKm' ? 1 : 0)} / ${a.target}`}</p></div>
            </li>`;
          }).join('')}
        </ul>
      </section>

      <div class="evo-cols">
        <section class="panel" aria-labelledby="how-pts">
          <h2 id="how-pts" class="panel-title">${icon('circle-help')}${esc(t('evo.howPoints'))}</h2>
          <table class="table">
            <caption class="sr-only">${esc(t('evo.howPoints'))}</caption>
            <tbody>
              ${[['visit', REWARDS.visit], ['challenge', REWARDS.challenge], ['special', REWARDS.special], ['complete', REWARDS.complete], ['allChallenges', REWARDS.allChallenges]].map(([k, v]) => `<tr><th scope="row">${esc(t(`reward.${k}`))}</th><td>+${v}</td></tr>`).join('')}
            </tbody>
          </table>
          <p class="muted small">${esc(t('evo.rules'))}</p>
        </section>
        <section class="panel" aria-labelledby="recent-pts">
          <h2 id="recent-pts" class="panel-title">${icon('list')}${esc(t('evo.recent'))}</h2>
          ${recent.length ? `<ul class="ledger">${recent.map((r) => `<li><span>${esc(t(`reward.${r.key.split(':')[0]}`))}</span><strong>+${r.points}</strong></li>`).join('')}</ul>` : `<p class="muted">${esc(t('evo.noPoints'))}</p>`}
        </section>
      </div>
    </div>
  </section>`;
  refreshIcons(root);
}
