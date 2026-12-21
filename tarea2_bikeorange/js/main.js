// Punto de entrada de Bike Orange: datos iniciales, enrutador por hash y siete pantallas (BO-01 a BO-07).
import { app } from './app.js';
import { refreshIcons, toast } from './core/dom.js';
import { isPersistent } from './core/storage.js';
import { ensureSeed } from './services/seeder.js';
import * as rideSvc from './services/ride.js';
import { publicShell, bindPublicShell, adminShell, bindAdminShell, immersiveShell } from './components/layout.js';

import home from './views/home.js';
import explore from './views/explore.js';
import detail from './views/detail.js';
import ride from './views/ride.js';
import summary from './views/summary.js';
import profile from './views/profile.js';
import adminLogin from './views/admin/login.js';
import adminExperiences from './views/admin/experiences.js';
import adminEditor from './views/admin/editor.js';
import adminBrand from './views/admin/brand.js';

const ROUTES = [
  { path: '/', view: home },                                   // BO-01 Inicio
  { path: '/explorar', view: explore },                        // BO-02 Explorar
  { path: '/experiencia/:id', view: detail },                  // BO-03 Detalle
  { path: '/recorrido', view: ride, shell: 'immersive' },      // BO-04 Recorrido
  { path: '/resumen', view: summary },                         // BO-05 Resumen
  { path: '/perfil', view: profile },                          // BO-06 Mi perfil
  { path: '/admin', view: adminLogin, shell: 'plain' },        // BO-07 Administración
  { path: '/admin/experiencias', view: adminExperiences, shell: 'admin' },
  { path: '/admin/editor/:id', view: adminEditor, shell: 'admin' },
  { path: '/admin/marca', view: adminBrand, shell: 'admin' }
];

function match(path) {
  for (const r of ROUTES) {
    const keys = [];
    const re = new RegExp(`^${r.path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}$`);
    const m = path.match(re);
    if (m) return { route: r, params: Object.fromEntries(keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

const shell = document.getElementById('shell');
let cleanup = null;
let lastPath = null;

async function render() {
  const path = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  const found = match(path);
  if (!found) { app.navigate('/'); return; }
  const { route, params } = found;

  // RN-11: la gestión de experiencias y de la marca exige el perfil administrativo.
  const admin = app.admin;
  if (route.shell === 'admin' && !admin) { app.navigate('/admin'); return; }
  if (route.path === '/admin' && admin) { app.navigate('/admin/experiencias'); return; }

  try { cleanup?.(); } catch { /* vista anterior */ }
  cleanup = null;
  app.applyEnvironment();

  shell.innerHTML = route.shell === 'admin' ? adminShell(path, admin)
    : route.shell === 'immersive' || route.shell === 'plain' ? immersiveShell()
    : publicShell(path);
  const viewEl = document.getElementById('view');
  try {
    cleanup = (await route.view(viewEl, { params, path })) || null;
  } catch (err) {
    console.error(err);
    viewEl.innerHTML = `<section class="page"><div class="container"><div class="empty"><h1>Algo no salió como esperábamos</h1><p>Vuelve a intentarlo desde el inicio.</p><a class="btn btn--primary" href="#/">Ir al inicio</a></div></div></section>`;
  }
  refreshIcons(shell);
  const h1 = shell.querySelector('h1');
  document.title = `${h1 ? `${h1.textContent.trim()} · ` : ''}${route.shell === 'admin' ? 'Administración · ' : ''}${app.brand.name}`;
  if (path !== lastPath) {
    window.scrollTo(0, 0);
    if (lastPath !== null) document.getElementById('main')?.focus({ preventScroll: true });
  }
  lastPath = path;
}

app.rerender = () => render();

async function boot() {
  try { await ensureSeed(); } catch (err) { console.error(err); }
  app.applyEnvironment();
  bindPublicShell(shell);
  bindAdminShell(shell);
  // El recorrido activo vive en memoria: se advierte antes de recargar o cerrar la página.
  window.addEventListener('beforeunload', (ev) => {
    if (rideSvc.getActive()) { ev.preventDefault(); ev.returnValue = ''; }
  });
  window.addEventListener('hashchange', render);
  await render();
  if (!isPersistent()) toast('El almacenamiento del navegador no está disponible: los cambios no se conservarán al cerrar.', { type: 'warning', timeout: 8000 });
}

boot();
