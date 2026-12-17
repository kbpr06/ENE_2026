// Internacionalización de la interfaz y de contenidos turísticos.
import { STRINGS } from '../i18n/strings.js';
import { LANGS } from '../config.js';

let current = 'es';
const IDX = { es: 0, en: 1, pt: 2 };

export function setLang(lang) { current = LANGS.includes(lang) ? lang : 'es'; }
export function getLang() { return current; }

/** Traduce una clave de interfaz. Si falta la traducción, usa el español. */
export function t(key, params) {
  const entry = STRINGS[key];
  let text = entry ? (entry[IDX[current]] || entry[0]) : key;
  if (params) text = text.replace(/\{(\w+)\}/g, (_, p) => (params[p] ?? ''));
  return text;
}

export function hasKey(key) { return Object.prototype.hasOwnProperty.call(STRINGS, key); }

/**
 * Obtiene un texto de contenido multilingüe ({es, en, pt}).
 * Devuelve el texto y si fue necesario recurrir al español (RN-42).
 */
export function locInfo(value, lang = current) {
  if (value == null) return { text: '', fallback: false, lang };
  if (typeof value === 'string') return { text: value, fallback: false, lang };
  const own = value[lang];
  if (own && String(own).trim()) return { text: own, fallback: false, lang };
  return { text: value.es || Object.values(value).find(Boolean) || '', fallback: lang !== 'es', lang: 'es' };
}

export function loc(value, lang = current) { return locInfo(value, lang).text; }

export function formatNumber(n, digits = 1) {
  return new Intl.NumberFormat(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}
export function formatInt(n) { return new Intl.NumberFormat(locale()).format(Math.round(n)); }
export function formatDate(iso) {
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}
export function formatDateTime(iso) {
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
export function formatDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function formatMinutes(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
function locale() { return { es: 'es-CL', en: 'en-US', pt: 'pt-BR' }[current]; }
