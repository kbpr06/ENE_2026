// Estructura persistente de las vistas administrativas: menú lateral, barra superior y área de contenido.
import { PORTAL_URL } from '../config.js';
import { escapeHtml } from '../core/format.js';
import { icon, $ } from '../core/dom.js';
import { PERFILES } from '../data/catalogs.js';
import { companyName } from '../services/companies.js';
import { isotype } from './brand.js';

export const NAV = [
  { path: '/panel', label: 'Panel general', icon: 'layout-dashboard' },
  { path: '/trabajadores', label: 'Trabajadores', icon: 'users' },
  { path: '/reportes', label: 'Reportes', icon: 'file-bar-chart' },
  { path: '/usuarios', label: 'Usuarios', icon: 'user-cog' }
];

const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export function userBadge(user) {
  const scope = user.perfil === 'administrador' ? 'Holding' : companyName(user.id_empresa);
  return `<span class="avatar" aria-hidden="true">${escapeHtml(initials(user.nombre))}</span>
    <span class="topbar__who"><strong>${escapeHtml(user.nombre)}</strong>
    <span>${escapeHtml(PERFILES[user.perfil])} · ${escapeHtml(scope)}</span></span>`;
}

export function shellHtml(active, user) {
  return `
  <div class="app">
    <aside class="sidebar" id="sidebar" aria-label="Navegación">
      <a class="sidebar__brand" href="#/panel">${isotype(34, { light: true })}
        <span><strong>TRIPLE A</strong><small>Holding corporativo</small></span></a>
      <nav aria-label="Menú principal">
        <ul class="nav">
          ${NAV.map((n) => `<li><a class="nav__link" href="#${n.path}"${n.path === active ? ' aria-current="page"' : ''}>
            ${icon(n.icon)}<span>${n.label}</span></a></li>`).join('')}
        </ul>
      </nav>
      <div class="sidebar__footer">
        <a class="nav__link nav__link--muted" href="${PORTAL_URL}">${icon('arrow-left')}<span>Volver al portal ENE</span></a>
        <button type="button" class="nav__link" data-action="logout">${icon('log-out')}<span>Cerrar sesión</span></button>
      </div>
    </aside>
    <div class="backdrop" data-action="close-menu" hidden></div>
    <div class="main-area">
      <header class="topbar">
        <button type="button" class="icon-btn menu-toggle" data-action="toggle-menu" aria-controls="sidebar" aria-expanded="false" aria-label="Abrir menú">${icon('menu')}</button>
        <p class="topbar__title">Holding Triple A <span>· Gestión de personal y asistencia</span></p>
        <div class="topbar__user" id="topbar-user">${userBadge(user)}</div>
      </header>
      <main id="main" class="content" tabindex="-1"></main>
      <footer class="app-footer">Prototipo académico ENE 2026 · Datos ficticios almacenados localmente en este navegador.</footer>
    </div>
  </div>`;
}

/** Comportamiento del menú compacto en pantallas estrechas. */
export function bindShell(root, { onLogout }) {
  const sidebar = $('#sidebar', root);
  const toggle = $('[data-action="toggle-menu"]', root);
  const backdrop = $('.backdrop', root);
  const setOpen = (open) => {
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (open) $('.nav__link', sidebar)?.focus();
  };
  root.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'toggle-menu') setOpen(!sidebar.classList.contains('is-open'));
    else if (action === 'close-menu') setOpen(false);
    else if (action === 'logout') onLogout();
    else if (e.target.closest('.nav__link')) setOpen(false);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
}
