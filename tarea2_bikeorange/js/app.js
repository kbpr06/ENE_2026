// Contexto compartido de la aplicación: identidad del explorador, perfil administrativo, marca y navegación.
import * as auth from './services/auth.js';
import { GUEST_ID } from './services/gamification.js';
import { getBrand, applyBrand } from './services/brand.js';
import { getSettings, applySettings } from './services/settings.js';

export const app = {
  /** Explorador registrado con sesión iniciada. */
  get user() { return auth.currentUser(); },
  /** Invitado en memoria (sin historial permanente). */
  get guest() { return auth.currentGuest(); },
  get admin() { return auth.currentAdmin(); },
  /** Explorador actual: cuenta registrada, invitado o ninguno. */
  get explorer() {
    const u = auth.currentUser();
    if (u) return { name: u.name, explorerType: u.explorerType, isGuest: false };
    const g = auth.currentGuest();
    return g ? { name: g.name, explorerType: g.explorerType, isGuest: true } : null;
  },
  /** Propietario de las recompensas: identificador del usuario o del invitado. */
  get ownerId() { return auth.currentUser()?.id || (auth.currentGuest() ? GUEST_ID : null); },
  get brand() { return getBrand(); },
  navigate(path) {
    if (location.hash === `#${path}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = path;
  },
  applyEnvironment() { applySettings(getSettings()); applyBrand(getBrand()); },
  rerender: () => {}
};

export function query() {
  return Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] || ''));
}
