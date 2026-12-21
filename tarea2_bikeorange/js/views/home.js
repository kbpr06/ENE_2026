// BO-01. Inicio: presentación, perfil opcional (turista o ciudadano), categorías, acceso al catálogo, acceso en modal, invitado y enlace administrativo.
import { app } from '../app.js';
import { esc, icon, on } from '../core/dom.js';
import { illustration } from '../components/graphics.js';
import { avatarSVG } from '../components/avatar.js';
import { CATEGORY_ICONS } from '../components/cards.js';
import { openAccess } from '../components/access.js';
import * as auth from '../services/auth.js';
import { publishedExperiences } from '../services/catalog.js';
import { CATEGORIES, LEVELS, REWARDS, SLOGAN } from '../config.js';

/** Accesos por perfil: cada uno abre el catálogo con un filtro inicial de tipo, que se puede cambiar. */
const PROFILES = [
  { type: 'tourist', filter: 'emblematicos', icon: 'map-pin', title: 'Soy turista', text: 'Conoce los lugares más emblemáticos de Santiago' },
  { type: 'local', filter: 'rincones', icon: 'compass', title: 'Soy ciudadano', text: 'Descubre nuevos rincones de tu ciudad' }
];

export default function home(root) {
  const brand = app.brand;
  const explorer = app.explorer;
  const currentType = explorer ? explorer.explorerType : auth.currentGuestType();
  const count = (c) => publishedExperiences().filter((e) => e.category === c).length;

  root.innerHTML = `
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <p class="eyebrow">${esc(SLOGAN)}</p>
        <h1 class="hero-title">Tu próxima aventura comienza sobre dos ruedas.</h1>
        <p class="hero-text">Recorridos autoguiados en bicicleta por Santiago, con mapas, información de cada lugar y recompensas que hacen evolucionar tu avatar.</p>
        <div class="start" role="group" aria-labelledby="start-title">
          <h2 id="start-title" class="start-title">¿Cómo quieres explorar Santiago?</h2>
          <div class="start-grid">
            ${PROFILES.map((p) => `<a class="start-card ${currentType === p.type ? 'is-selected' : ''}" href="#/explorar?tipo=${p.filter}" data-profile="${p.type}">
              <span class="start-icon">${icon(p.icon)}</span>
              <span class="start-copy"><strong>${p.title}${currentType === p.type ? '<span class="sr-only"> (perfil actual)</span>' : ''}</strong><span>${p.text}</span></span></a>`).join('')}
          </div>
          <a class="btn btn--ghost start-all" href="#/explorar?tipo=todos"><span>Explorar todas las experiencias</span>${icon('arrow-right')}</a>
        </div>
        <p class="hero-note">${icon('user-check')}<span>${explorer
          ? esc(explorer.isGuest ? 'Estás explorando como invitado.' : `Sesión iniciada como ${explorer.name}.`)
          : 'No necesitas una cuenta para explorar.'}</span>
          ${explorer ? '' : `<button type="button" class="btn btn--link btn--sm" data-access="login">Iniciar sesión</button><button type="button" class="btn btn--link btn--sm" data-access="register">Crear cuenta</button><button type="button" class="btn btn--link btn--sm" data-access="guest">Continuar como invitado</button>`}</p>
      </div>
      <div class="hero-art">${illustration('city', { brand: brand.color, label: 'Ilustración de Santiago con la cordillera de fondo' })}</div>
    </div>
  </section>

  <section class="section" aria-labelledby="cats-title">
    <div class="container">
      <h2 id="cats-title" class="section-title">Elige cómo descubrir la ciudad</h2>
      <ul class="cat-grid" role="list">
        ${Object.entries(CATEGORIES).map(([c, label]) => `<li><a class="cat-tile" href="#/explorar?categoria=${c}">${illustration(c === 'naturaleza' ? 'parques' : c, { brand: brand.color })}<span class="cat-tile-label">${icon(CATEGORY_ICONS[c])}${esc(label)} <small>(${count(c)})</small></span></a></li>`).join('')}
      </ul>
    </div>
  </section>

  <section class="section section--tint" aria-labelledby="how-title">
    <div class="container">
      <h2 id="how-title" class="section-title">Cómo funciona</h2>
      <ol class="steps">
        ${[['compass', 'Elige una experiencia', 'Busca y filtra por categoría, tipo o duración.'],
           ['map', 'Revisa el recorrido', 'Consulta el mapa, la distancia y los puntos en orden.'],
           ['bike', 'Pedalea (simulado)', 'Avanza con el marcador o los controles y visita cada punto.'],
           ['trophy', 'Suma recompensas', `Visitas +${REWARDS.visit}, desafíos +${REWARDS.challenge} y recorrido completado +${REWARDS.complete}.`]]
          .map(([ic, title, text], i) => `<li class="step"><span class="step-n" aria-hidden="true">${i + 1}</span>${icon(ic, 'step-ic')}<h3>${title}</h3><p>${esc(text)}</p></li>`).join('')}
      </ol>
    </div>
  </section>

  <section class="section section--dark" aria-labelledby="game-title">
    <div class="container game-teaser">
      <div>
        <p class="eyebrow eyebrow--light">Ocho niveles · cuatro logros</p>
        <h2 id="game-title" class="section-title">Tu avatar evoluciona contigo</h2>
        <p>Cada punto visitado y cada desafío resuelto te acercan al siguiente nivel, desde «${esc(LEVELS[0].name)}» hasta «${esc(LEVELS[7].name)}».</p>
        <a class="btn btn--primary" href="#/perfil">${icon('trophy')}<span>Ver mi perfil</span></a>
      </div>
      <ul class="avatar-strip" role="list" aria-label="Algunos niveles del avatar">
        ${[1, 3, 5, 8].map((l) => `<li>${avatarSVG(l, { title: LEVELS[l - 1].name })}<span>${esc(LEVELS[l - 1].name)}</span></li>`).join('')}
      </ul>
    </div>
  </section>

  <section class="section" aria-labelledby="ops-title">
    <div class="container admin-callout">
      <div><h2 id="ops-title" class="section-title">¿Administras la plataforma?</h2><p class="muted">Gestiona experiencias y la identidad comercial desde el acceso administrativo.</p></div>
      <a class="btn btn--outline" href="#/admin">${icon('briefcase')}<span>Acceso administrativo</span></a>
    </div>
  </section>`;

  const offs = [
    on(root, 'click', '[data-access]', (ev, b) => openAccess({ tab: b.dataset.access })),
    // El perfil temporal es solo del invitado: nunca modifica el de una cuenta registrada.
    on(root, 'click', '[data-profile]', (ev, a) => { if (!app.user) auth.setGuestType(a.dataset.profile); })
  ];
  return () => offs.forEach((f) => f());
}
