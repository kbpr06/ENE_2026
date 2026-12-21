// Gráficos SVG/HTML livianos. Cada gráfico incluye valores en texto para no depender del color.
import { escapeHtml, formatNumber } from '../core/format.js';

export const STATUS_COLORS = { enJornada: 'var(--c-shift)', finalizada: 'var(--c-done)', sinRegistro: 'var(--c-none)' };

/** Anillo de proporción. segments: [{ value, color }] */
export function donut(segments, { center = '', caption = '', label = '' } = {}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = total ? segments.filter((s) => s.value > 0).map((s) => {
    const len = (s.value / total) * c;
    const arc = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${s.color}" stroke-width="18"
      stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
    offset += len;
    return arc;
  }).join('') : '';
  return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="${escapeHtml(label)}">
    <circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--c-track)" stroke-width="18"/>
    ${arcs}
    <text x="70" y="69" text-anchor="middle" class="donut__value">${escapeHtml(center)}</text>
    <text x="70" y="88" text-anchor="middle" class="donut__caption">${escapeHtml(caption)}</text>
  </svg>`;
}

/** Barras horizontales apiladas por estado del día. rows: [{ label, total, parts: [{ value, color, name }] }] */
export function stackedBars(rows) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return `<ul class="hbars">${rows.map((r) => `
    <li class="hbars__row">
      <div class="hbars__head"><span class="hbars__label">${escapeHtml(r.label)}</span>
        <span class="hbars__value">${formatNumber(r.total)} activos</span></div>
      <div class="hbars__track" role="img" aria-label="${escapeHtml(`${r.label}: ${r.parts.map((p) => `${p.value} ${p.name}`).join(', ')}`)}">
        <div class="hbars__fill" style="width:${(r.total / max) * 100}%">
          ${r.parts.map((p) => (p.value ? `<span style="flex:${p.value};background:${p.color}" title="${escapeHtml(`${p.name}: ${p.value}`)}"></span>` : '')).join('')}
        </div>
      </div>
    </li>`).join('')}</ul>`;
}

/** Barras verticales para reportes de dotación. data: [{ label, value }] */
export function columnChart(data, { label = '' } = {}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return `<div class="columns" role="img" aria-label="${escapeHtml(label)}">
    ${data.map((d) => `<div class="columns__item">
      <span class="columns__value">${formatNumber(d.value)}</span>
      <div class="columns__bar" style="height:${Math.max((d.value / max) * 100, d.value ? 3 : 0)}%"></div>
      <span class="columns__label">${escapeHtml(d.label)}</span>
    </div>`).join('')}
  </div>`;
}
