// Gestión administrativa de experiencias (RF-07, RN-11). Todas las operaciones exigen el perfil administrativo.
import * as db from '../core/storage.js';
import { KEYS, CATEGORIES, TYPES, SCHEMA_VERSION } from '../config.js';
import { publicationIssues } from './catalog.js';
import { currentAdmin } from './auth.js';
import { isLat, isLng } from '../core/validation.js';

export class AccessError extends Error {
  constructor() { super('Acceso restringido al perfil administrativo.'); this.name = 'AccessError'; }
}
function guard() { if (!currentAdmin()) throw new AccessError(); }

export function listExperiences() {
  guard();
  return db.list(KEYS.experiences).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}
export function experience(id) {
  guard();
  const exp = db.get(KEYS.experiences, id);
  if (!exp) throw new Error('La experiencia no existe.');
  return exp;
}
const sameName = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

export function createExperience({ name }) {
  guard();
  const clean = String(name || '').trim();
  if (clean.length < 3 || clean.length > 80) throw new Error('El nombre debe tener entre 3 y 80 caracteres.');
  if (db.list(KEYS.experiences).some((e) => sameName(e.name, clean))) throw new Error('Ya existe una experiencia con ese nombre.');
  return db.insert(KEYS.experiences, {
    name: clean, description: '', category: '', type: '', durationMin: 60, cover: 'historia',
    status: 'draft', schema: SCHEMA_VERSION, route: [], points: [], challenges: [], updatedAt: new Date().toISOString()
  }, { prefix: 'exp' });
}

function patch(id, fn) {
  const exp = experience(id);
  return db.update(KEYS.experiences, id, { ...fn(structuredClone(exp)), updatedAt: new Date().toISOString() });
}

/** Información general: nombre, descripción, categoría, tipo y duración. */
export function updateGeneral(id, data) {
  const errors = {};
  const name = String(data.name || '').trim();
  if (name.length < 3 || name.length > 80) errors.name = 'El nombre debe tener entre 3 y 80 caracteres.';
  else if (db.list(KEYS.experiences).some((e) => e.id !== id && sameName(e.name, name))) errors.name = 'Ya existe una experiencia con ese nombre.';
  const description = String(data.description || '').trim();
  if (description.length > 800) errors.description = 'La descripción admite hasta 800 caracteres.';
  if (!CATEGORIES[data.category]) errors.category = 'Selecciona una categoría.';
  if (!TYPES[data.type]) errors.type = 'Selecciona un tipo de experiencia.';
  const duration = Number(data.durationMin);
  if (!Number.isInteger(duration) || duration < 10 || duration > 300) errors.durationMin = 'Ingresa una duración entre 10 y 300 minutos.';
  if (Object.keys(errors).length) return { errors };
  return { exp: patch(id, () => ({ name, description, category: data.category, type: data.type, durationMin: duration, cover: data.category === 'naturaleza' ? 'parques' : data.category })) };
}

/** Publicar exige completar los requisitos; despublicar retira la experiencia del catálogo. */
export function setStatus(id, action) {
  const exp = experience(id);
  if (action === 'publish') {
    if (exp.status === 'published') throw new Error('La experiencia ya está publicada.');
    const issues = publicationIssues(exp);
    if (issues.length) { const e = new Error('Completa los requisitos antes de publicar.'); e.issues = issues; throw e; }
    return patch(id, () => ({ status: 'published' }));
  }
  if (action === 'unpublish') {
    if (exp.status !== 'published') throw new Error('Solo se pueden despublicar experiencias publicadas.');
    return patch(id, () => ({ status: 'unpublished' }));
  }
  throw new Error('Acción no válida.');
}

/* ---------- Puntos de interés ordenados ---------- */
export function pointErrors(data) {
  const errors = {};
  if (!String(data.name || '').trim()) errors.name = 'Ingresa el nombre del punto.';
  if (String(data.description || '').length > 500) errors.description = 'La descripción admite hasta 500 caracteres.';
  if (!isLat(data.lat) || String(data.lat).trim() === '') errors.lat = 'Ingresa una latitud entre -90 y 90.';
  if (!isLng(data.lng) || String(data.lng).trim() === '') errors.lng = 'Ingresa una longitud entre -180 y 180.';
  return errors;
}
const cleanPoint = (d) => ({ name: String(d.name).trim(), description: String(d.description || '').trim(), lat: Number(Number(d.lat).toFixed(6)), lng: Number(Number(d.lng).toFixed(6)) });

export function savePoint(expId, data) {
  const errors = pointErrors(data);
  if (Object.keys(errors).length) return { errors };
  return {
    exp: patch(expId, (e) => {
      if (data.id) e.points = e.points.map((p) => (p.id === data.id ? { ...p, ...cleanPoint(data) } : p));
      else e.points.push({ id: db.uid('pt'), ...cleanPoint(data) });
      return { points: e.points };
    })
  };
}
export function removePoint(expId, pointId) {
  return patch(expId, (e) => ({ points: e.points.filter((p) => p.id !== pointId), challenges: e.challenges.filter((c) => c.pointId !== pointId) }));
}
export function movePoint(expId, pointId, dir) {
  return patch(expId, (e) => {
    const i = e.points.findIndex((p) => p.id === pointId), j = i + dir;
    if (i >= 0 && j >= 0 && j < e.points.length) [e.points[i], e.points[j]] = [e.points[j], e.points[i]];
    return { points: e.points };
  });
}

/* ---------- Trazado ---------- */
export function setRoute(expId, coords) {
  const clean = coords.filter((c) => isLat(c[0]) && isLng(c[1])).map((c) => [Number(Number(c[0]).toFixed(6)), Number(Number(c[1]).toFixed(6))]);
  return patch(expId, () => ({ route: clean }));
}
/** Trazado referencial que une los puntos en el orden definido. */
export function routeFromPoints(expId) {
  const exp = experience(expId);
  return setRoute(expId, exp.points.map((p) => [p.lat, p.lng]));
}

/* ---------- Desafíos de selección simple ---------- */
export function challengeErrors(exp, data) {
  const errors = {};
  const options = [].concat(data.options || []).map((o) => String(o).trim()).filter(Boolean);
  if (!exp.points.some((p) => p.id === data.pointId)) errors.pointId = 'Selecciona el punto asociado.';
  else if (exp.challenges.some((c) => c.pointId === data.pointId && c.id !== data.id)) errors.pointId = 'Ese punto ya tiene un desafío.';
  if (String(data.question || '').trim().length < 5) errors.question = 'Escribe una pregunta de al menos 5 caracteres.';
  if (options.length < 2) errors.options = 'Ingresa al menos dos alternativas.';
  const answer = Number(data.answer);
  if (!errors.options && !(Number.isInteger(answer) && answer >= 0 && answer < options.length)) errors.options = 'Marca la alternativa correcta entre las completadas.';
  if (String(data.feedback || '').length > 300) errors.feedback = 'La retroalimentación admite hasta 300 caracteres.';
  return { errors, options, answer };
}
export function saveChallenge(expId, data) {
  const exp = experience(expId);
  const { errors, options, answer } = challengeErrors(exp, data);
  if (Object.keys(errors).length) return { errors };
  const record = { pointId: data.pointId, question: String(data.question).trim(), options, answer, feedback: String(data.feedback || '').trim() };
  return {
    exp: patch(expId, (e) => {
      if (data.id) e.challenges = e.challenges.map((c) => (c.id === data.id ? { ...c, ...record } : c));
      else e.challenges.push({ id: db.uid('ch'), ...record });
      return { challenges: e.challenges };
    })
  };
}
export function removeChallenge(expId, challengeId) {
  return patch(expId, (e) => ({ challenges: e.challenges.filter((c) => c.id !== challengeId) }));
}
