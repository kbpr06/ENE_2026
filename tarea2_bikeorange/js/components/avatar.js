// Ocho etapas del mismo avatar (mismos rasgos: rostro, cabello y postura), con equipamiento,
// vestimenta y bicicleta que evolucionan progresivamente (documento técnico, sección "Diseño de los avatares").
import { esc } from '../core/dom.js';

const SKIN = '#C98B65', HAIR = '#2B1D16', INK = '#191C1B', ORANGE = '#DE2E03', GOLD = '#D9A21B';

const STAGES = {
  1: { bg: '#EFEDE6', shirt: '#8E9A95', pants: '#3E5A7A', frame: '#6B6F6D', wheel: INK, shoes: '#F4F1EA' },
  2: { bg: '#F6E2D8', shirt: '#8E9A95', pants: '#3E5A7A', frame: '#6B6F6D', wheel: INK, shoes: '#F4F1EA', helmet: ORANGE, bottle: true },
  3: { bg: '#E0EEE8', shirt: '#287354', pants: '#2F3A36', frame: '#4D5A55', wheel: INK, shoes: '#F4F1EA', helmet: ORANGE, bottle: true, backpack: '#B8572F', light: true },
  4: { bg: '#FBE3D9', shirt: '#287354', pants: '#2F3A36', frame: ORANGE, wheel: INK, shoes: '#F4F1EA', helmet: ORANGE, bottle: true, backpack: '#B8572F', light: true, thick: true, binoculars: true },
  5: { bg: '#FFE6CC', shirt: ORANGE, stripes: '#FFFFFF', pants: INK, frame: ORANGE, wheel: INK, shoes: INK, helmet: INK, bottle: true, light: true, thick: true, gloves: true, glasses: true },
  6: { bg: '#E4E2F0', shirt: INK, stripes: ORANGE, pants: INK, frame: INK, frameAccent: ORANGE, wheel: INK, shoes: ORANGE, helmet: ORANGE, aero: true, gloves: true, glasses: true, drop: true, bottle: true },
  7: { bg: '#FFF1C9', shirt: INK, stripes: GOLD, pants: INK, frame: INK, frameAccent: GOLD, wheel: INK, rim: GOLD, shoes: GOLD, helmet: GOLD, aero: true, gloves: true, glasses: true, drop: true, bottle: true, glow: true },
  8: { bg: '#FFE9B0', shirt: ORANGE, stripes: GOLD, pants: INK, frame: GOLD, frameAccent: ORANGE, wheel: INK, rim: GOLD, shoes: GOLD, helmet: GOLD, aero: true, gloves: true, glasses: true, drop: true, bottle: true, glow: true, medals: true, cape: true, laurel: true }
};

export function avatarSVG(level = 1, { title = '', className = '' } = {}) {
  const s = STAGES[Math.max(1, Math.min(8, level))];
  const sw = s.thick || s.drop ? 6 : 4.5;
  const accent = s.frameAccent || s.frame;
  return `<svg class="avatar ${className}" viewBox="0 0 200 200" ${title ? `role="img" aria-label="${esc(title)}"` : 'aria-hidden="true"'} focusable="false">
  <circle cx="100" cy="100" r="96" fill="${s.bg}"/>
  ${s.laurel ? `<g fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${22 + i * 4} ${130 - i * 16} q-10 -4 -8 -14"/><path d="M${178 - i * 4} ${130 - i * 16} q10 -4 8 -14"/>`).join('')}</g>` : ''}
  ${s.glow ? `<circle cx="100" cy="100" r="88" fill="none" stroke="${GOLD}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>` : ''}
  <ellipse cx="102" cy="183" rx="70" ry="6" fill="${INK}" opacity=".12"/>
  ${s.cape ? `<path d="M110 68 C80 70 66 96 58 118 C78 108 92 100 104 92Z" fill="${ORANGE}" opacity=".85"/>` : ''}
  <!-- Ruedas -->
  <g fill="none" stroke="${s.wheel}" stroke-width="${s.drop ? 5 : 4}">
    <circle cx="55" cy="150" r="29"/><circle cx="150" cy="150" r="29"/>
  </g>
  ${s.rim ? `<g fill="none" stroke="${s.rim}" stroke-width="2"><circle cx="55" cy="150" r="22"/><circle cx="150" cy="150" r="22"/></g>` : `<g stroke="${s.wheel}" stroke-width="1" opacity=".35"><path d="M55 121 V179 M26 150 H84 M150 121 V179 M121 150 H179"/></g>`}
  <!-- Cuadro -->
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M55 150 L98 152 L86 110 Z" stroke="${s.frame}" stroke-width="${sw}"/>
    <path d="M98 152 L138 114 L86 110" stroke="${accent}" stroke-width="${sw}"/>
    <path d="M138 114 L150 150" stroke="${s.frame}" stroke-width="${sw}"/>
    ${s.drop ? `<path d="M136 104 L146 102 q8 0 6 9 q-2 6 -8 4" stroke="${INK}" stroke-width="4"/>` : `<path d="M132 100 L146 100 M138 114 L136 100" stroke="${INK}" stroke-width="4"/>`}
    <path d="M78 104 H96" stroke="${INK}" stroke-width="5"/>
  </g>
  ${s.bottle ? `<rect x="104" y="124" width="7" height="16" rx="3" fill="${s.drop ? ORANGE : '#4E9FD1'}" transform="rotate(-42 107 132)"/>` : ''}
  ${s.light ? `<path d="M147 98 l8 -3 v8 Z" fill="${GOLD}"/>` : ''}
  <circle cx="98" cy="152" r="5" fill="${INK}"/>
  <!-- Piernas -->
  <path d="M88 104 L114 122 L104 150" fill="none" stroke="${s.pants}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M100 152 h12" stroke="${s.shoes}" stroke-width="6" stroke-linecap="round"/>
  <path d="M100 152 h12" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
  ${s.backpack ? `<rect x="78" y="66" width="20" height="30" rx="7" fill="${s.backpack}" transform="rotate(-28 88 81)"/>` : ''}
  <!-- Torso -->
  <path d="M86 106 L112 70" stroke="${s.shirt}" stroke-width="20" stroke-linecap="round"/>
  ${s.stripes ? `<path d="M92 96 L114 66" stroke="${s.stripes}" stroke-width="3" stroke-linecap="round"/>` : ''}
  ${s.binoculars ? `<g fill="${INK}"><rect x="104" y="84" width="7" height="10" rx="2"/><rect x="112" y="84" width="7" height="10" rx="2"/></g>` : ''}
  ${s.medals ? `<g><circle cx="104" cy="90" r="5" fill="${GOLD}" stroke="${INK}" stroke-width="1"/><circle cx="114" cy="84" r="5" fill="#C0C6C9" stroke="${INK}" stroke-width="1"/><path d="M104 90 l-3 -8 M114 84 l3 -8" stroke="${ORANGE}" stroke-width="2"/></g>` : ''}
  <!-- Brazo -->
  <path d="M112 72 L138 100" stroke="${s.shirt}" stroke-width="9" stroke-linecap="round"/>
  <circle cx="139" cy="101" r="5" fill="${s.gloves ? INK : SKIN}"/>
  <!-- Cabeza (rasgos constantes) -->
  <circle cx="122" cy="50" r="15" fill="${SKIN}"/>
  <path d="M108 46 q2 -16 18 -15 q10 1 12 10 q-8 -3 -14 1 q-8 4 -16 4Z" fill="${HAIR}"/>
  <path d="M108 46 q-4 8 0 14 q3 -6 2 -12Z" fill="${HAIR}"/>
  <circle cx="130" cy="50" r="1.8" fill="${INK}"/>
  <path d="M128 57 q3 2 6 0" stroke="${INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  ${s.glasses ? `<path d="M125 48 h11 v4 q-5 3 -11 0Z" fill="${INK}"/>` : ''}
  ${s.helmet ? (s.aero
    ? `<path d="M104 44 q6 -20 26 -16 q12 3 12 14 L104 46Z" fill="${s.helmet}"/><path d="M104 44 l-10 4 l10 0" fill="${s.helmet}"/><path d="M112 34 l14 -2" stroke="${INK}" stroke-width="2" opacity=".5"/>`
    : `<path d="M106 45 q2 -18 20 -17 q14 1 15 15 Z" fill="${s.helmet}"/><path d="M112 34 h18" stroke="#fff" stroke-width="2" opacity=".6"/>`) : ''}
  ${level >= 8 ? `<path d="M120 30 l2.6 5.3 l5.8 .8 l-4.2 4.1 l1 5.8 l-5.2 -2.7 l-5.2 2.7 l1 -5.8 l-4.2 -4.1 l5.8 -.8Z" fill="#FFF6D6" stroke="${INK}" stroke-width="1"/>` : ''}
</svg>`;
}
