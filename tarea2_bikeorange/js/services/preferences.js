// Preferencias de exploración (encuesta) por propietario: cuenta registrada o invitado.
import * as db from '../core/storage.js';
import { KEYS, CATEGORIES } from '../config.js';

export function getPreferences(ownerId) {
  return db.findOne(KEYS.preferences, (p) => p.ownerId === ownerId);
}

export function savePreferences(ownerId, data) {
  const clean = {
    profile: ['tourist', 'local'].includes(data.profile) ? data.profile : null,
    interests: (data.interests || []).filter((i) => CATEGORIES.includes(i)),
    time: ['60', '90', '120', '180', 'any'].includes(String(data.time)) ? String(data.time) : 'any',
    difficulty: ['easy', 'moderate', 'hard', 'any'].includes(data.difficulty) ? data.difficulty : 'any',
    discovery: ['iconic', 'hidden', 'mixed', 'any'].includes(data.discovery) ? data.discovery : 'any',
    completed: data.completed !== false
  };
  const existing = getPreferences(ownerId);
  return existing ? db.update(KEYS.preferences, existing.id, clean) : db.insert(KEYS.preferences, { ownerId, ...clean }, { prefix: 'pref' });
}

/** RN-02: clasificación turista / ciudadano modificable. */
export function setProfileType(ownerId, profile) {
  const p = getPreferences(ownerId);
  return savePreferences(ownerId, { ...(p || { completed: false }), profile });
}

export function transferPreferences(fromId, toId) {
  const from = getPreferences(fromId);
  if (!from) return;
  if (!getPreferences(toId)) db.update(KEYS.preferences, from.id, { ownerId: toId });
  else db.remove(KEYS.preferences, from.id);
}
