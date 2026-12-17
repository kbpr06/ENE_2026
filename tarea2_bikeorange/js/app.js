// Contexto compartido de la aplicación: sesión, propietario, operador seleccionado e idioma.
import * as auth from './services/auth.js';
import * as catalog from './services/catalog.js';
import { getSettings, saveSettings, applySettings, applyBrand } from './services/settings.js';
import { setLang } from './core/i18n.js';
import { DEFAULT_OPERATOR_SETTINGS } from './config.js';

export const app = {
  get session() { return auth.getSession(); },
  get user() { return auth.currentUser(); },
  get owner() { return auth.ownerId(); },
  get isGuest() { return !auth.currentUser(); },
  get settings() { return getSettings(); },
  get operatorId() {
    const id = getSettings().operatorId;
    return catalog.getOperator(id) ? id : 'op_bikeorange';
  },
  get operator() { return catalog.getOperator(this.operatorId); },
  opSettings(operatorId = this.operatorId) {
    return { ...DEFAULT_OPERATOR_SETTINGS, ...(catalog.getOperator(operatorId)?.settings || {}) };
  },
  navigate(path) {
    if (location.hash === `#${path}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = path;
  },
  /** Aplica idioma, accesibilidad e identidad del operador indicado (o el seleccionado). */
  applyEnvironment(operatorId) {
    const s = getSettings();
    setLang(s.lang);
    applySettings(s);
    applyBrand(catalog.getOperator(operatorId || this.operatorId));
  },
  setOperator(id) { saveSettings({ operatorId: id }); this.applyEnvironment(); },
  rerender: () => {}
};
