// Cálculos geográficos del trazado referencial (sin dependencias, probados con node:test).

const R = 6371008.8; // Radio medio terrestre en metros.
const rad = (d) => (d * Math.PI) / 180;

/** Distancia Haversine en metros entre [lat, lng]. */
export function haversine(a, b) {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Prepara un trazado: coordenadas, distancias acumuladas y longitud total (m). */
export function buildRoute(coords) {
  const pts = (coords || []).filter((c) => Array.isArray(c) && c.length === 2);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + haversine(pts[i - 1], pts[i]));
  return { coords: pts, cum, total: cum[cum.length - 1] || 0 };
}

export function routeLengthKm(coords) { return buildRoute(coords).total / 1000; }

/** Posición sobre el trazado a `s` metros desde el inicio (interpolación lineal por segmento). */
export function pointAt(route, s) {
  const { coords, cum, total } = route;
  if (!coords.length) return null;
  if (s <= 0) return coords[0];
  if (s >= total) return coords[coords.length - 1];
  let i = 1;
  while (i < cum.length && cum[i] < s) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const f = (s - cum[i - 1]) / seg;
  const a = coords[i - 1], b = coords[i];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/**
 * Proyecta una posición libre sobre el trazado y devuelve la distancia `s` del punto más cercano.
 * Se usa una aproximación equirectangular local, suficiente para tramos urbanos cortos.
 */
export function project(route, p) {
  const { coords, cum } = route;
  if (coords.length < 2) return { s: 0, dist: coords.length ? haversine(coords[0], p) : Infinity };
  const k = Math.cos(rad(p[0]));
  let best = { s: 0, dist: Infinity };
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1], b = coords[i];
    const ax = a[1] * k, ay = a[0], bx = b[1] * k, by = b[0], px = p[1] * k, py = p[0];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy || 1e-12;
    const f = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const d = haversine(q, p);
    if (d < best.dist) best = { s: cum[i - 1] + (cum[i] - cum[i - 1]) * f, dist: d };
  }
  return best;
}

/** Ubica cada punto turístico sobre el trazado (distancia `s` desde el inicio). */
export function locatePoints(route, points) {
  return points.map((pt) => ({ ...pt, s: project(route, [pt.lat, pt.lng]).s }));
}
