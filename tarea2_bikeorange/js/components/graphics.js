// Recursos vectoriales originales: logotipos, ilustraciones de experiencias y escena de portada.
import { esc } from '../core/dom.js';
import { mix, isHexColor } from '../core/validation.js';

/** Símbolos de logotipo disponibles para la identidad comercial (RF-08). */
const MARKS = {
  bike: `<circle cx="11" cy="21" r="8" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <circle cx="37" cy="21" r="8" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <path d="M11 21 L21 21 L17 9 M21 21 L32 10 L17 9 M32 10 L37 21 M28 5 h6 M14 7 h6" fill="none" stroke="var(--brand)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  wheel: `<circle cx="24" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <circle cx="24" cy="16" r="3.4" fill="var(--brand)"/>
      <path d="M24 3 V29 M11 16 H37 M14.8 6.8 L33.2 25.2 M33.2 6.8 L14.8 25.2" stroke="var(--brand)" stroke-width="2.2" stroke-linecap="round"/>`,
  compass: `<circle cx="24" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <path d="M24 5 L29 16 L24 27 L19 16Z" fill="var(--brand)"/>
      <path d="M24 16 L29 16 L24 27Z" fill="currentColor"/>`,
  mountain: `<path d="M4 28 L18 8 L26 18 L31 12 L44 28Z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M14 28 C20 22 28 26 36 20" fill="none" stroke="var(--brand)" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="37" cy="6" r="3" fill="var(--brand)"/>`
};

/** Logotipo: símbolo seleccionado + nombre comercial. El color sigue la identidad configurada. */
export function logo({ name = 'Bike Orange', mark = 'bike', size = 'md' } = {}) {
  const words = String(name).trim().split(/\s+/);
  const first = words.shift() || '';
  const rest = words.join(' ');
  return `<span class="logo logo--${size}">
    <svg class="logo-mark" viewBox="0 0 48 32" aria-hidden="true" focusable="false">${MARKS[mark] || MARKS.bike}</svg>
    ${first ? `<span class="logo-word"><span class="logo-a">${esc(first.toLowerCase())}</span>${rest ? `<span class="logo-b">${esc(rest.toLowerCase())}</span>` : ''}<span class="logo-dot" aria-hidden="true">.</span></span>` : ''}
  </span>`;
}

const SCENES = {
  historia: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <circle cx="250" cy="52" r="22" fill="${c.sun}"/>
    <rect y="150" width="320" height="50" fill="${c.ground}"/>
    <g fill="${c.mid}"><rect x="30" y="92" width="70" height="58"/><path d="M26 92 h78 l-39 -26Z"/><rect x="214" y="100" width="76" height="50"/></g>
    <g fill="${c.main}"><rect x="118" y="70" width="84" height="80"/><path d="M112 70 h96 l-48 -30Z"/><rect x="150" y="18" width="20" height="30"/><path d="M146 18 h28 l-14 -14Z"/></g>
    <g fill="${c.light}"><rect x="130" y="86" width="12" height="22" rx="6"/><rect x="154" y="86" width="12" height="22" rx="6"/><rect x="178" y="86" width="12" height="22" rx="6"/><rect x="150" y="120" width="20" height="30" rx="10"/>
    <rect x="42" y="104" width="10" height="16"/><rect x="60" y="104" width="10" height="16"/><rect x="78" y="104" width="10" height="16"/><rect x="226" y="112" width="10" height="14"/><rect x="246" y="112" width="10" height="14"/><rect x="266" y="112" width="10" height="14"/></g>`,
  cultura: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <rect y="156" width="320" height="44" fill="${c.ground}"/>
    ${[['20', c.main], ['78', c.mid], ['136', c.accent], ['194', c.main], ['252', c.mid]].map(([x, f], i) => `<rect x="${x}" y="${70 + (i % 2) * 12}" width="52" height="${86 - (i % 2) * 12}" fill="${f}"/><rect x="${+x + 8}" y="${86 + (i % 2) * 12}" width="14" height="22" fill="${c.light}"/><rect x="${+x + 30}" y="${86 + (i % 2) * 12}" width="14" height="22" fill="${c.light}"/><rect x="${+x + 18}" y="${124}" width="16" height="32" fill="${c.dark}"/>`).join('')}
    <path d="M0 70 h320" stroke="${c.dark}" stroke-width="2" stroke-dasharray="4 6"/>`,
  naturaleza: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <circle cx="70" cy="48" r="20" fill="${c.sun}"/>
    <path d="M0 130 L70 60 L120 100 L190 34 L260 96 L320 62 V200 H0Z" fill="${c.mid}"/>
    <path d="M190 34 L206 50 L196 52 L210 66 L184 56 L176 46Z" fill="${c.light}"/>
    <path d="M0 160 C80 120 160 170 320 130 V200 H0Z" fill="${c.main}"/>
    <g fill="${c.dark}">${[30, 60, 250, 286].map((x) => `<path d="M${x} 168 l12 -34 l12 34Z"/>`).join('')}</g>
    <path d="M40 200 C120 170 200 190 290 150" fill="none" stroke="${c.light}" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/>`,
  parques: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <rect y="140" width="320" height="60" fill="${c.main}"/>
    <path d="M0 176 C90 150 200 196 320 160 V200 H0Z" fill="${c.mid}"/>
    ${[40, 110, 200, 270].map((x, i) => `<rect x="${x - 3}" y="${104 - i % 2 * 10}" width="6" height="40" fill="${c.dark}"/><circle cx="${x}" cy="${94 - i % 2 * 10}" r="${26 - i % 2 * 4}" fill="${i % 2 ? c.accent : c.mid}"/>`).join('')}
    <circle cx="160" cy="44" r="18" fill="${c.sun}"/>`,
  city: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <path d="M0 110 L50 70 L90 96 L140 50 L190 90 L230 62 L280 96 L320 74 V200 H0Z" fill="${c.mid}"/>
    <path d="M140 50 L152 62 L144 63 L156 74 L136 66Z M230 62 L240 72 L232 72Z" fill="${c.light}"/>
    <g fill="${c.main}"><rect x="20" y="110" width="30" height="60"/><rect x="56" y="96" width="22" height="74"/><rect x="250" y="104" width="26" height="66"/><rect x="282" y="118" width="30" height="52"/><path d="M200 170 V96 l10 -22 l10 22 V170Z"/></g>
    <rect y="168" width="320" height="32" fill="${c.dark}"/>`
};

/** Paletas derivadas de la marca: se mantienen suaves para no competir con el contenido. */
function palette(brand, variant) {
  const sets = {
    // La escena cálida deriva sus tonos del color principal para acompañar la identidad comercial.
    warm: { sky: mix(brand, '#FFFFFF', 0.88), sun: mix(brand, '#FFFFFF', 0.62), ground: mix(brand, '#E9E4DC', 0.82), main: brand, mid: mix(brand, '#FFFFFF', 0.45), light: mix(brand, '#FFFFFF', 0.96), dark: '#191C1B', accent: '#287354' },
    green: { sky: '#E3F1E7', sun: '#F6D58A', ground: '#C9DFCF', main: '#287354', mid: '#7FB894', light: '#F6FBF7', dark: '#1D3B2B', accent: brand },
    stone: { sky: '#EEEAE2', sun: '#F3C9A8', ground: '#DCD5C8', main: '#5B4E43', mid: '#B9AC9A', light: '#FBF9F5', dark: '#262321', accent: brand }
  };
  return sets[variant] || sets.warm;
}
const VARIANT = { historia: 'stone', naturaleza: 'green', parques: 'green' };

export function illustration(cover, { brand = '#DE2E03', label = '' } = {}) {
  const scene = SCENES[cover] || SCENES.city;
  const c = palette(isHexColor(brand) ? brand : '#DE2E03', VARIANT[cover] || 'warm');
  return `<svg class="illus" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} focusable="false">${scene(c)}</svg>`;
}
