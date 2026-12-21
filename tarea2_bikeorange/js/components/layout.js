// Estructuras de navegación: sitio público (cabecera + navegación inferior móvil),
// recorrido activo (pantalla inmersiva) y administración (menú lateral).
import { app } from '../app.js';
import { esc, icon, on, openModal, announce, toast, confirmDialog } from '../core/dom.js';
import { logo } from './graphics.js';
import { avatarSVG } from './avatar.js';
import { openAccess } from './access.js';
import * as auth from '../services/auth.js';
import * as rideSvc from '../services/ride.js';
import { rewardsOf, levelFor, resetGuestRewards } from '../services/gamification.js';
import { getSettings, saveSettings, resetSettings } from '../services/settings.js';
import { SLOGAN, TEXT_SIZES } from '../config.js';

const NAV = [['/', 'Inicio', 'house'], ['/explorar', 'Explorar', 'compass'], ['/perfil', 'Mi perfil', 'user-round']];

export function publicShell(path) {
  const brand = app.brand;
  const explorer = app.explorer;
  const level = levelFor(rewardsOf(app.ownerId).points).level;
  const run = rideSvc.getActive();
  const current = (p) => (p === '/' ? path === '/' : path.startsWith(p) || (p === '/explorar' && path.startsWith('/experiencia')));
  return `
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand-link" href="#/" aria-label="${esc(brand.name)}: inicio">${logo({ name: brand.name, mark: brand.logo })}</a>
      <nav class="mainnav" aria-label="Navegación principal">
        ${NAV.map(([p, l, ic]) => `<a href="#${p}" class="mainnav-link" ${current(p) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('')}
      </nav>
      <div class="topbar-tools">
        <button type="button" class="icon-btn" data-action="a11y" aria-label="Accesibilidad: tamaño de texto y contraste" title="Accesibilidad">${icon('accessibility')}</button>
        ${explorer
          ? `<a class="profile-chip" href="#/perfil">${avatarSVG(level)}<span class="profile-chip-name">${esc(explorer.isGuest ? 'Invitado' : explorer.name.split(' ')[0])}</span></a>`
          : `<button type="button" class="btn btn--sm btn--outline" data-action="access">${icon('log-in')}<span>Ingresar</span></button>`}
      </div>
    </div>
  </header>
  ${run && !path.startsWith('/recorrido') ? `<div class="resume-banner" role="region" aria-label="Recorrido en curso">
    <div class="resume-inner">${icon('bike')}
      <p><strong>${run.status === 'paused' ? 'Recorrido en pausa' : 'Recorrido en curso'}:</strong> <span>${esc(run.experienceName)}</span></p>
      <a class="btn btn--sm btn--primary" href="#/recorrido">Volver al recorrido</a>
    </div></div>` : ''}
  <main id="main" class="main" tabindex="-1"><div id="view"></div></main>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        ${logo({ name: brand.name, mark: brand.logo, size: 'sm' })}
        <p>${esc(SLOGAN)}</p>
        <p class="footer-note">${icon('info')}<span>Prototipo académico con datos ficticios. Trazados y distancias referenciales; el desplazamiento es simulado.</span></p>
      </div>
      <nav class="footer-links" aria-label="Enlaces del pie de página">
        <a href="#/admin">${icon('briefcase')}<span>Administración</span></a>
        <a href="../index.html">${icon('arrow-left')}<span>Portal ENE</span></a>
      </nav>
    </div>
  </footer>
  <nav class="bottomnav" aria-label="Navegación inferior">
    ${NAV.map(([p, l, ic]) => `<a href="#${p}" ${current(p) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('')}
  </nav>`;
}

export function bindPublicShell(root) {
  on(root, 'click', '[data-action="a11y"]', () => openAccessibilityPanel());
  on(root, 'click', '[data-action="access"]', () => openAccess());
}

/** Cierra la sesión del explorador o el modo invitado. Si hay un recorrido en curso, se advierte antes de descartarlo. */
export async function endExplorerSession() {
  const run = rideSvc.getActive();
  const ok = await confirmDialog({
    title: app.guest ? 'Salir del modo invitado' : 'Cerrar sesión',
    message: run ? `Tienes un recorrido en curso (${run.experienceName}). Si sales, se descartará sin registrar sus resultados.`
      : app.guest ? 'Los resultados de esta sesión de invitado se perderán.' : 'Tu historial y tus recompensas quedan guardados en tu cuenta.',
    confirmLabel: app.guest ? 'Salir' : 'Cerrar sesión', danger: !!run, icon: 'log-out'
  });
  if (!ok) return false;
  if (run) rideSvc.discard();
  if (app.user) auth.logout(); // La sesión administrativa es independiente del modo invitado.
  auth.endGuest(); resetGuestRewards();
  toast('Sesión finalizada.', { type: 'info' });
  app.navigate('/');
  return true;
}

/* ---------- Panel de accesibilidad: tamaño de texto y contraste (bo_settings) ---------- */
export function openAccessibilityPanel() {
  const body = (s) => `
    <div class="a11y-panel">
      <fieldset class="fieldset"><legend>Tamaño del texto</legend>
        <div class="segmented">${Object.entries(TEXT_SIZES).map(([v, l]) => `<label class="seg-option"><input type="radio" name="textSize" value="${v}" ${s.textSize === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      </fieldset>
      <label class="switch"><input type="checkbox" name="highContrast" ${s.highContrast ? 'checked' : ''}><span class="switch-track" aria-hidden="true"></span>
        <span class="switch-text"><span>Contraste alto</span><small>Refuerza bordes, textos y colores de la interfaz.</small></span></label>
      <p class="hint">${icon('info')}<span>Los cambios se aplican y guardan de inmediato. El movimiento reducido sigue la preferencia de tu sistema.</span></p>
    </div>`;
  return openModal({
    title: 'Accesibilidad', labelledIcon: 'accessibility', size: 'sm',
    body: body(getSettings()),
    actions: [
      { label: 'Restablecer', icon: 'rotate-ccw', variant: 'ghost', handler: (dlg) => {
        const s = resetSettings(); app.applyEnvironment();
        dlg.querySelector('[name=highContrast]').checked = s.highContrast;
        dlg.querySelectorAll('[name=textSize]').forEach((r) => { r.checked = r.value === s.textSize; });
        announce('Preferencias de accesibilidad restablecidas.');
        return false;
      } },
      { label: 'Listo', variant: 'primary', value: 'ok' }
    ],
    onMount: (dlg) => dlg.addEventListener('change', (ev) => {
      const el = ev.target;
      if (!el.name) return;
      saveSettings({ [el.name]: el.type === 'checkbox' ? el.checked : el.value });
      app.applyEnvironment();
      announce('Preferencia aplicada.');
    })
  });
}

/* ---------- Administración (BO-07) ---------- */
const ADMIN_NAV = [['/admin/experiencias', 'Experiencias', 'map'], ['/admin/marca', 'Identidad comercial', 'palette']];

export function adminShell(path, admin) {
  const brand = app.brand;
  return `
  <div class="admin-layout">
    <aside class="admin-side" aria-label="Menú de administración">
      <div class="admin-brand">${logo({ name: brand.name, mark: brand.logo, size: 'sm' })}<span class="admin-tag">Administración</span></div>
      <nav class="admin-nav">
        ${ADMIN_NAV.map(([p, l, ic]) => `<a href="#${p}" ${path.startsWith(p) || (p === '/admin/experiencias' && path.startsWith('/admin/editor')) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('')}
      </nav>
      <div class="admin-side-foot">
        <p class="admin-user">${icon('user-round')}<span>${esc(admin.name)}</span></p>
        <button type="button" class="btn btn--ghost btn--sm" data-action="admin-logout">${icon('log-out')}<span>Cerrar sesión</span></button>
        <a class="admin-exit" href="#/">${icon('arrow-left')}<span>Ver sitio público</span></a>
        <a class="admin-exit" href="../index.html">${icon('layout-grid')}<span>Portal ENE</span></a>
      </div>
    </aside>
    <div class="admin-main">
      <div class="admin-topbar">
        <p class="badge badge--warn">${icon('shield-alert')}<span>Acceso demostrativo: no constituye seguridad productiva</span></p>
        <button type="button" class="icon-btn" data-action="a11y" aria-label="Accesibilidad: tamaño de texto y contraste">${icon('accessibility')}</button>
      </div>
      <main id="main" class="admin-content" tabindex="-1"><div id="view"></div></main>
    </div>
  </div>`;
}

export function bindAdminShell(root) {
  on(root, 'click', '[data-action="admin-logout"]', () => {
    auth.logout();
    toast('Sesión administrativa cerrada.', { type: 'info' });
    app.navigate('/admin');
  });
}

export function immersiveShell() {
  return '<main id="main" class="main main--immersive" tabindex="-1"><div id="view"></div></main>';
}
