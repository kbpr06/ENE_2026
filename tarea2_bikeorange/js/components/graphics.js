// Recursos vectoriales originales: logotipo, ilustraciones de experiencias y escenas de portada.
import { esc } from '../core/dom.js';

/** Logotipo: bicicleta estilizada + nombre del operador. El color sigue la identidad comercial. */
export function logo({ name = 'Bike Orange', size = 'md' } = {}) {
  const words = String(name).trim().split(/\s+/);
  const first = words.shift() || '';
  const rest = words.join(' ');
  return `<span class="logo logo--${size}">
    <svg class="logo-mark" viewBox="0 0 48 32" aria-hidden="true" focusable="false">
      <circle cx="11" cy="21" r="8" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <circle cx="37" cy="21" r="8" fill="none" stroke="currentColor" stroke-width="3.2"/>
      <path d="M11 21 L21 21 L17 9 M21 21 L32 10 L17 9 M32 10 L37 21 M28 5 h6 M14 7 h6" fill="none" stroke="var(--brand)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <span class="logo-word"><span class="logo-a">${esc(first.toLowerCase())}</span><span class="logo-b">${esc(rest.toLowerCase())}</span><span class="logo-dot" aria-hidden="true">.</span></span>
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
  gastronomia: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <rect y="150" width="320" height="50" fill="${c.ground}"/>
    <ellipse cx="160" cy="140" rx="92" ry="16" fill="${c.light}"/>
    <path d="M86 136 a74 60 0 0 1 148 0Z" fill="${c.main}"/>
    <circle cx="160" cy="70" r="7" fill="${c.dark}"/>
    <path d="M244 60 v80 M238 60 v20 a6 6 0 0 0 12 0 v-20" stroke="${c.dark}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M70 60 c12 6 12 40 0 44 v36" stroke="${c.dark}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g stroke="${c.mid}" stroke-width="4" fill="none" stroke-linecap="round"><path d="M140 52 c-8 -10 8 -16 0 -26"/><path d="M180 52 c-8 -10 8 -16 0 -26"/></g>`,
  arte: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <rect x="20" y="40" width="280" height="130" fill="${c.light}"/>
    <circle cx="90" cy="100" r="38" fill="${c.main}"/>
    <rect x="140" y="60" width="60" height="90" fill="${c.mid}" transform="rotate(8 170 105)"/>
    <path d="M210 150 L250 70 L290 150Z" fill="${c.accent}"/>
    <path d="M30 150 C80 120 120 170 170 130" stroke="${c.dark}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <rect y="170" width="320" height="30" fill="${c.ground}"/>`,
  arquitectura: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <rect y="160" width="320" height="40" fill="${c.ground}"/>
    <path d="M60 60 L160 20 L260 60Z" fill="${c.main}"/>
    <rect x="70" y="60" width="180" height="12" fill="${c.dark}"/>
    <g fill="${c.light}">${[84, 118, 152, 186, 220].map((x) => `<rect x="${x}" y="72" width="14" height="80"/>`).join('')}</g>
    <rect x="62" y="150" width="196" height="12" fill="${c.dark}"/>
    <rect x="10" y="100" width="40" height="60" fill="${c.mid}"/><rect x="270" y="90" width="40" height="70" fill="${c.mid}"/>`,
  descubrimiento: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <rect y="150" width="320" height="50" fill="${c.ground}"/>
    <circle cx="160" cy="94" r="58" fill="${c.light}" stroke="${c.main}" stroke-width="8"/>
    <path d="M160 52 L174 94 L160 136 L146 94Z" fill="${c.main}"/>
    <path d="M160 94 L174 94 L160 136Z" fill="${c.dark}"/>
    <circle cx="160" cy="94" r="6" fill="${c.light}"/>
    <g fill="${c.mid}"><circle cx="50" cy="60" r="5"/><circle cx="270" cy="50" r="4"/><circle cx="280" cy="130" r="6"/><circle cx="40" cy="130" r="4"/></g>`,
  city: (c) => `
    <rect width="320" height="200" fill="${c.sky}"/>
    <path d="M0 110 L50 70 L90 96 L140 50 L190 90 L230 62 L280 96 L320 74 V200 H0Z" fill="${c.mid}"/>
    <path d="M140 50 L152 62 L144 63 L156 74 L136 66Z M230 62 L240 72 L232 72Z" fill="${c.light}"/>
    <g fill="${c.main}"><rect x="20" y="110" width="30" height="60"/><rect x="56" y="96" width="22" height="74"/><rect x="250" y="104" width="26" height="66"/><rect x="282" y="118" width="30" height="52"/><path d="M200 170 V96 l10 -22 l10 22 V170Z"/></g>
    <rect y="168" width="320" height="32" fill="${c.dark}"/>`,
  park: (c) => SCENES.parques(c)
};

/** Paletas derivadas de la marca: se mantienen suaves para no competir con el contenido. */
function palette(brand, variant) {
  const sets = {
    warm: { sky: '#FBE7DE', sun: '#F6B9A3', ground: '#E9D3C6', main: brand, mid: '#F0A88C', light: '#FFF8F4', dark: '#191C1B', accent: '#287354' },
    green: { sky: '#E3F1E7', sun: '#F6D58A', ground: '#C9DFCF', main: '#287354', mid: '#7FB894', light: '#F6FBF7', dark: '#1D3B2B', accent: brand },
    stone: { sky: '#EEEAE2', sun: '#F3C9A8', ground: '#DCD5C8', main: '#5B4E43', mid: '#B9AC9A', light: '#FBF9F5', dark: '#262321', accent: brand }
  };
  return sets[variant] || sets.warm;
}
const VARIANT = { historia: 'stone', arquitectura: 'stone', naturaleza: 'green', parques: 'green', park: 'green' };

export function illustration(cover, { brand = '#DE2E03', label = '' } = {}) {
  const scene = SCENES[cover] || SCENES.descubrimiento;
  const c = palette(brand, VARIANT[cover] || 'warm');
  return `<svg class="illus" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} focusable="false">${scene(c)}</svg>`;
}
