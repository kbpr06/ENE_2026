// Isotipo vectorial del holding: tres «A» superpuestas que representan a las tres empresas.
export function isotype(size = 36, { light = false } = {}) {
  const c = light ? ['#FFFFFF', '#C9D8E6', '#8FB0CC'] : ['#254C70', '#527C9E', '#20354D'];
  return `<svg class="isotype" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path d="M4 40 L14 14 L24 40 H19 L14 26 L9 40 Z" fill="${c[1]}"/>
    <path d="M24 40 L34 14 L44 40 H39 L34 26 L29 40 Z" fill="${c[2]}"/>
    <path d="M12 40 L24 8 L36 40 H30.5 L24 22 L17.5 40 Z" fill="${c[0]}"/>
  </svg>`;
}

/** Ilustración de la pantalla de acceso: tres edificios conectados a un panel central. */
export function loginIllustration() {
  return `<svg class="login-art__svg" viewBox="0 0 360 260" role="img" aria-labelledby="art-title">
    <title id="art-title">Tres edificios corporativos conectados a un panel de indicadores</title>
    <rect x="96" y="18" width="168" height="74" rx="10" fill="#FFFFFF" fill-opacity=".1" stroke="#FFFFFF" stroke-opacity=".35"/>
    <rect x="112" y="64" width="16" height="16" rx="2" fill="#8FB0CC"/>
    <rect x="136" y="50" width="16" height="30" rx="2" fill="#C9D8E6"/>
    <rect x="160" y="40" width="16" height="40" rx="2" fill="#FFFFFF"/>
    <circle cx="222" cy="55" r="22" fill="none" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="8"/>
    <circle cx="222" cy="55" r="22" fill="none" stroke="#7FC4A4" stroke-width="8" stroke-dasharray="116 139" transform="rotate(-90 222 55)"/>
    <path d="M60 150 V122 H180 V92 M180 122 H300 V150" fill="none" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 5"/>
    <g fill="#FFFFFF">
      <rect x="28" y="150" width="64" height="92" rx="4" fill-opacity=".92"/>
      <rect x="146" y="128" width="68" height="114" rx="4"/>
      <rect x="268" y="150" width="64" height="92" rx="4" fill-opacity=".92"/>
    </g>
    <g fill="#254C70" fill-opacity=".55">
      ${[0, 1, 2, 3].map((r) => [0, 1].map((col) => `<rect x="${40 + col * 24}" y="${164 + r * 18}" width="14" height="9" rx="1"/>`).join('')).join('')}
      ${[0, 1, 2, 3, 4].map((r) => [0, 1, 2].map((col) => `<rect x="${158 + col * 17}" y="${142 + r * 18}" width="11" height="9" rx="1"/>`).join('')).join('')}
      ${[0, 1, 2, 3].map((r) => [0, 1].map((col) => `<rect x="${280 + col * 24}" y="${164 + r * 18}" width="14" height="9" rx="1"/>`).join('')).join('')}
    </g>
    <rect x="0" y="242" width="360" height="3" rx="1.5" fill="#FFFFFF" fill-opacity=".4"/>
  </svg>`;
}
