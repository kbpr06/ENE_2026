// Preferencias locales (ht_settings).
import { KEYS } from '../config.js';
import { load, save } from '../core/storage.js';

export function getSettings() {
  const s = load(KEYS.settings, {});
  return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
}

export function setSetting(name, value) {
  save(KEYS.settings, { ...getSettings(), [name]: value });
}
