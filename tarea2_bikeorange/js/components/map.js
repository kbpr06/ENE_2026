// Envoltorio de Leaflet + OpenStreetMap. Si la librería o la cartografía no cargan,
// la vista conserva la alternativa textual (listado de puntos) y se informa la limitación.
import { esc } from '../core/dom.js';
import { t } from '../core/i18n.js';

export const mapAvailable = () => typeof globalThis.L !== 'undefined';

export function createMap(el, { center = [-33.4378, -70.6505], zoom = 14, interactive = true, onTilesFailed } = {}) {
  if (!mapAvailable() || !el) return null;
  const L = globalThis.L;
  const map = L.map(el, {
    center, zoom, zoomControl: interactive, scrollWheelZoom: interactive, dragging: interactive,
    keyboard: interactive, attributionControl: true
  });
  let failed = 0, loaded = 0, reported = false;
  const layer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  layer.on('tileerror', () => {
    failed++;
    if (!reported && failed >= 4 && loaded === 0) { reported = true; onTilesFailed?.(); }
  });
  layer.on('tileload', () => { loaded++; });
  layer.addTo(map);
  // Leaflet necesita recalcular su tamaño cuando el contenedor aparece tras el renderizado.
  setTimeout(() => map.invalidateSize(), 60);
  return map;
}

export function drawRoute(map, coords, color = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() || '#DE2E03') {
  const L = globalThis.L;
  if (!map || coords.length < 2) return null;
  L.polyline(coords, { color: '#fff', weight: 9, opacity: 0.9 }).addTo(map);
  const line = L.polyline(coords, { color, weight: 5, opacity: 1 }).addTo(map);
  return line;
}

/** Marcador numerado: pendiente, próximo destino o visitado (con indicador de confirmación). */
export function pointIcon(n, state) {
  const L = globalThis.L;
  const symbol = state === 'visited' ? '✓' : n;
  return L.divIcon({
    className: '', iconSize: [34, 34], iconAnchor: [17, 17],
    html: `<span class="map-pin map-pin--${state}" aria-hidden="true">${esc(symbol)}</span>`
  });
}

export function riderIcon() {
  const L = globalThis.L;
  return L.divIcon({ className: '', iconSize: [40, 40], iconAnchor: [20, 20], html: '<span class="map-rider" aria-hidden="true"><span></span></span>' });
}

export function addPointMarkers(map, points, stateOf = () => 'pending', onClick) {
  const L = globalThis.L;
  if (!map) return [];
  return points.map((p, i) => {
    const m = L.marker([p.lat, p.lng], { icon: pointIcon(i + 1, stateOf(p)), keyboard: true, title: p.title || '', alt: p.title || '' }).addTo(map);
    if (onClick) m.on('click', () => onClick(p));
    return m;
  });
}

export function fitTo(map, coords, padding = 30) {
  const L = globalThis.L;
  if (!map || !coords.length) return;
  map.fitBounds(L.latLngBounds(coords), { padding: [padding, padding] });
}

/** Zonas de activación (proximidad) alrededor de los puntos. */
export function addZones(map, points, radius) {
  const L = globalThis.L;
  if (!map) return [];
  return points.map((p) => L.circle([p.lat, p.lng], { radius, color: '#287354', weight: 1, opacity: 0.5, fillOpacity: 0.06, interactive: false }).addTo(map));
}

export function offlineNotice() {
  return `<div class="map-offline" role="note"><strong>${esc(t('map.offlineTitle'))}</strong><p>${esc(t('map.offlineText'))}</p></div>`;
}
