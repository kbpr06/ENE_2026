// Punto de entrada de Holding Triple A: datos iniciales, enrutador por hash y cinco pantallas (HT-01 a HT-05).
import { isPersistent, StorageError } from './core/storage.js';
import { $, toast, refreshIcons } from './core/dom.js';
import { escapeHtml } from './core/format.js';
import { ensureSeed } from './services/seed.js';
import { currentUser, logout } from './services/auth.js';
import { sessionKey } from './services/scope.js';
import { KEYS } from './config.js';
import { shellHtml, bindShell, userBadge } from './components/layout.js';

import renderLogin from './views/login.js';
import renderPanel from './views/panel.js';
import renderWorkers from './views/workers.js';
import renderReports from './views/reports.js';
import renderUsers from './views/users.js';

const VIEWS = {
  '/panel': renderPanel,          // HT-02
  '/trabajadores': renderWorkers, // HT-03
  '/reportes': renderReports,     // HT-04
  '/usuarios': renderUsers        // HT-05
};

const root = document.getElementById('root');
let shellFor = null;   // sesión y alcance para los que se construyó la estructura persistente
let cleanup = null;

const go = (path) => { if (location.hash !== `#${path}`) location.hash = `#${path}`; else render(); };

function renderFatal(err) {
  root.innerHTML = `
    <main class="fatal" id="main">
      <h1>No fue posible cargar los datos</h1>
      <p>${escapeHtml(err.message)}</p>
      <p>La información almacenada no se reinició automáticamente para evitar pérdidas.
      Para restablecer la demostración, elimine los datos del sitio en la configuración del navegador y vuelva a abrir el módulo.</p>
      <a class="btn btn--secondary" href="../index.html">Volver al portal ENE</a>
    </main>`;
}

function render() {
  try { cleanup?.(); } catch { /* vista anterior */ }
  cleanup = null;
  const path = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  const user = currentUser();

  if (!user) {
    shellFor = null;
    if (path !== '/login') { go('/login'); return; }
    renderLogin(root, { onSuccess: () => go('/panel') });
    return;
  }
  const view = VIEWS[path];
  if (!view) { go('/panel'); return; }

  // RN-07: las vistas administrativas exigen una sesión demostrativa vigente.
  if (shellFor !== sessionKey()) {
    root.innerHTML = shellHtml(path, user);
    bindShell($('.app', root), { onLogout: () => { logout(); toast('Sesión cerrada.', 'info'); go('/login'); } });
    shellFor = sessionKey();
  }
  root.querySelectorAll('.nav__link[href^="#/"]').forEach((a) => {
    if (a.getAttribute('href') === `#${path}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  // Contenedor nuevo en cada navegación: evita acumular controladores de eventos.
  const main = $('#main', root);
  const container = document.createElement('div');
  container.className = 'view';
  main.replaceChildren(container);
  cleanup = view(container, {
    onSelfUpdated: () => {
      const me = currentUser();
      if (shellFor !== sessionKey()) render(); // Cambió el perfil o la empresa de la propia cuenta.
      else if (me) { $('#topbar-user', root).innerHTML = userBadge(me); }
    }
  }) ?? null;
  refreshIcons();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function start() {
  try {
    const created = await ensureSeed();
    if (created) console.info('Holding Triple A: datos de demostración inicializados.');
  } catch (err) {
    console.error(err);
    renderFatal(err);
    return;
  }
  if (!isPersistent()) toast('El almacenamiento local no está disponible: los cambios se perderán al cerrar la página.', 'warning');
  window.addEventListener('hashchange', () => {
    try { render(); } catch (err) { handleError(err); }
  });
  // Si la sesión o su alcance cambian en otra pestaña, se descarta lo mostrado en esta.
  window.addEventListener('storage', (e) => {
    if (![KEYS.session, KEYS.users].includes(e.key) || (shellFor ?? '') === sessionKey()) return;
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    try { render(); } catch (err) { handleError(err); }
  });
  try { render(); } catch (err) { handleError(err); }
}

function handleError(err) {
  console.error(err);
  if (err instanceof StorageError) renderFatal(err);
  else toast('Ocurrió un error inesperado. Intente nuevamente.', 'error');
}

window.addEventListener('unhandledrejection', (e) => handleError(e.reason));
window.addEventListener('error', (e) => { if (e.error) handleError(e.error); });

start();
