// Utilidades de fecha, hora y texto. Las fechas se manejan como cadenas ISO locales (YYYY-MM-DD).

const pad = (n) => String(n).padStart(2, '0');

export function toISODate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

/** RN-13: fecha local del día (no UTC). */
export function todayISO(now = new Date()) { return toISODate(now); }

export function nowHM(now = new Date()) { return `${pad(now.getHours())}:${pad(now.getMinutes())}`; }

export function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d + days));
}

export function isISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isHM(value) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? ''); }

export function weekday(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** dd-mm-aaaa */
export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

export function formatLongDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const txt = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(y, m - 1, d));
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

export function formatNumber(n) { return new Intl.NumberFormat('es-CL').format(n); }

/** Texto comparable: minúsculas y sin tildes. */
export function normalizeText(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function compareText(a, b) { return String(a).localeCompare(String(b), 'es', { sensitivity: 'base' }); }

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
