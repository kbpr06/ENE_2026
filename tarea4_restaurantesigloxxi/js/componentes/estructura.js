// Estructura de cada perfil: el administrador usa menú lateral; los demás, una barra superior sin menús duplicados.
import { PERFILES, PORTAL_URL } from '../config.js';
import { escapar } from '../core/formato.js';
import { AYUDA, PREGUNTAS, SOPORTE } from '../datos/ayuda.js';
import { $ } from '../core/dom.js';
import { icono, isotipo } from './iconos.js';
import { modal } from './ui.js';

export const MODULOS = [
  ['panel', 'Panel'], ['recursos', 'Recursos'], ['compras', 'Compras'], ['garzon', 'Salón'],
  ['cocina', 'Cocina'], ['bodega', 'Bodega'], ['finanzas', 'Finanzas'], ['usuarios', 'Usuarios']
];

const marca = (texto) => `<span class="marca">${isotipo(42)}<span><strong>Siglo XXI</strong><small>${escapar(texto)}</small></span></span>`;
const botonAyuda = `<button type="button" class="btn btn--barra" data-accion="ayuda">${icono('ayuda')}Ayuda</button>`;
const portal = (clase) => `<a class="${clase}" href="${PORTAL_URL}">${icono('volver')}Portal ENE</a>`;
const salir = (clase, texto) => `<button type="button" class="${clase}" data-accion="salir">${icono('salir')}${texto}</button>`;

export function estructura(quien, titulo) {
  const persona = `<span class="persona"><strong>${escapar(quien.nombre)}</strong><small>${PERFILES[quien.perfil] ?? ''}</small></span>`;
  if (quien.perfil !== 'administrador') {
    const cliente = quien.perfil === 'cliente';
    return `<header class="barra barra--marca">${marca(cliente ? 'Cocina casera desde siempre' : titulo)}
      ${cliente ? `<p class="barra__mesa">${escapar(quien.nombre)}</p>` : persona}
      <div class="barra__acciones">${botonAyuda}${cliente ? '' : portal('btn btn--barra')}${salir('btn btn--barra', cliente ? 'Salir de la mesa' : 'Cerrar sesión')}</div></header>
      <main id="principal" class="contenido" tabindex="-1"></main>`;
  }
  return `<div class="app"><aside class="lateral" id="lateral">${marca('Administración')}
      <nav aria-label="Módulos"><ul>${MODULOS.map(([r, t]) => `<li><a href="#/${r}" data-ruta="${r}">${icono(r === 'garzon' ? 'salon' : r)}${t}</a></li>`).join('')}</ul></nav>
      <div class="lateral__pie">${portal('enlace-lateral')}${salir('enlace-lateral', 'Cerrar sesión')}</div></aside>
    <div class="velo" data-accion="cerrar-menu" hidden></div>
    <div class="area"><header class="barra"><button type="button" class="btn-icono barra__menu" data-accion="menu" aria-expanded="false" aria-controls="lateral" aria-label="Abrir menú">${icono('menu')}</button>
      <p class="barra__titulo">Restaurante Siglo XXI</p>${persona}<div class="barra__acciones">${botonAyuda}</div></header>
      <main id="principal" class="contenido" tabindex="-1"></main></div></div>`;
}

export function alternarMenu(abrir) {
  const lateral = $('#lateral');
  if (!lateral) return;
  lateral.classList.toggle('abierto', abrir);
  $('.velo').hidden = !abrir;
  $('.barra__menu').setAttribute('aria-expanded', String(abrir));
  if (abrir) $('nav a', lateral).focus();
}

export function mostrarAyuda(vista) {
  const [titulo, pasos] = AYUDA[vista];
  modal({
    titulo: `Ayuda · ${titulo}`,
    contenido: `<ol class="pasos">${pasos.map((p) => `<li>${p}</li>`).join('')}</ol>
      <h3>Preguntas frecuentes</h3>${PREGUNTAS.map(([p, r]) => `<details class="pregunta"><summary>${p}</summary><p>${r}</p></details>`).join('')}
      <h3>Soporte</h3><p>${SOPORTE.correo}</p><p class="tenue">${SOPORTE.horario}</p>`
  });
}
