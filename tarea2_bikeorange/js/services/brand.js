// Identidad comercial configurable (RF-08, RN-12): nombre, logotipo y color principal.
// Cambiar la marca solo modifica variables visuales; la lógica de la plataforma no se altera.
import * as db from '../core/storage.js';
import { KEYS, DEFAULT_BRAND } from '../config.js';
import { contrastRatio, darkenUntil, mix, isHexColor } from '../core/validation.js';

/** Logotipos disponibles: símbolos vectoriales propios (ver components/graphics.js). */
export const LOGOS = Object.freeze({ bike: 'Bicicleta', wheel: 'Rueda', compass: 'Brújula', mountain: 'Cerro' });

const PAPER = '#F7F6F2';
const INK = '#191C1B';
const WHITE = '#FFFFFF';

export function getBrand() {
  const b = { ...DEFAULT_BRAND, ...db.getObject(KEYS.brand, {}) };
  return {
    name: String(b.name || '').trim() || DEFAULT_BRAND.name,
    logo: LOGOS[b.logo] ? b.logo : DEFAULT_BRAND.logo,
    color: isHexColor(b.color) ? b.color.toUpperCase() : DEFAULT_BRAND.color
  };
}

/** Evalúa un color principal: texto sobre botones, variante para textos y legibilidad (WCAG AA 4,5:1). */
export function brandPalette(color) {
  const base = isHexColor(color) ? color.toUpperCase() : DEFAULT_BRAND.color;
  const onWhite = contrastRatio(base, WHITE);
  const onInk = contrastRatio(base, INK);
  const ink = darkenUntil(base, PAPER, 4.5);
  return {
    primary: base, onPrimary: onWhite >= onInk ? WHITE : INK, ink,
    soft: mix(base, WHITE, 0.88), softer: mix(base, WHITE, 0.94),
    buttonRatio: Math.max(onWhite, onInk), inkRatio: contrastRatio(ink, PAPER),
    legible: Math.max(onWhite, onInk) >= 4.5
  };
}

export function brandErrors(data) {
  const errors = {};
  const name = String(data.name || '').trim();
  if (name.length < 2 || name.length > 30) errors.name = 'El nombre debe tener entre 2 y 30 caracteres.';
  if (!LOGOS[data.logo]) errors.logo = 'Selecciona un logotipo.';
  if (!isHexColor(data.color)) errors.color = 'Ingresa un color hexadecimal, por ejemplo #DE2E03.';
  else if (!brandPalette(data.color).legible) errors.color = 'El color no alcanza un contraste legible (4,5:1) con texto blanco ni oscuro.';
  return errors;
}

export function saveBrand(data) {
  const errors = brandErrors(data);
  if (Object.keys(errors).length) return { errors };
  return { brand: db.setObject(KEYS.brand, { name: String(data.name).trim(), logo: data.logo, color: data.color.toUpperCase() }) };
}

export function resetBrand() { db.setObject(KEYS.brand, { ...DEFAULT_BRAND }); return getBrand(); }

export function applyBrand(brand = getBrand(), root = document.documentElement) {
  const p = brandPalette(brand.color);
  root.style.setProperty('--brand', p.primary);
  root.style.setProperty('--brand-on', p.onPrimary);
  root.style.setProperty('--brand-ink', p.ink);
  root.style.setProperty('--brand-soft', p.soft);
  root.style.setProperty('--brand-softer', p.softer);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.primary);
  return p;
}
