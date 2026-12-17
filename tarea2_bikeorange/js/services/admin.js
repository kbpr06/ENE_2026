// Gestión administrativa del operador turístico (RN-61 a RN-68).
// Todas las operaciones verifican que la experiencia pertenezca al operador de la sesión (RN-62).
import * as db from '../core/storage.js';
import { KEYS, CATEGORIES, DIFFICULTIES, AUDIENCES, DISCOVERY, NARRATION_TYPES } from '../config.js';
import { publicationIssues, pointsOf } from './catalog.js';
import { isLat, isLng, isHexColor } from '../core/validation.js';
import { brandPalette } from './settings.js';

export class AccessError extends Error { constructor() { super('admin.denied'); this.name = 'AccessError'; } }

export function ownExperience(id, operatorId) {
  const exp = db.get(KEYS.experiences, id);
  if (!exp || exp.operatorId !== operatorId) throw new AccessError();
  return exp;
}
export function experiencesOf(operatorId) {
  return db.list(KEYS.experiences, (e) => e.operatorId === operatorId).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

const blankL = () => ({ es: '', en: '', pt: '' });

export function createExperience(operatorId, { name }) {
  const clean = String(name || '').trim();
  if (clean.length < 3) throw new Error('admin.err.name');
  if (experiencesOf(operatorId).some((e) => e.name.es.trim().toLowerCase() === clean.toLowerCase())) throw new Error('admin.err.duplicateName');
  return db.insert(KEYS.experiences, {
    operatorId, status: 'draft', mode: 'full', cover: 'descubrimiento',
    name: { es: clean, en: '', pt: '' }, summary: blankL(), description: blankL(),
    categories: [], difficulty: 'easy', durationMin: 60, audience: 'both', discovery: 'mixed', referenceDistanceKm: 0,
    route: [], accessibility: { terrain: blankL(), slope: 'unknown', surface: blankL(), obstacles: blankL(), services: blankL(), verified: false },
    safety: blankL(), updatedAt: new Date().toISOString()
  }, { prefix: 'exp' });
}

/** Valida y guarda la información general. Las archivadas solo se editan tras restaurarlas. */
export function updateGeneral(id, operatorId, data) {
  const exp = ownExperience(id, operatorId);
  if (exp.status === 'archived') throw new Error('admin.err.archived');
  const errors = {};
  const name = String(data.name || '').trim();
  if (name.length < 3) errors.name = 'admin.err.name';
  else if (experiencesOf(operatorId).some((e) => e.id !== id && e.name.es.trim().toLowerCase() === name.toLowerCase())) errors.name = 'admin.err.duplicateName';
  const duration = Number(data.durationMin);
  if (!Number.isInteger(duration) || duration < 10 || duration > 600) errors.durationMin = 'admin.err.duration';
  const cats = [].concat(data.categories || []).filter((c) => CATEGORIES.includes(c));
  if (!cats.length) errors.categories = 'admin.err.categories';
  if (!DIFFICULTIES.includes(data.difficulty)) errors.difficulty = 'form.required';
  if (Object.keys(errors).length) return { errors };
  const patch = {
    name: { ...exp.name, es: name }, summary: { ...exp.summary, es: String(data.summary || '').trim().slice(0, 160) },
    description: { ...exp.description, es: String(data.description || '').trim().slice(0, 1200) },
    categories: cats, difficulty: data.difficulty, durationMin: duration,
    audience: AUDIENCES.includes(data.audience) ? data.audience : 'both',
    discovery: DISCOVERY.includes(data.discovery) ? data.discovery : 'mixed',
    cover: data.cover || exp.cover, mode: data.mode === 'preview' ? 'preview' : 'full',
    referenceDistanceKm: Math.max(0, Number(data.referenceDistanceKm) || 0),
    safety: { ...exp.safety, es: String(data.safety || '').trim().slice(0, 300) }
  };
  return { exp: db.update(KEYS.experiences, id, patch) };
}

export function updateFields(id, operatorId, patch) {
  const exp = ownExperience(id, operatorId);
  if (exp.status === 'archived') throw new Error('admin.err.archived');
  return db.update(KEYS.experiences, id, typeof patch === 'function' ? patch(exp) : patch);
}

/* ---------- Estados de publicación (sección 7) ---------- */
export function changeStatus(id, operatorId, action) {
  const exp = ownExperience(id, operatorId);
  const transitions = {
    publish: { from: ['draft', 'unpublished'], to: 'published' },
    unpublish: { from: ['published'], to: 'unpublished' },
    archive: { from: ['draft', 'published', 'unpublished'], to: 'archived' },
    restore: { from: ['archived'], to: null }
  };
  const tr = transitions[action];
  if (!tr || !tr.from.includes(exp.status)) throw new Error('admin.err.transition');
  if (action === 'publish') {
    const issues = publicationIssues(exp);
    if (issues.length) { const e = new Error('admin.err.incomplete'); e.issues = issues; throw e; }
  }
  const to = action === 'restore' ? (publicationIssues(exp).length ? 'draft' : 'unpublished') : tr.to;
  return db.update(KEYS.experiences, id, { status: to, previousStatus: exp.status, statusChangedAt: new Date().toISOString() });
}

/* ---------- Puntos turísticos y trazado ---------- */
export function addPoint(expId, operatorId, { lat, lng, name }) {
  ownExperience(expId, operatorId);
  if (!isLat(lat) || !isLng(lng)) throw new Error('admin.err.coords');
  const order = pointsOf(expId).length + 1;
  return db.insert(KEYS.points, {
    experienceId: expId, order, name: { es: String(name || '').trim() || `Punto ${order}`, en: '', pt: '' },
    description: blankL(), lat: Number(lat), lng: Number(lng), special: false, tags: []
  }, { prefix: 'pt' });
}

export function updatePoint(pointId, operatorId, data) {
  const pt = db.get(KEYS.points, pointId);
  if (!pt) throw new Error('admin.err.notFound');
  ownExperience(pt.experienceId, operatorId);
  const errors = {};
  if (!String(data.name || '').trim()) errors.name = 'form.required';
  if (!isLat(data.lat)) errors.lat = 'admin.err.lat';
  if (!isLng(data.lng)) errors.lng = 'admin.err.lng';
  if (Object.keys(errors).length) return { errors };
  return {
    point: db.update(KEYS.points, pointId, {
      name: { ...pt.name, es: String(data.name).trim() }, description: { ...pt.description, es: String(data.description || '').trim() },
      lat: Number(data.lat), lng: Number(data.lng), special: !!data.special,
      tags: [].concat(data.tags || []).filter((c) => CATEGORIES.includes(c))
    })
  };
}

export function removePoint(pointId, operatorId) {
  const pt = db.get(KEYS.points, pointId);
  if (!pt) return;
  ownExperience(pt.experienceId, operatorId);
  db.remove(KEYS.points, pointId);
  db.remove(KEYS.challenges, (c) => c.pointId === pointId);
  db.remove(KEYS.narrations, (n) => n.pointId === pointId);
  reorder(pt.experienceId);
}

export function movePoint(pointId, operatorId, dir) {
  const pt = db.get(KEYS.points, pointId);
  ownExperience(pt.experienceId, operatorId);
  const list = pointsOf(pt.experienceId);
  const i = list.findIndex((p) => p.id === pointId);
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((p, k) => db.update(KEYS.points, p.id, { order: k + 1 }));
}
function reorder(expId) { pointsOf(expId).forEach((p, k) => db.update(KEYS.points, p.id, { order: k + 1 })); }

export function setRoute(expId, operatorId, coords) {
  const clean = coords.filter((c) => isLat(c[0]) && isLng(c[1])).map((c) => [Number(c[0].toFixed(6)), Number(c[1].toFixed(6))]);
  return updateFields(expId, operatorId, { route: clean });
}

/* ---------- Narraciones ---------- */
export function saveNarration(expId, operatorId, data) {
  ownExperience(expId, operatorId);
  if (!NARRATION_TYPES.includes(data.type)) throw new Error('admin.err.type');
  const text = String(data.text || '').trim();
  if (text.length < 5) throw new Error('admin.err.text');
  const needsPoint = ['approach', 'arrival'].includes(data.type);
  if (needsPoint && !data.pointId) throw new Error('admin.err.point');
  const trigger = data.type === 'welcome' ? { kind: 'start' } : data.type === 'final' ? { kind: 'end' }
    : data.type === 'segment' ? { kind: 'zone', lat: Number(data.lat), lng: Number(data.lng), radius: Math.max(20, Math.min(500, Number(data.radius) || 80)) }
    : { kind: data.type };
  if (data.type === 'segment' && (!isLat(data.lat) || !isLng(data.lng))) throw new Error('admin.err.coords');
  const record = { experienceId: expId, type: data.type, pointId: needsPoint ? data.pointId : null, trigger };
  if (data.id) {
    const cur = db.get(KEYS.narrations, data.id);
    return db.update(KEYS.narrations, data.id, { ...record, text: { ...cur.text, es: text } });
  }
  if (needsPoint && db.findOne(KEYS.narrations, (n) => n.experienceId === expId && n.type === data.type && n.pointId === data.pointId)) throw new Error('admin.err.duplicateNarration');
  return db.insert(KEYS.narrations, { ...record, text: { es: text, en: '', pt: '' } }, { prefix: 'nar' });
}
export function removeNarration(id, operatorId) {
  const n = db.get(KEYS.narrations, id);
  if (!n) return;
  ownExperience(n.experienceId, operatorId);
  db.remove(KEYS.narrations, id);
}

/* ---------- Desafíos ---------- */
export function saveChallenge(expId, operatorId, data) {
  ownExperience(expId, operatorId);
  const q = String(data.question || '').trim();
  const opts = [].concat(data.options || []).map((o) => String(o).trim()).filter(Boolean);
  if (q.length < 5) throw new Error('admin.err.question');
  if (opts.length < 2) throw new Error('admin.err.options');
  const correct = Number(data.correctIndex);
  if (!Number.isInteger(correct) || correct < 0 || correct >= opts.length) throw new Error('admin.err.correct');
  if (!data.pointId) throw new Error('admin.err.point');
  const pts = Math.max(5, Math.min(50, Number(data.points) || 20));
  if (data.id) {
    const cur = db.get(KEYS.challenges, data.id);
    return db.update(KEYS.challenges, data.id, {
      pointId: data.pointId, question: { ...cur.question, es: q },
      options: opts.map((o, i) => ({ ...(cur.options[i] || {}), es: o })), correctIndex: correct, points: pts
    });
  }
  if (db.findOne(KEYS.challenges, (c) => c.experienceId === expId && c.pointId === data.pointId)) throw new Error('admin.err.duplicateChallenge');
  return db.insert(KEYS.challenges, {
    experienceId: expId, pointId: data.pointId, question: { es: q, en: '', pt: '' },
    options: opts.map((o) => ({ es: o, en: '', pt: '' })), correctIndex: correct, points: pts
  }, { prefix: 'ch' });
}
export function removeChallenge(id, operatorId) {
  const c = db.get(KEYS.challenges, id);
  if (!c) return;
  ownExperience(c.experienceId, operatorId);
  db.remove(KEYS.challenges, id);
}

/* ---------- Traducciones ---------- */
export function saveTranslation(operatorId, { kind, id, field, lang, value, index }) {
  if (!['en', 'pt'].includes(lang)) throw new Error('admin.err.lang');
  const key = { experience: KEYS.experiences, point: KEYS.points, narration: KEYS.narrations, challenge: KEYS.challenges }[kind];
  const rec = db.get(key, id);
  if (!rec) throw new Error('admin.err.notFound');
  ownExperience(kind === 'experience' ? id : rec.experienceId, operatorId);
  const text = String(value || '').trim();
  if (kind === 'challenge' && field === 'options') {
    const options = rec.options.map((o, i) => (i === Number(index) ? { ...o, [lang]: text } : o));
    return db.update(key, id, { options });
  }
  return db.update(key, id, { [field]: { ...(rec[field] || {}), [lang]: text } });
}

/* ---------- Identidad comercial y configuración del operador ---------- */
export function updateBrand(operatorId, data) {
  const op = db.get(KEYS.operators, operatorId);
  if (!op) throw new AccessError();
  const errors = {};
  const name = String(data.name || '').trim();
  if (name.length < 2 || name.length > 30) errors.name = 'admin.err.brandName';
  if (!isHexColor(data.primaryColor)) errors.primaryColor = 'admin.err.color';
  else if (!brandPalette(data.primaryColor).legible) errors.primaryColor = 'admin.err.contrast';
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = 'form.email';
  if (Object.keys(errors).length) return { errors };
  return {
    operator: db.update(KEYS.operators, operatorId, {
      name, slogan: { ...op.slogan, es: String(data.slogan || '').trim().slice(0, 60) },
      description: { ...op.description, es: String(data.description || '').trim().slice(0, 200) },
      primaryColor: data.primaryColor.toUpperCase(), hero: data.hero || op.hero,
      contact: { email: String(data.email || '').trim(), phone: String(data.phone || '').trim().slice(0, 30), web: String(data.web || '').trim().slice(0, 60) }
    })
  };
}
export function resetBrand(operatorId) {
  const op = db.get(KEYS.operators, operatorId);
  return db.update(KEYS.operators, operatorId, { ...op.defaults });
}
export function updateOperatorSettings(operatorId, data) {
  const approach = Number(data.approachRadius), arrival = Number(data.arrivalRadius), speed = Number(data.simSpeedKmh);
  const errors = {};
  if (!(arrival >= 10 && arrival <= 100)) errors.arrivalRadius = 'admin.err.arrival';
  if (!(approach >= 50 && approach <= 500) || approach <= arrival) errors.approachRadius = 'admin.err.approach';
  if (!(speed >= 5 && speed <= 25)) errors.simSpeedKmh = 'admin.err.speed';
  if (Object.keys(errors).length) return { errors };
  return { operator: db.update(KEYS.operators, operatorId, { settings: { approachRadius: approach, arrivalRadius: arrival, simSpeedKmh: speed } }) };
}
