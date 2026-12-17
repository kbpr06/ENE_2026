// Gráficos administrativos con Chart.js; si no está disponible, se muestra la tabla equivalente.
import { esc } from '../../core/dom.js';
import { t } from '../../core/i18n.js';

export const chartsAvailable = () => typeof globalThis.Chart !== 'undefined';

/** Crea un gráfico de barras accesible: el canvas tiene descripción y siempre existe una tabla de datos. */
export function barChart(canvas, { labels, data, color, horizontal = false, label = '' }) {
  if (!chartsAvailable() || !canvas) return null;
  const reduce = document.documentElement.classList.contains('a11y-reduce-motion');
  return new globalThis.Chart(canvas, {
    type: 'bar',
    data: { labels, datasets: [{ label, data, backgroundColor: color, borderRadius: 6, maxBarThickness: 38 }] },
    options: {
      indexAxis: horizontal ? 'y' : 'x', responsive: true, maintainAspectRatio: false, animation: reduce ? false : { duration: 400 },
      plugins: { legend: { display: false } },
      scales: { [horizontal ? 'x' : 'y']: { beginAtZero: true, ticks: { precision: 0 } }, [horizontal ? 'y' : 'x']: { grid: { display: false } } }
    }
  });
}

export function doughnut(canvas, { labels, data, colors }) {
  if (!chartsAvailable() || !canvas) return null;
  const reduce = document.documentElement.classList.contains('a11y-reduce-motion');
  return new globalThis.Chart(canvas, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }] },
    options: { responsive: true, maintainAspectRatio: false, animation: reduce ? false : { duration: 400 }, plugins: { legend: { position: 'bottom' } }, cutout: '62%' }
  });
}

export function dataTable(caption, headers, rows, { hidden = true } = {}) {
  return `<details class="data-table" ${hidden ? '' : 'open'}><summary>${esc(t('admin.viewTable'))}</summary>
    <table class="table"><caption>${esc(caption)}</caption><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table></details>`;
}
