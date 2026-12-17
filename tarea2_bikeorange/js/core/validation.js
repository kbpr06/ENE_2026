// Validaciones centralizadas. Devuelven claves de mensajes traducibles.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function required(v) { return v !== undefined && v !== null && String(v).trim() !== ''; }
export function isEmail(v) { return EMAIL_RE.test(String(v || '').trim()); }
export function normalizeEmail(v) { return String(v || '').trim().toLowerCase(); }
export function isHexColor(v) { return /^#[0-9a-f]{6}$/i.test(String(v || '')); }
export function isLat(v) { const n = Number(v); return Number.isFinite(n) && n >= -90 && n <= 90; }
export function isLng(v) { const n = Number(v); return Number.isFinite(n) && n >= -180 && n <= 180; }
export function inRange(v, min, max) { const n = Number(v); return Number.isFinite(n) && n >= min && n <= max; }

/** Aplica un esquema { campo: [[regla, claveMensaje], ...] } y devuelve { campo: claveMensaje }. */
export function validate(data, schema) {
  const errors = {};
  for (const [field, rules] of Object.entries(schema)) {
    for (const [rule, message] of rules) {
      if (!rule(data[field], data)) { errors[field] = message; break; }
    }
  }
  return errors;
}

/* ---------- Contraste de color (WCAG 2.x) ---------- */
export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
/** Oscurece un color hasta alcanzar el contraste mínimo frente a un fondo. */
export function darkenUntil(hex, bg, min = 4.5) {
  let [r, g, b] = hexToRgb(hex);
  let out = hex.toUpperCase();
  for (let i = 0; i < 40 && contrastRatio(out, bg) < min; i++) {
    r *= 0.92; g *= 0.92; b *= 0.92;
    out = rgbToHex([r, g, b]);
  }
  return out;
}
export function mix(hex, withHex, ratio) {
  const a = hexToRgb(hex), b = hexToRgb(withHex);
  return rgbToHex(a.map((c, i) => c * (1 - ratio) + b[i] * ratio));
}
