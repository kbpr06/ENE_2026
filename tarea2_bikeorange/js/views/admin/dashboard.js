// BO-15. Panel administrativo: indicadores calculados desde los registros del operador (RN-70).
import { t, loc, formatNumber, formatInt } from '../../core/i18n.js';
import { esc, icon, refreshIcons } from '../../core/dom.js';
import { operatorIndicators } from '../../services/stats.js';
import { getOperator } from '../../services/catalog.js';
import { barChart, dataTable, chartsAvailable } from './charts.js';

export default function dashboard(root, { admin }) {
  const op = getOperator(admin.operatorId);
  const k = operatorIndicators(admin.operatorId);
  const dayLabel = (d) => new Intl.DateTimeFormat(document.documentElement.lang, { weekday: 'short', day: 'numeric' }).format(d);
  const top = k.byExp.filter((r) => r.runs > 0).slice(0, 5);

  root.innerHTML = `
  <section class="admin-page">
    <header class="page-head"><div><p class="eyebrow">${esc(t('admin.tagOperator'))}</p><h1>${esc(t('admin.dashTitle'))}</h1><p class="page-lead">${esc(t('admin.dashLead', { name: op.name }))}</p></div>
      <div class="page-head-actions"><a class="btn btn--primary" href="#/admin/experiencias?nueva=1">${icon('plus')}<span>${esc(t('admin.newExp'))}</span></a></div></header>

    <dl class="kpi-grid">
      <div class="kpi">${icon('map')}<dt>${esc(t('admin.kpi.published'))}</dt><dd>${k.published}<small> / ${k.totalExperiences}</small></dd></div>
      <div class="kpi">${icon('bike')}<dt>${esc(t('admin.kpi.runs'))}</dt><dd>${k.finished}</dd></div>
      <div class="kpi">${icon('star')}<dt>${esc(t('admin.kpi.rating'))}</dt><dd>${k.reviewsCount ? esc(formatNumber(k.avgRating)) : '—'}<small> (${k.reviewsCount})</small></dd></div>
      <div class="kpi">${icon('users')}<dt>${esc(t('admin.kpi.explorers'))}</dt><dd>${k.explorers}</dd></div>
    </dl>

    <div class="admin-cols">
      <section class="panel" aria-labelledby="w-title">
        <h2 id="w-title" class="panel-title">${esc(t('admin.weekly'))}</h2>
        <div class="chart-box" ${chartsAvailable() ? '' : 'hidden'}><canvas id="c-week" role="img" aria-label="${esc(t('admin.weeklyAlt'))}"></canvas></div>
        ${dataTable(t('admin.weekly'), [t('admin.day'), t('admin.runs')], k.days.map((d) => [dayLabel(d.date), d.count]), { hidden: chartsAvailable() })}
      </section>
      <section class="panel" aria-labelledby="p-title">
        <h2 id="p-title" class="panel-title">${esc(t('admin.popular'))}</h2>
        ${top.length ? `<ol class="rank-list">${top.map((r) => `<li><span class="rank-name">${esc(loc(r.exp.name))}</span><span class="rank-val">${esc(t('admin.nRuns', { n: r.runs }))}${r.reviews ? ` · ★ ${esc(formatNumber(r.rating))}` : ''}</span></li>`).join('')}</ol>` : `<p class="muted">${esc(t('admin.noData'))}</p>`}
        <a class="link-more" href="#/admin/estadisticas">${esc(t('admin.nav.stats'))}${icon('arrow-right')}</a>
      </section>
    </div>
    <p class="muted small">${icon('info')}<span>${esc(t('admin.dataNote', { inProgress: formatInt(k.inProgress) }))}</span></p>
  </section>`;
  refreshIcons(root);
  const chart = barChart(root.querySelector('#c-week'), { labels: k.days.map((d) => dayLabel(d.date)), data: k.days.map((d) => d.count), color: getComputedStyle(document.documentElement).getPropertyValue('--brand').trim(), label: t('admin.runs') });
  return () => chart?.destroy();
}
