// Fechas, números y texto. Las fechas de calendario se manejan como cadenas locales AAAA-MM-DD.
const pad = (n) => String(n).padStart(2, '0');

export const aISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hoyISO = (ahora = new Date()) => aISO(ahora);
/** Fecha local de una marca de tiempo ISO. */
export const diaDe = (marca) => aISO(new Date(marca));

export function sumarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  return aISO(new Date(a, m - 1, d + dias));
}

export function esFecha(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor ?? '')) return false;
  const [a, m, d] = valor.split('-').map(Number);
  return aISO(new Date(a, m - 1, d)) === valor;
}

export const fecha = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('-') : '—');
export const hora = (marca) => { const d = new Date(marca); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const fechaHora = (marca) => `${fecha(diaDe(marca))} ${hora(marca)}`;

export function fechaLarga(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  const texto = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(a, m - 1, d));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function mesLargo(mes) {
  const [a, m] = mes.split('-').map(Number);
  return new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric' }).format(new Date(a, m - 1, 1));
}

const agrupar = (n) => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const numero = (n) => `${n < 0 ? '−' : ''}${agrupar(Math.round(n))}`;
export const pesos = (n) => `${n < 0 ? '−' : ''}$${agrupar(Math.round(n))}`;
export const cantidad = (n, unidad) => `${numero(n)} ${unidad}`;
export const costo = (n) => `$${String(n).replace('.', ',')}`;

/** Texto comparable: minúsculas, sin tildes y sin espacios repetidos. */
export const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const limpiar = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
export const escapar = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Entero desde un campo de formulario; NaN si está vacío o no es un entero. */
export function entero(valor) {
  const t = String(valor ?? '').trim();
  return /^-?\d+$/.test(t) ? Number(t) : NaN;
}

/** Valida un RUT mediante su dígito verificador (módulo 11). */
export function rutValido(valor) {
  const c = String(valor ?? '').replace(/[.\s-]/g, '').toUpperCase();
  if (!/^\d{7,8}[\dK]$/.test(c)) return false;
  let suma = 0;
  let factor = 2;
  for (const d of [...c.slice(0, -1)].reverse()) { suma += Number(d) * factor; factor = factor === 7 ? 2 : factor + 1; }
  const r = 11 - (suma % 11);
  return c.slice(-1) === (r === 11 ? '0' : r === 10 ? 'K' : String(r));
}

export function formatearRut(valor) {
  const c = String(valor ?? '').replace(/[.\s-]/g, '').toUpperCase();
  return `${agrupar(Number(c.slice(0, -1)))}-${c.slice(-1)}`;
}
