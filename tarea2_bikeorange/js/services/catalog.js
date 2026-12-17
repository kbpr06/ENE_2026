// Consultas y reglas de las experiencias turísticas.
import * as db from '../core/storage.js';
import { KEYS } from '../config.js';
import { buildRoute, locatePoints } from './geo.js';

export const experiences = () => db.list(KEYS.experiences);
export const getExperience = (id) => db.get(KEYS.experiences, id);
export const pointsOf = (expId) => db.list(KEYS.points, (p) => p.experienceId === expId).sort((a, b) => a.order - b.order);
export const narrationsOf = (expId) => db.list(KEYS.narrations, (n) => n.experienceId === expId);
export const challengesOf = (expId) => db.list(KEYS.challenges, (c) => c.experienceId === expId);
export const operators = () => db.list(KEYS.operators);
export const getOperator = (id) => db.get(KEYS.operators, id);

/** RN-15 / RN-66: solo experiencias publicadas del operador seleccionado. */
export function publicExperiences(operatorId) {
  return experiences().filter((e) => e.status === 'published' && e.operatorId === operatorId);
}

export function isPlayable(exp) {
  return exp.mode === 'full' && exp.status === 'published' && (exp.route?.length ?? 0) >= 2 && pointsOf(exp.id).length >= 2;
}

/** Distancia mostrada: calculada desde el trazado en experiencias completas; referencial en vistas previas. */
export function distanceKm(exp) {
  if (exp.mode === 'full' && exp.route?.length >= 2) return buildRoute(exp.route).total / 1000;
  return Number(exp.referenceDistanceKm) || 0;
}

export function routeModel(exp) {
  const route = buildRoute(exp.route || []);
  const points = locatePoints(route, pointsOf(exp.id));
  return { route, points };
}

/** RN-18, RN-19, RN-20: validaciones previas a la publicación. Devuelve claves de mensajes. */
export function publicationIssues(exp) {
  const issues = [];
  const pts = pointsOf(exp.id);
  if (!exp.name?.es?.trim()) issues.push('admin.issue.name');
  if (!exp.description?.es?.trim()) issues.push('admin.issue.description');
  if (!exp.categories?.length) issues.push('admin.issue.category');
  if (!exp.difficulty) issues.push('admin.issue.difficulty');
  if (!(Number(exp.durationMin) > 0)) issues.push('admin.issue.duration');
  if (!(distanceKm(exp) > 0)) issues.push('admin.issue.distance');
  if ((exp.route?.length ?? 0) < 2) issues.push('admin.issue.route');
  if (pts.length < 2) issues.push('admin.issue.points');
  if (pts.some((p) => !p.description?.es?.trim() || !Number.isFinite(p.lat) || !Number.isFinite(p.lng))) issues.push('admin.issue.pointData');
  return issues;
}

/** Puntos máximos disponibles en una experiencia (para mostrar "hasta N puntos"). */
export function rewardCatalog(expId) {
  return { points: pointsOf(expId), challenges: challengesOf(expId) };
}

export function languagesOf(exp) {
  const nars = narrationsOf(exp.id);
  const langs = ['es'];
  ['en', 'pt'].forEach((l) => { if (exp.name?.[l] && nars.length && nars.every((n) => n.text?.[l])) langs.push(l); });
  return langs;
}
