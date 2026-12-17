// Punto de entrada de Bike Orange: datos iniciales, enrutador por hash y estructuras de navegación.
import { app } from './app.js';
import { t, loc } from './core/i18n.js';
import { refreshIcons, openModal, toast, esc } from './core/dom.js';
import { isPersistent } from './core/storage.js';
import { ensureSeed } from './services/seeder.js';
import { purgeExpiredGuestData } from './services/history.js';
import * as auth from './services/auth.js';
import * as rideSvc from './services/ride.js';
import * as catalog from './services/catalog.js';
import { explorerShell, bindExplorerShell, adminShell, bindAdminShell, immersiveShell } from './components/layout.js';

import home from './views/home.js';
import access from './views/access.js';
import survey from './views/survey.js';
import explore from './views/explore.js';
import detail from './views/detail.js';
import ride from './views/ride.js';
import summary from './views/summary.js';
import profile from './views/profile.js';
import mine from './views/mine.js';
import evolution from './views/evolution.js';
import adminLogin from './views/admin/login.js';
import adminDashboard from './views/admin/dashboard.js';
import adminExperiences from './views/admin/experiences.js';
import adminEditor from './views/admin/editor.js';
import adminBrand from './views/admin/brand.js';
import adminStats from './views/admin/stats.js';
import adminSettings from './views/admin/settings.js';

const ROUTES = [
  { path: '/', view: home },
  { path: '/acceso', view: access },
  { path: '/encuesta', view: survey },
  { path: '/explorar', view: explore },
  { path: '/experiencia/:id', view: detail },
  { path: '/recorrido', view: ride, shell: 'immersive' },
  { path: '/resumen/:id', view: summary },
  { path: '/perfil', view: profile, requires: 'explorer' },
  { path: '/mis-experiencias', view: mine },
  { path: '/evolucion', view: evolution },
  { path: '/admin', view: adminLogin, shell: 'plain' },
  { path: '/admin/panel', view: adminDashboard, shell: 'admin' },
  { path: '/admin/experiencias', view: adminExperiences, shell: 'admin' },
  { path: '/admin/editor/:id', view: adminEditor, shell: 'admin' },
  { path: '/admin/identidad', view: adminBrand, shell: 'admin' },
  { path: '/admin/estadisticas', view: adminStats, shell: 'admin' },
  { path: '/admin/configuracion', view: adminSettings, shell: 'admin' }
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

  const adminCtx = auth.adminSession();
  if (route.shell === 'admin' && !adminCtx) { app.navigate('/admin'); return; }
  if (route.path === '/admin' && adminCtx) { app.navigate('/admin/panel'); return; }
  if (route.requires === 'explorer' && !app.user) { app.navigate('/acceso'); return; }

  try { cleanup?.(); } catch { /* vista anterior */ }
  cleanup = null;
  app.applyEnvironment(route.shell === 'admin' ? adminCtx.operatorId : undefined);

  shell.innerHTML = route.shell === 'admin' ? adminShell(path, adminCtx)
    : route.shell === 'immersive' || route.shell === 'plain' ? immersiveShell()
    : explorerShell(path);
  const viewEl = document.getElementById('view');
  try {
    cleanup = (await route.view(viewEl, { params, path, admin: adminCtx })) || null;
  } catch (err) {
    console.error(err);
    viewEl.innerHTML = `<section class="page"><div class="empty"><h1>${esc(t('error.title'))}</h1><p>${esc(t('error.text'))}</p><a class="btn btn--primary" href="#/">${esc(t('nav.home'))}</a></div></section>`;
  }
  refreshIcons(shell);
  const h1 = shell.querySelector('h1, .survey-q');
  const opName = route.shell === 'admin' ? (catalog.getOperator(adminCtx.operatorId)?.name || app.operator.name) : app.operator.name;
  document.title = `${h1 ? h1.textContent.trim() + ' · ' : ''}${route.shell === 'admin' ? t('admin.tag') + ' · ' : ''}${opName}`;
  if (path !== lastPath) {
    window.scrollTo(0, 0);
    if (lastPath !== null) document.getElementById('main')?.focus({ preventScroll: true });
  }
  lastPath = path;
}

app.rerender = () => render();

async function boot() {
  try {
    await ensureSeed();
  } catch (err) {
    console.error(err);
  }
  const purge = purgeExpiredGuestData();
  app.applyEnvironment();
  bindExplorerShell(shell);
  bindAdminShell(shell);
  // RN-33: tras recargar o reabrir, el recorrido guardado queda pausado (no se cuenta el tiempo con la aplicación cerrada).
  const saved = rideSvc.getActive(app.owner);
  if (saved) rideSvc.recover(saved);
  window.addEventListener('hashchange', render);
  await render();
  if (!isPersistent()) toast(t('storage.unavailable'), { type: 'warning', timeout: 8000 });
  if (purge.removedRuns) toast(t('guest.expired', { n: purge.removedRuns }), { type: 'info', timeout: 7000 });
  offerRecovery();
}

/** Al regresar se ofrece recuperar el recorrido guardado; cerrar el navegador no lo finaliza. */
function offerRecovery() {
  const run = rideSvc.getActive(app.owner);
  if (!run || location.hash.startsWith('#/recorrido')) return;
  rideSvc.recover(run);
  const exp = catalog.getExperience(run.experienceId);
  if (!exp) { rideSvc.discard(run); return; }
  openModal({
    title: t('ride.savedTitle'), labelledIcon: 'history', size: 'sm',
    body: `<p>${esc(t('ride.savedText', { name: loc(exp.name), n: run.visited.length }))}</p>`,
    actions: [
      { label: t('ride.later'), variant: 'ghost', value: 'later' },
      { label: t('ride.recover'), variant: 'primary', value: 'go', icon: 'play' }
    ]
  }).then((r) => { if (r === 'go') app.navigate('/recorrido'); else app.rerender(); });
}

boot();
