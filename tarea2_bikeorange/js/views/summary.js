// BO-09. Resumen del recorrido con estadísticas efectivamente registradas (RN-34) y valoración (RF-07, RN-69).
import { app } from '../app.js';
import { t, loc, formatNumber, formatDuration, formatDateTime } from '../core/i18n.js';
import { esc, icon, on, toast, showErrors, refreshIcons } from '../core/dom.js';
import { avatarSVG } from '../components/avatar.js';
import { emptyState, stars } from '../components/cards.js';
import { getRun } from '../services/history.js';
import { reviewForRun, saveReview } from '../services/library.js';
import { levelFor, totalPoints } from '../services/gamification.js';
import { LEVELS, ACHIEVEMENTS } from '../config.js';

export default function summary(root, { params }) {
  const run = getRun(params.id);
  if (!run || run.ownerId !== app.owner) {
    root.innerHTML = `<section class="page"><div class="container">${emptyState({ iconName: 'file-x', title: t('summary.notFound'), text: t('summary.notFoundText'), action: `<a class="btn btn--primary" href="#/mis-experiencias">${esc(t('nav.mine'))}</a>` })}</div></section>`;
    return;
  }
  const extra = JSON.parse(sessionStorage.getItem(`bo_summary_${run.id}`) || 'null');
  const completed = run.status === 'completed';
  const level = levelFor(totalPoints(app.owner));
  const leveledUp = extra && extra.levelAfter > extra.levelBefore;
  const newAch = (extra?.achievements || []).map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  const visitedNames = (run.snapshot?.stops || []).filter((s) => run.visited.includes(s.id));

  const draw = () => {
    const review = reviewForRun(run.id);
    root.innerHTML = `
    <section class="page summary">
      <div class="container narrow">
        <header class="summary-head ${completed ? 'is-complete' : 'is-early'}">
          <span class="summary-icon">${icon(completed ? 'party-popper' : 'flag')}</span>
          <p class="eyebrow">${esc(loc(run.snapshot?.name))}</p>
          <h1>${esc(t(completed ? 'summary.completed' : 'summary.early'))}</h1>
          <p class="page-lead">${esc(t(completed ? 'summary.completedText' : 'summary.earlyText'))}</p>
          <span class="tag ${completed ? 'tag--ok' : 'tag--warn'}">${icon(completed ? 'circle-check' : 'circle-minus')}${esc(t(`status.${run.status}`))}</span>
        </header>

        <dl class="stat-grid">
          <div><dt>${esc(t('ride.distance'))}</dt><dd>${esc(formatNumber(run.distanceKm, 2))} km</dd></div>
          <div><dt>${esc(t('summary.time'))}</dt><dd>${esc(formatDuration(run.elapsedMs))}</dd></div>
          <div><dt>${esc(t('summary.places'))}</dt><dd>${run.visitedCount} / ${run.totalStops}</dd></div>
          <div><dt>${esc(t('ride.avg'))}</dt><dd>${esc(formatNumber(run.avgSpeedKmh))} km/h</dd></div>
          <div><dt>${esc(t('summary.challenges'))}</dt><dd>${run.challengesCorrect} / ${run.challengesTotal}</dd></div>
        </dl>
        <p class="muted small">${icon('info')}<span>${esc(t('summary.simNote'))}</span></p>

        <section class="reward-card" aria-labelledby="rw-title">
          <div class="reward-avatar">${avatarSVG(level.level, { title: t(level.key) })}</div>
          <div>
            <p class="eyebrow" id="rw-title">${esc(t('summary.rewards'))}</p>
            <p class="reward-points">+${run.pointsEarned} <span>${esc(t('common.pts'))}</span></p>
            ${!completed ? `<p class="muted small">${esc(t('summary.noBonus'))}</p>` : ''}
            ${run.pointsEarned === 0 ? `<p class="muted small">${esc(t('summary.noNewPts'))}</p>` : ''}
            ${leveledUp ? `<p class="levelup">${icon('arrow-up-circle')}<strong>${esc(t('summary.levelUp'))}</strong> ${esc(t('summary.nowYou', { name: t(LEVELS[extra.levelAfter - 1].key) }))}</p>` : ''}
            ${newAch.length ? `<ul class="ach-mini">${newAch.map((a) => `<li>${icon(a.icon)}<span>${esc(t('summary.achievement'))}: <strong>${esc(t(`ach.${a.id}`))}</strong></span></li>`).join('')}</ul>` : ''}
          </div>
        </section>

        ${app.isGuest ? `<div class="callout callout--warn">${icon('clock-alert')}<div><strong>${esc(t('summary.guestTitle'))}</strong><p>${esc(t('summary.guestText', { date: formatDateTime(run.expiresAt) }))}</p></div><a class="btn btn--primary btn--sm" href="#/acceso?tab=registro">${esc(t('summary.createAccount'))}</a></div>` : ''}

        ${visitedNames.length ? `<section class="summary-section"><h2>${esc(t('summary.visited'))}</h2><ul class="tick-list">${visitedNames.map((s) => `<li>${icon('circle-check')}<span>${esc(loc(s.name))}</span></li>`).join('')}</ul></section>` : ''}

        <section class="summary-section" aria-labelledby="review-title">
          <h2 id="review-title">${esc(t('summary.reviewTitle'))}</h2>
          ${review
            ? `<p>${stars(review.rating)}</p>${review.comment ? `<p class="quote">${esc(review.comment)}</p>` : ''}<p class="muted small">${icon('circle-check')}<span>${esc(t('review.saved'))}</span></p>`
            : `<form class="form review-form" novalidate>
                <fieldset class="star-input"><legend>${esc(t('review.rating'))}</legend>
                  ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="rating" value="${n}"><span aria-hidden="true">★</span><span class="sr-only">${esc(t('review.starsLabel', { n }))}</span></label>`).join('')}
                </fieldset>
                <div class="field"><label class="field-label" for="rv-c">${esc(t('review.comment'))}</label><textarea id="rv-c" name="comment" rows="3" maxlength="500"></textarea><p class="field-hint">${esc(t('review.commentHint'))}</p></div>
                <button type="submit" class="btn btn--primary">${icon('send')}<span>${esc(t('review.save'))}</span></button>
              </form>`}
        </section>

        <div class="summary-actions">
          <a class="btn btn--primary btn--lg" href="#/explorar">${icon('compass')}<span>${esc(t('summary.another'))}</span></a>
          <a class="btn btn--outline btn--lg" href="#/evolucion">${icon('trophy')}<span>${esc(t('nav.evolution'))}</span></a>
        </div>
      </div>
    </section>`;
    refreshIcons(root);
  };
  draw();

  const off = on(root, 'submit', '.review-form', (ev, form) => {
    ev.preventDefault();
    const rating = form.querySelector('input[name=rating]:checked')?.value;
    if (!rating) { showErrors(form, { rating: t('review.ratingRequired') }); return; }
    try {
      saveReview({ run, ownerId: app.owner, rating: Number(rating), comment: form.comment.value });
      toast(t('review.thanks'), { type: 'success' });
      draw();
    } catch (err) {
      toast(t(err.name === 'DuplicateError' ? 'review.duplicate' : 'error.save'), { type: 'error' });
    }
  });
  return () => off();
}
