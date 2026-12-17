// Configuración de idioma y accesibilidad (RN-54 a RN-56) e identidad comercial (RN-63).
import * as db from '../core/storage.js';
import { KEYS, DEFAULT_SETTINGS } from '../config.js';
import { contrastRatio, darkenUntil, mix, isHexColor } from '../core/validation.js';

export function getSettings() { return { ...DEFAULT_SETTINGS, ...db.getObject(KEYS.settings, {}) }; }
export function saveSettings(patch) { return db.setObject(KEYS.settings, { ...getSettings(), ...patch }); }
export function resetAccessibility() {
  const s = getSettings();
  return db.setObject(KEYS.settings, { ...DEFAULT_SETTINGS, lang: s.lang, operatorId: s.operatorId });
}

export function applySettings(s = getSettings(), root = document.documentElement) {
  root.lang = s.lang;
  root.dataset.textSize = s.textSize;
  root.classList.toggle('a11y-contrast', !!s.highContrast);
  root.classList.toggle('a11y-links', !!s.highlightLinks);
  const sysReduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('a11y-reduce-motion', !!s.reduceMotion || !!sysReduce);
}

/* ---------- Identidad comercial con control de contraste ---------- */
const PAPER = '#F7F6F2';
const INK = '#191C1B';
const WHITE = '#FFFFFF';

/** Evalúa un color principal: texto sobre botón, variante para textos y legibilidad (WCAG AA 4,5:1). */
export function brandPalette(primary) {
  const base = isHexColor(primary) ? primary.toUpperCase() : '#DE2E03';
  const onWhite = contrastRatio(base, WHITE);
  const onInk = contrastRatio(base, INK);
  const onPrimary = onWhite >= onInk ? WHITE : INK;
  const buttonRatio = Math.max(onWhite, onInk);
  const ink = darkenUntil(base, PAPER, 4.5);
  return {
    primary: base, onPrimary, ink, soft: mix(base, '#FFFFFF', 0.88), softer: mix(base, '#FFFFFF', 0.94),
    buttonRatio, inkRatio: contrastRatio(ink, PAPER), legible: buttonRatio >= 4.5
  };
}

export function applyBrand(operator, root = document.documentElement) {
  const p = brandPalette(operator?.primaryColor);
  root.style.setProperty('--brand', p.primary);
  root.style.setProperty('--brand-on', p.onPrimary);
  root.style.setProperty('--brand-ink', p.ink);
  root.style.setProperty('--brand-soft', p.soft);
  root.style.setProperty('--brand-softer', p.softer);
  return p;
}
