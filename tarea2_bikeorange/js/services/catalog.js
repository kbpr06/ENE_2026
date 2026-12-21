// Catálogo de experiencias: consultas, filtros combinables y reglas de publicación (RF-02, RN-03, RN-04).
import * as db from '../core/storage.js';
import { KEYS, CATEGORIES, TYPES, DURATION_LIMIT_MIN, ARRIVAL_RADIUS_M } from '../config.js';
import { buildRoute, locatePoints, project } from './geo.js';

export const experiences = () => db.list(KEYS.experiences);
export const getExperience = (id) => db.get(KEYS.experiences, id);

/** RN-03: el catálogo público solo muestra experiencias publicadas. */
export const publishedExperiences = () => experiences().filter((e) => e.status === 'published');
export function getPublished(id) {
  const exp = getExperience(id);
  return exp && exp.status === 'published' ? exp : null;
}

/** Trazado preparado y puntos ubicados sobre él, en el orden definido. */
export function routeModel(exp) {
  const route = buildRoute(exp.route || []);
  return { route, points: locatePoints(route, exp.points || []) };
}

export const distanceKm = (exp) => buildRoute(exp.route || []).total / 1000;
export const challengeFor = (exp, pointId) => (exp.challenges || []).find((c) => c.pointId === pointId) || null;

/* ---------- Búsqueda y filtros ---------- */
export const EMPTY_FILTERS = Object.freeze({ q: '', category: 'all', type: 'all', duration: 'all' });

const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Filtros combinables: nombre, categoría, tipo y duración (hasta 60 min o más de 60 min). */
export function filterExperiences(list, f = EMPTY_FILTERS) {
  const words = fold(f.q).split(/\s+/).filter(Boolean);
  return list.filter((e) => {
    if (words.length && !words.every((w) => fold(e.name).includes(w))) return false;
    if (f.category !== 'all' && e.category !== f.category) return false;
    if (f.type !== 'all' && e.type !== f.type) return false;
    if (f.duration === 'short' && !(e.durationMin <= DURATION_LIMIT_MIN)) return false;
    if (f.duration === 'long' && !(e.durationMin > DURATION_LIMIT_MIN)) return false;
    return true;
  });
}
export const isFiltering = (f) => !!f.q.trim() || f.category !== 'all' || f.type !== 'all' || f.duration !== 'all';

/* ---------- Publicación ---------- */
export const PUBLICATION_CHECKS = Object.freeze([
  ['name', 'Nombre de la experiencia'],
  ['description', 'Descripción'],
  ['category', 'Categoría'],
  ['type', 'Tipo de experiencia'],
  ['duration', 'Duración estimada'],
  ['distance', 'Distancia calculada desde el trazado'],
  ['route', 'Trazado con al menos dos vértices'],
  ['points', 'Al menos un punto de interés'],
  ['pointData', 'Puntos con nombre, coordenadas y descripción'],
  ['pointsOnRoute', `Puntos ubicados a menos de ${ARRIVAL_RADIUS_M} m del trazado`]
]);

/** Devuelve los requisitos pendientes para publicar (claves de PUBLICATION_CHECKS). */
export function publicationIssues(exp) {
  const issues = [];
  const pts = exp.points || [];
  const route = buildRoute(exp.route || []);
  if (!String(exp.name || '').trim()) issues.push('name');
  if (!String(exp.description || '').trim()) issues.push('description');
  if (!CATEGORIES[exp.category]) issues.push('category');
  if (!TYPES[exp.type]) issues.push('type');
  if (!(Number(exp.durationMin) > 0)) issues.push('duration');
  if (!(route.total > 0)) issues.push('distance');
  if (route.coords.length < 2) issues.push('route');
  if (!pts.length) issues.push('points');
  if (pts.some((p) => !String(p.name || '').trim() || !String(p.description || '').trim() || !Number.isFinite(p.lat) || !Number.isFinite(p.lng))) issues.push('pointData');
  if (route.coords.length >= 2 && pts.some((p) => project(route, [p.lat, p.lng]).dist > ARRIVAL_RADIUS_M)) issues.push('pointsOnRoute');
  return issues;
}
