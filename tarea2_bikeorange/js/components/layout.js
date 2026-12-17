// Estructuras de navegación: explorador (cabecera + navegación inferior móvil),
// recorrido activo (inmersiva) y administración (menú lateral).
import { app } from '../app.js';
import { t, loc } from '../core/i18n.js';
import { esc, icon, on, openModal, refreshIcons, announce, toast } from '../core/dom.js';
import { logo } from './graphics.js';
import { avatarSVG } from './avatar.js';
import * as catalog from '../services/catalog.js';
import * as auth from '../services/auth.js';
import { getActive } from '../services/ride.js';
import { getSettings, saveSettings, resetAccessibility } from '../services/settings.js';
import { totalPoints, levelFor } from '../services/gamification.js';
import { LANGS, LANG_NAMES } from '../config.js';

const EXPLORER_NAV = [
  ['/', 'nav.home', 'house'],
  ['/explorar', 'nav.explore', 'compass'],
  ['/mis-experiencias', 'nav.mine', 'bookmark'],
  ['/evolucion', 'nav.evolution', 'trophy']
];

export function explorerShell(path) {
  const op = app.operator;
  const user = app.user;
  const level = levelFor(totalPoints(app.owner)).level;
  const active = getActive(app.owner);
  const isActive = (p) => (p === '/' ? path === '/' : path.startsWith(p));
  return `
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand-link" href="#/" aria-label="${esc(op.name)} · ${esc(t('nav.home'))}">${logo({ name: op.name })}</a>
      <nav class="mainnav" aria-label="${esc(t('nav.main'))}">
        ${EXPLORER_NAV.map(([p, k, ic]) => `<a href="#${p}" class="mainnav-link" ${isActive(p) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${esc(t(k))}</span></a>`).join('')}
      </nav>
      <div class="topbar-tools">
        <label class="lang-select">
          ${icon('languages')}<span class="sr-only">${esc(t('settings.language'))}</span>
          <select data-action="lang" aria-label="${esc(t('settings.language'))}">
            ${LANGS.map((l) => `<option value="${l}" ${app.settings.lang === l ? 'selected' : ''}>${l.toUpperCase()}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="icon-btn" data-action="a11y" aria-label="${esc(t('a11y.open'))}" title="${esc(t('a11y.title'))}">${icon('accessibility')}</button>
        ${user
          ? `<a class="profile-chip" href="#/perfil" ${path.startsWith('/perfil') ? 'aria-current="page"' : ''}>${avatarSVG(level)}<span class="profile-chip-name">${esc(user.name.split(' ')[0])}</span></a>`
          : `<a class="btn btn--sm btn--outline" href="#/acceso">${icon('log-in')}<span>${esc(t('nav.login'))}</span></a>`}
      </div>
    </div>
  </header>
  ${active && !path.startsWith('/recorrido') ? activeBanner(active) : ''}
  <main id="main" class="main" tabindex="-1"><div id="view"></div></main>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        ${logo({ name: op.name, size: 'sm' })}
        <p>${esc(loc(op.slogan))}</p>
        <p class="footer-note">${icon('info')}<span>${esc(t('footer.demo'))}</span></p>
      </div>
      <div class="footer-col">
        <label class="field field--inline">
          <span class="field-label">${esc(t('footer.operator'))}</span>
          <select data-action="operator">
            ${catalog.operators().map((o) => `<option value="${o.id}" ${o.id === op.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
          </select>
        </label>
        <p class="footer-contact">${esc(op.contact?.email || '')} · ${esc(op.contact?.web || '')}</p>
      </div>
      <nav class="footer-links" aria-label="${esc(t('footer.links'))}">
        <a href="#/admin">${icon('briefcase')}<span>${esc(t('footer.operators'))}</span></a>
        <a href="../index.html">${icon('arrow-left')}<span>${esc(t('footer.portal'))}</span></a>
      </nav>
    </div>
  </footer>
  <nav class="bottomnav" aria-label="${esc(t('nav.mobile'))}">
    ${[...EXPLORER_NAV, ['/perfil', user ? 'nav.profile' : 'nav.login', user ? 'user' : 'log-in']].map(([p, k, ic]) => {
      const href = p === '/perfil' && !user ? '/acceso' : p;
      return `<a href="#${href}" ${isActive(p) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${esc(t(k === 'nav.mine' ? 'nav.mineShort' : k === 'nav.evolution' ? 'nav.evolutionShort' : k))}</span></a>`;
    }).join('')}
  </nav>`;
}

function activeBanner(run) {
  const exp = catalog.getExperience(run.experienceId);
  if (!exp) return '';
  return `<div class="resume-banner" role="region" aria-label="${esc(t('ride.savedTitle'))}">
    <div class="resume-inner">
      ${icon('bike')}
      <p><strong>${esc(t(run.status === 'paused' ? 'ride.savedPaused' : 'ride.savedActive'))}</strong> <span>${esc(loc(exp.name))}</span></p>
      <a class="btn btn--sm btn--primary" href="#/recorrido">${esc(t('ride.recover'))}</a>
    </div>
  </div>`;
}

/** Comportamiento común de la cabecera del explorador. */
export function bindExplorerShell(root) {
  on(root, 'change', '[data-action="lang"]', (ev) => {
    saveSettings({ lang: ev.target.value });
    app.applyEnvironment();
    app.rerender();
    announce(t('settings.langChanged', { lang: LANG_NAMES[ev.target.value] }));
  });
  on(root, 'change', '[data-action="operator"]', (ev) => {
    app.setOperator(ev.target.value);
    app.rerender();
    toast(t('footer.operatorChanged', { name: app.operator.name }), { type: 'info' });
  });
  on(root, 'click', '[data-action="a11y"]', () => openAccessibilityPanel());
}

/* ---------- Panel de accesibilidad (BO-13), disponible desde cualquier pantalla ---------- */
export function openAccessibilityPanel() {
  const s = getSettings();
  const radio = (name, value, label) => `<label class="seg-option"><input type="radio" name="${name}" value="${value}" ${s[name] === value ? 'checked' : ''}><span>${esc(label)}</span></label>`;
  const toggle = (name, label, hint) => `<label class="switch"><input type="checkbox" name="${name}" ${s[name] ? 'checked' : ''}><span class="switch-track" aria-hidden="true"></span><span class="switch-text"><span>${esc(label)}</span><small>${esc(hint)}</small></span></label>`;
  return openModal({
    title: t('a11y.title'), labelledIcon: 'accessibility', size: 'md',
    body: `
      <div class="a11y-panel">
        <fieldset class="fieldset">
          <legend>${esc(t('a11y.textSize'))}</legend>
          <div class="segmented">${radio('textSize', 'normal', t('a11y.normal'))}${radio('textSize', 'large', t('a11y.large'))}${radio('textSize', 'xlarge', t('a11y.xlarge'))}</div>
        </fieldset>
        ${toggle('highContrast', t('a11y.contrast'), t('a11y.contrastHint'))}
        ${toggle('highlightLinks', t('a11y.links'), t('a11y.linksHint'))}
        ${toggle('reduceMotion', t('a11y.motion'), t('a11y.motionHint'))}
        <label class="field">
          <span class="field-label">${esc(t('settings.language'))}</span>
          <select name="lang">${LANGS.map((l) => `<option value="${l}" ${s.lang === l ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}</select>
        </label>
        <div class="a11y-preview" aria-hidden="true">
          <p class="eyebrow">${esc(t('a11y.preview'))}</p>
          <p class="a11y-preview-title">${esc(t('a11y.previewTitle'))}</p>
          <p>${esc(t('a11y.previewText'))} <a href="#/explorar" tabindex="-1">${esc(t('home.ctaExplore'))}</a></p>
        </div>
        <p class="hint">${icon('info')}<span>${esc(t('a11y.saved'))}</span></p>
      </div>`,
    actions: [{ label: t('a11y.reset'), icon: 'rotate-ccw', variant: 'ghost', handler: (dlg) => {
      resetAccessibility(); app.applyEnvironment(); app.rerender();
      const ns = getSettings();
      dlg.querySelectorAll('input[type=checkbox]').forEach((c) => { c.checked = !!ns[c.name]; });
      dlg.querySelectorAll('input[name=textSize]').forEach((r) => { r.checked = r.value === ns.textSize; });
      announce(t('a11y.resetDone'));
      return false;
    } }, { label: t('common.done'), variant: 'primary', value: 'ok' }],
    onMount: (dlg) => {
      dlg.addEventListener('change', (ev) => {
        const el = ev.target;
        if (!el.name) return;
        const value = el.type === 'checkbox' ? el.checked : el.value;
        saveSettings({ [el.name]: value });
        app.applyEnvironment();
        if (el.name === 'lang') app.rerender();
        announce(t('a11y.applied'));
      });
    }
  });
}

/* ---------- Administración ---------- */
const ADMIN_NAV = [
  ['/admin/panel', 'admin.nav.dashboard', 'layout-dashboard'],
  ['/admin/experiencias', 'admin.nav.experiences', 'map'],
  ['/admin/estadisticas', 'admin.nav.stats', 'chart-column'],
  ['/admin/identidad', 'admin.nav.brand', 'palette'],
  ['/admin/configuracion', 'admin.nav.settings', 'settings']
];

export function adminShell(path, adminCtx) {
  const op = catalog.getOperator(adminCtx.operatorId);
  return `
  <div class="admin-layout">
    <aside class="admin-side" aria-label="${esc(t('admin.menu'))}">
      <div class="admin-brand">${logo({ name: op.name, size: 'sm' })}<span class="admin-tag">${esc(t('admin.tag'))}</span></div>
      <nav class="admin-nav">
        ${ADMIN_NAV.map(([p, k, ic]) => `<a href="#${p}" ${path.startsWith(p) || (p === '/admin/experiencias' && path.startsWith('/admin/editor')) ? 'aria-current="page"' : ''}>${icon(ic)}<span>${esc(t(k))}</span></a>`).join('')}
      </nav>
      <div class="admin-side-foot">
        <p class="admin-user">${icon('user-round')}<span>${esc(adminCtx.user.name)}</span></p>
        <button type="button" class="btn btn--ghost btn--sm" data-action="admin-logout">${icon('log-out')}<span>${esc(t('admin.logout'))}</span></button>
        <a class="admin-exit" href="#/">${icon('arrow-left')}<span>${esc(t('admin.toPublic'))}</span></a>
        <a class="admin-exit" href="../index.html">${icon('layout-grid')}<span>${esc(t('footer.portal'))}</span></a>
      </div>
    </aside>
    <div class="admin-main">
      <div class="admin-topbar">
        <p class="admin-op">${icon('building-2')}<span>${esc(t('admin.operator'))}: <strong>${esc(op.name)}</strong></span></p>
        <p class="badge badge--warn">${icon('shield-alert')}<span>${esc(t('admin.demoSecurity'))}</span></p>
        <button type="button" class="icon-btn" data-action="a11y" aria-label="${esc(t('a11y.open'))}">${icon('accessibility')}</button>
      </div>
      <main id="main" class="admin-content" tabindex="-1"><div id="view"></div></main>
    </div>
  </div>`;
}

export function bindAdminShell(root) {
  on(root, 'click', '[data-action="admin-logout"]', () => {
    auth.adminLogout();
    toast(t('admin.loggedOut'), { type: 'info' });
    app.navigate('/admin');
  });
}

export function immersiveShell() {
  return `<main id="main" class="main main--immersive" tabindex="-1"><div id="view"></div></main>`;
}

export { refreshIcons };
