// BO-01. Inicio: presentación comercial del operador seleccionado (sin formulario de acceso inicial).
import { app } from '../app.js';
import { t, loc } from '../core/i18n.js';
import { esc, icon } from '../core/dom.js';
import { illustration } from '../components/graphics.js';
import { avatarSVG } from '../components/avatar.js';
import { expCard } from '../components/cards.js';
import { publicExperiences } from '../services/catalog.js';
import { popularity } from '../services/stats.js';
import { isFavorite } from '../services/library.js';
import { getPreferences } from '../services/preferences.js';
import { bindFavorites } from './common.js';
import { LEVELS } from '../config.js';

const CATS = [['historia', 'landmark'], ['naturaleza', 'trees'], ['gastronomia', 'utensils'], ['cultura', 'palette']];

export default function home(root) {
  const op = app.operator;
  const exps = publicExperiences(op.id);
  const featured = [...exps].sort((a, b) => popularity(b) - popularity(a)).slice(0, 3);
  const pref = getPreferences(app.owner);

  root.innerHTML = `
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <p class="eyebrow">${esc(t('home.eyebrow'))}</p>
        <h1 class="hero-title">${esc(t('home.title'))}</h1>
        <p class="hero-text">${esc(t('home.text'))}</p>
        <div class="hero-actions">
          <a class="btn btn--primary btn--lg" href="#/explorar">${icon('compass')}<span>${esc(t('home.ctaExplore'))}</span></a>
          <a class="btn btn--outline btn--lg" href="#/encuesta">${icon('sliders-horizontal')}<span>${esc(t(pref?.completed ? 'home.ctaUpdate' : 'home.ctaPersonalize'))}</span></a>
        </div>
        <p class="hero-note">${icon('user-check')}<span>${esc(t('home.noAccount'))}</span></p>
      </div>
      <div class="hero-art">${illustration(op.hero || 'city', { brand: op.primaryColor, label: t('home.heroAlt') })}</div>
    </div>
  </section>

  <section class="section" aria-labelledby="cats-title">
    <div class="container">
      <h2 id="cats-title" class="section-title">${esc(t('home.catsTitle'))}</h2>
      <ul class="cat-grid" role="list">
        ${CATS.map(([c, ic]) => `<li><a class="cat-tile" href="#/explorar?cat=${c}">${illustration(c === 'cultura' ? 'arte' : c, { brand: op.primaryColor })}<span class="cat-tile-label">${icon(ic)}${esc(t(`cat.${c}`))}</span></a></li>`).join('')}
      </ul>
    </div>
  </section>

  <section class="section section--tint" aria-labelledby="feat-title">
    <div class="container">
      <div class="section-head">
        <h2 id="feat-title" class="section-title">${esc(t('home.featured'))}</h2>
        <a class="link-more" href="#/explorar">${esc(t('home.seeAll'))}${icon('arrow-right')}</a>
      </div>
      <div class="card-grid">${featured.map((e) => expCard(e, { favorite: isFavorite(app.owner, e.id), brand: op.primaryColor })).join('')}</div>
    </div>
  </section>

  <section class="section" aria-labelledby="how-title">
    <div class="container">
      <h2 id="how-title" class="section-title">${esc(t('home.howTitle'))}</h2>
      <ol class="steps">
        ${[['sliders-horizontal', 'home.how1'], ['map', 'home.how2'], ['headphones', 'home.how3'], ['trophy', 'home.how4']].map(([ic, k], i) => `
          <li class="step"><span class="step-n" aria-hidden="true">${i + 1}</span>${icon(ic, 'step-ic')}<h3>${esc(t(`${k}.title`))}</h3><p>${esc(t(`${k}.text`))}</p></li>`).join('')}
      </ol>
    </div>
  </section>

  <section class="section section--dark" aria-labelledby="game-title">
    <div class="container game-teaser">
      <div>
        <p class="eyebrow eyebrow--light">${esc(t('home.gameEyebrow'))}</p>
        <h2 id="game-title" class="section-title">${esc(t('home.gameTitle'))}</h2>
        <p>${esc(t('home.gameText'))}</p>
        <a class="btn btn--primary" href="#/evolucion">${icon('trophy')}<span>${esc(t('home.gameCta'))}</span></a>
      </div>
      <ul class="avatar-strip" role="list" aria-label="${esc(t('evo.path'))}">
        ${[1, 3, 5, 8].map((l) => `<li>${avatarSVG(l, { title: t(LEVELS[l - 1].key) })}<span>${esc(t(LEVELS[l - 1].key))}</span></li>`).join('')}
      </ul>
    </div>
  </section>`;

  const off = bindFavorites(root);
  return () => off();
}
