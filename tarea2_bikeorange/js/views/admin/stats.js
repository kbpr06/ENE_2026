// BO-19. Estadísticas y valoraciones del operador seleccionado (calculadas desde los registros).
import { t, loc, formatNumber, formatDate } from '../../core/i18n.js';
import { esc, icon, refreshIcons } from '../../core/dom.js';
import { operatorIndicators } from '../../services/stats.js';
import { getExperience } from '../../services/catalog.js';
import { stars } from '../../components/cards.js';
import { barChart, doughnut, dataTable, chartsAvailable } from './charts.js';

export default function stats(root, { admin }) {
  const k = operatorIndicators(admin.operatorId);
  const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim();
  const pct = (n) => `${formatNumber(n * 100)} %`;
  const exps = k.byExp.filter((r) => r.exp.status !== 'draft' || r.runs);
  const interests = Object.entries(k.interests).sort((a, b) => b[1] - a[1]);
  const ch = k.challenges;
  const hidden = chartsAvailable();

  root.innerHTML = `
  <section class="admin-page">
    <header class="page-head"><div><h1>${esc(t('admin.statsTitle'))}</h1><p class="page-lead">${esc(t('admin.statsLead'))}</p></div></header>
    <dl class="kpi-grid">
      <div class="kpi">${icon('play')}<dt>${esc(t('admin.kpi.started'))}</dt><dd>${k.started}</dd></div>
      <div class="kpi">${icon('flag')}<dt>${esc(t('admin.kpi.completed'))}</dt><dd>${k.completed}</dd></div>
      <div class="kpi">${icon('percent')}<dt>${esc(t('admin.kpi.rate'))}</dt><dd>${esc(pct(k.completionRate))}</dd></div>
      <div class="kpi">${icon('puzzle')}<dt>${esc(t('admin.kpi.challenges'))}</dt><dd>${ch.answered ? esc(pct(ch.correct / ch.answered)) : '—'}<small> ${esc(t('admin.kpi.correctOf', { n: ch.correct, total: ch.answered }))}</small></dd></div>
    </dl>
    <p class="muted small">${esc(t('admin.rateNote'))}</p>

    <div class="admin-cols">
      <section class="panel" aria-labelledby="s1"><h2 id="s1" class="panel-title">${esc(t('admin.byExp'))}</h2>
        <div class="chart-box chart-box--tall" ${hidden ? '' : 'hidden'}><canvas id="c-exp" role="img" aria-label="${esc(t('admin.byExpAlt'))}"></canvas></div>
        ${dataTable(t('admin.byExp'), [t('admin.col.exp'), t('admin.runs'), t('admin.kpi.completed'), t('admin.kpi.rating')], exps.map((r) => [loc(r.exp.name), r.runs, r.completed, r.reviews ? formatNumber(r.rating) : '—']), { hidden })}
      </section>
      <section class="panel" aria-labelledby="s2"><h2 id="s2" class="panel-title">${esc(t('admin.profiles'))}</h2>
        <div class="chart-box" ${hidden ? '' : 'hidden'}><canvas id="c-prof" role="img" aria-label="${esc(t('admin.profilesAlt'))}"></canvas></div>
        ${dataTable(t('admin.profiles'), [t('admin.profile'), t('admin.runs')], [[t('audience.tourist'), k.profiles.tourist], [t('audience.local'), k.profiles.local], [t('admin.unknownProfile'), k.profiles.unknown]], { hidden })}
      </section>
      <section class="panel" aria-labelledby="s3"><h2 id="s3" class="panel-title">${esc(t('admin.ratings'))}</h2>
        <p class="rating-big">${k.reviewsCount ? `<strong>${esc(formatNumber(k.avgRating))}</strong>${stars(k.avgRating)}<span class="muted">${esc(t('detail.reviews', { n: k.reviewsCount }))}</span>` : esc(t('admin.noData'))}</p>
        <ul class="dist-list">${[5, 4, 3, 2, 1].map((n) => { const v = k.distribution[n - 1]; const w = k.reviewsCount ? Math.round((v / k.reviewsCount) * 100) : 0; return `<li><span>${n} ★</span><span class="dist-bar" aria-hidden="true"><span style="width:${w}%"></span></span><span>${v}</span></li>`; }).join('')}</ul>
      </section>
      <section class="panel" aria-labelledby="s4"><h2 id="s4" class="panel-title">${esc(t('admin.interests'))}</h2>
        ${interests.length ? `<ul class="dist-list">${interests.map(([c, v]) => `<li><span>${esc(t(`cat.${c}`))}</span><span class="dist-bar" aria-hidden="true"><span style="width:${Math.round((v / k.finished) * 100)}%"></span></span><span>${v}</span></li>`).join('')}</ul>` : `<p class="muted">${esc(t('admin.noData'))}</p>`}
        <p class="muted small">${esc(t('admin.interestsNote'))}</p>
      </section>
    </div>

    <section class="panel" aria-labelledby="s5"><h2 id="s5" class="panel-title">${esc(t('admin.comments'))} <span class="count-badge">${k.comments.length}</span></h2>
      ${k.comments.length ? `<ul class="comment-list">${k.comments.map((c) => `<li><p>${stars(c.rating)} <strong>${esc(loc(getExperience(c.experienceId)?.name) || '—')}</strong> <span class="muted small">${esc(formatDate(c.createdAt))}</span></p><p>${esc(c.comment)}</p></li>`).join('')}</ul>` : `<p class="muted">${esc(t('admin.noComments'))}</p>`}
    </section>
  </section>`;
  refreshIcons(root);

  const charts = [
    barChart(root.querySelector('#c-exp'), { labels: exps.map((r) => loc(r.exp.name)), data: exps.map((r) => r.runs), color: brand, horizontal: true, label: t('admin.runs') }),
    doughnut(root.querySelector('#c-prof'), { labels: [t('audience.tourist'), t('audience.local'), t('admin.unknownProfile')], data: [k.profiles.tourist, k.profiles.local, k.profiles.unknown], colors: [brand, '#287354', '#B9B4AA'] })
  ];
  return () => charts.forEach((c) => c?.destroy());
}
