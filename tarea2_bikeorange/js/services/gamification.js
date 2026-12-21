// Recompensas, niveles del avatar y logros (RF-05, RN-08, RN-09, RN-10).
// bo_rewards guarda, por usuario registrado: puntos acumulados, logros e identificadores de lugares
// y desafíos distintos. Los invitados conservan sus resultados solo en memoria durante la sesión.
import * as db from '../core/storage.js';
import { KEYS, LEVELS, ACHIEVEMENTS } from '../config.js';

export const GUEST_ID = 'guest';
let guestRewards = null;

const blank = (userId) => ({ userId, points: 0, completed: 0, places: [], challenges: [], achievements: [] });

/** Recompensas acumuladas del propietario (usuario registrado o invitado en memoria). */
export function rewardsOf(ownerId) {
  if (!ownerId) return blank(null);
  if (ownerId === GUEST_ID) return structuredClone(guestRewards || blank(GUEST_ID));
  const row = db.findOne(KEYS.rewards, (r) => r.userId === ownerId);
  return row ? { ...blank(ownerId), ...row } : blank(ownerId);
}

function save(ownerId, rewards) {
  if (ownerId === GUEST_ID) { guestRewards = rewards; return rewards; }
  const row = db.findOne(KEYS.rewards, (r) => r.userId === ownerId);
  return row ? db.update(KEYS.rewards, row.id, rewards) : db.insert(KEYS.rewards, rewards, { prefix: 'rw' });
}

export function resetGuestRewards() { guestRewards = null; }

/** RN-09: el nivel depende de los puntos acumulados; se informa el avance hacia el siguiente umbral. */
export function levelFor(points) {
  let current = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) current = l;
  const next = LEVELS.find((l) => l.level === current.level + 1) || null;
  const progress = next ? (points - current.min) / (next.min - current.min) : 1;
  return { ...current, next, progress: Math.max(0, Math.min(1, progress)), missing: next ? next.min - points : 0 };
}

function metrics(r) {
  return { completed: r.completed, places: r.places.length, challenges: r.challenges.length, level: levelFor(r.points).level };
}

/** Estado de los cuatro logros: avance, cumplimiento y fecha de desbloqueo. */
export function achievementProgress(rewards) {
  const m = metrics(rewards);
  return ACHIEVEMENTS.map((a) => {
    const rec = rewards.achievements.find((x) => x.id === a.id) || null;
    return { ...a, value: Math.min(m[a.metric], a.target), unlocked: !!rec, unlockedAt: rec?.unlockedAt || null };
  });
}

/**
 * Incorpora el resultado de un recorrido finalizado (completado o anticipado) a las recompensas del propietario.
 * Los puntos se suman siempre: las visitas y desafíos ya se deduplicaron dentro de la ejecución.
 * Los logros se desbloquean una sola vez y no entregan puntos adicionales.
 */
export function applyRun(ownerId, { points, visited = [], correct = [], completed = false }, now = Date.now()) {
  const before = rewardsOf(ownerId);
  const after = structuredClone(before);
  after.points += Math.max(0, points);
  after.places = [...new Set([...after.places, ...visited])];
  after.challenges = [...new Set([...after.challenges, ...correct])];
  if (completed) after.completed += 1;
  const fresh = achievementProgress(after).filter((a) => !a.unlocked && a.value >= a.target);
  fresh.forEach((a) => after.achievements.push({ id: a.id, unlockedAt: new Date(now).toISOString() }));
  save(ownerId, after);
  return { before, after, levelBefore: levelFor(before.points), levelAfter: levelFor(after.points), newAchievements: fresh };
}
