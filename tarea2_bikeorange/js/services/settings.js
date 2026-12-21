// Preferencias de accesibilidad (bo_settings): tamaño de texto y contraste alto.
// El movimiento reducido sigue la preferencia del sistema operativo.
import * as db from '../core/storage.js';
import { KEYS, DEFAULT_SETTINGS, TEXT_SIZES } from '../config.js';

export function getSettings() {
  const s = { ...DEFAULT_SETTINGS, ...db.getObject(KEYS.settings, {}) };
  return { textSize: TEXT_SIZES[s.textSize] ? s.textSize : 'normal', highContrast: !!s.highContrast };
}
export function saveSettings(patch) { return db.setObject(KEYS.settings, { ...getSettings(), ...patch }); }
export function resetSettings() { return db.setObject(KEYS.settings, { ...DEFAULT_SETTINGS }); }

export function applySettings(s = getSettings(), root = document.documentElement) {
  root.dataset.textSize = s.textSize;
  root.classList.toggle('a11y-contrast', s.highContrast);
  root.classList.toggle('a11y-reduce-motion', !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
