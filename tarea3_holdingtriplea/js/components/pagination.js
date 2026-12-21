// Paginación accesible: muestra el rango visible y el total de registros.
import { icon } from '../core/dom.js';
import { formatNumber } from '../core/format.js';

export function pageSlice(rows, page, size) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { pages, current, items: rows.slice((current - 1) * size, current * size) };
}

function windowed(current, pages) {
  const set = new Set([1, pages, current - 1, current, current + 1]);
  const list = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const out = [];
  list.forEach((p, i) => { if (i && p - list[i - 1] > 1) out.push('…'); out.push(p); });
  return out;
}

export function paginationHtml({ total, page, size, label = 'registros' }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, total);
  const info = `<p class="pager__info">Mostrando <strong>${formatNumber(from)}–${formatNumber(to)}</strong> de <strong>${formatNumber(total)}</strong> ${label}</p>`;
  if (pages <= 1) return `<div class="pager">${info}</div>`;
  return `<div class="pager">${info}
    <nav class="pager__nav" aria-label="Paginación">
      <button type="button" class="pager__btn" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Página anterior">${icon('chevron-left')}</button>
      ${windowed(page, pages).map((p) => p === '…'
        ? '<span class="pager__gap" aria-hidden="true">…</span>'
        : `<button type="button" class="pager__btn" data-page="${p}" ${p === page ? 'aria-current="page"' : ''} aria-label="Página ${p}">${p}</button>`).join('')}
      <button type="button" class="pager__btn" data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Página siguiente">${icon('chevron-right')}</button>
    </nav></div>`;
}
