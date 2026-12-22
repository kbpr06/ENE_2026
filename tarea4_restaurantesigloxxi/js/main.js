// Punto de entrada: datos iniciales, rutas por perfil y actualización entre pestañas.
import { CLAVE, PORTAL_URL, REFRESCO_MS } from './config.js';
import { leer } from './core/almacen.js';
import { $, $$, notificar } from './core/dom.js';
import { escapar } from './core/formato.js';
import { ErrorDatos } from './core/errores.js';
import { inicializar } from './datos/iniciales.js';
import { actor, salir } from './servicios/acceso.js';
import { alternarMenu, estructura, mostrarAyuda } from './componentes/estructura.js';
import { INICIO, RUTAS, puedeVer } from './rutas.js';

const raiz = $('#raiz');
let estructuraDe = null;  // Perfil y nombre para los que se construyó la estructura.
let vista = null;         // { refrescar } de la pantalla actual.
let rutaActual = null;

const firma = (q) => (q ? `${q.id ?? q.mesaId}|${q.perfil}|${q.nombre}` : '');
const ir = (ruta) => { if (location.hash === `#/${ruta}`) mostrar(); else location.hash = `#/${ruta}`; };

function mostrar() {
  const quien = actor();
  let ruta = location.hash.replace(/^#\//, '').split('?')[0];
  if (!quien) {
    if (ruta !== 'acceso') { ir('acceso'); return; }
  } else if (!puedeVer(quien.perfil, ruta)) {
    if (RUTAS[ruta] && ruta !== 'acceso') notificar('Su perfil no tiene acceso a esa pantalla.', 'error');
    ir(INICIO[quien.perfil]);
    return;
  }
  const { titulo, vista: crear } = RUTAS[ruta];
  document.title = `${titulo} · Restaurante Siglo XXI`;
  rutaActual = ruta;
  if (!quien) { estructuraDe = null; raiz.innerHTML = '<main id="principal" class="acceso" tabindex="-1"></main>'; }
  else if (estructuraDe !== firma(quien)) { raiz.innerHTML = estructura(quien, titulo); estructuraDe = firma(quien); }
  $$('[data-ruta]').forEach((a) => (a.dataset.ruta === ruta ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const contenedor = document.createElement('div');
  contenedor.className = `vista vista--${ruta}`;
  const principal = $('#principal');
  principal.replaceChildren(contenedor);
  vista = crear(contenedor, { ir, quien }) ?? null;
  principal.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function refrescar() {
  if (firma(actor()) !== (estructuraDe ?? '')) {
    $$('dialog[open]').forEach((d) => d.close());
    if (estructuraDe && !actor()) notificar('La sesión finalizó porque el acceso fue modificado.', 'info');
    mostrar();
  } else vista?.refrescar?.();
}

function falla(err) {
  console.error(err);
  if (!(err instanceof ErrorDatos)) { notificar('Ocurrió un error inesperado. Intente nuevamente.', 'error'); return; }
  vista = null;
  raiz.innerHTML = `<main class="fatal"><h1>No fue posible cargar los datos</h1><p>${escapar(err.message)}</p>
    <p>La información no se reinició para evitar pérdidas. Para restablecer la demostración, elimine la clave <code>${CLAVE}</code> del almacenamiento de este navegador y vuelva a abrir el módulo.</p>
    <a class="btn btn--principal" href="${PORTAL_URL}">Volver al portal ENE</a></main>`;
}

const proteger = (fn) => (...a) => { try { return fn(...a); } catch (err) { return falla(err); } };

raiz.addEventListener('click', proteger((ev) => {
  const accion = ev.target.closest('[data-accion]')?.dataset.accion;
  if (accion === 'ayuda') mostrarAyuda(rutaActual);
  else if (accion === 'salir') { salir(); $('#notas').replaceChildren(); ir('acceso'); }
  else if (accion === 'menu') alternarMenu(!$('#lateral').classList.contains('abierto'));
  else if (accion === 'cerrar-menu' || ev.target.closest('.lateral a')) alternarMenu(false);
}));
raiz.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && $('#lateral')?.classList.contains('abierto')) { alternarMenu(false); $('.barra__menu').focus(); }
});
window.addEventListener('hashchange', proteger(mostrar));
window.addEventListener('storage', proteger((ev) => { if (ev.key === CLAVE || ev.key === null) refrescar(); }));
window.addEventListener('error', (ev) => { if (ev.error) falla(ev.error); });
window.addEventListener('unhandledrejection', (ev) => falla(ev.reason));

try {
  await inicializar();
  leer();
  mostrar();
  setInterval(proteger(refrescar), REFRESCO_MS); // Actualiza los tiempos estimados.
} catch (err) { falla(err); }
