// Gamificación: registro de recompensas, niveles del avatar y logros (documento técnico, sección 6).
// Las recompensas de visita, descubrimiento, desafíos y primera finalización se otorgan una sola vez
// por usuario (clave única por propietario), evitando acumulación artificial al repetir rutas (RN-45).
import * as db from '../core/storage.js';
import { KEYS, REWARDS, LEVELS, ACHIEVEMENTS } from '../config.js';

export const rewardKey = {
  visit: (pointId) => `visit:${pointId}`,
  special: (pointId) => `special:${pointId}`,
  challenge: (challengeId) => `challenge:${challengeId}`,
  complete: (expId) => `complete:${expId}`,
  allChallenges: (expId) => `allChallenges:${expId}`
};

export function ledger(ownerId) { return db.list(KEYS.rewards, (r) => r.ownerId === ownerId); }
export function hasReward(ownerId, key) { return ledger(ownerId).some((r) => r.key === key); }

/** Registra una recompensa si no existe. Devuelve el registro creado o null si ya se había otorgado. */
export function award(ownerId, key, points, meta = {}) {
  try {
    return db.insert(KEYS.rewards, { ownerId, key, points, ...meta }, {
      prefix: 'rw', unique: (r) => r.ownerId === ownerId && r.key === key
    });
  } catch (err) {
    if (err.name === 'DuplicateError') return null;
    throw err;
  }
}

export function totalPoints(ownerId) { return ledger(ownerId).reduce((s, r) => s + r.points, 0); }
export function pointsForRun(ownerId, runId) { return ledger(ownerId).filter((r) => r.runId === runId).reduce((s, r) => s + r.points, 0); }

/** RN-46 / RN-47: el nivel depende del total acumulado; los puntos no se descuentan. */
export function levelFor(points) {
  let current = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) current = l;
  const next = LEVELS.find((l) => l.level === current.level + 1) || null;
  const progress = next ? (points - current.min) / (next.min - current.min) : 1;
  return { ...current, next, progress: Math.max(0, Math.min(1, progress)), missing: next ? next.min - points : 0 };
}

/** Recompensas aún disponibles en una experiencia para el usuario (para "hasta N puntos"). */
export function potentialPoints(ownerId, { points, challenges, experienceId }) {
  const have = new Set(ledger(ownerId).map((r) => r.key));
  let total = 0;
  points.forEach((p) => {
    if (!have.has(rewardKey.visit(p.id))) total += REWARDS.visit;
    if (p.special && !have.has(rewardKey.special(p.id))) total += REWARDS.special;
  });
  challenges.forEach((c) => { if (!have.has(rewardKey.challenge(c.id))) total += c.points || REWARDS.challenge; });
  if (!have.has(rewardKey.complete(experienceId))) total += REWARDS.complete;
  if (challenges.length && !have.has(rewardKey.allChallenges(experienceId))) total += REWARDS.allChallenges;
  return total;
}

/** Estadísticas agregadas desde el historial y el registro de recompensas. */
export function userStats(ownerId, historyRows) {
  const rows = ledger(ownerId);
  const completed = historyRows.filter((h) => h.status === 'completed');
  const byCat = (cat) => completed.filter((h) => h.snapshot?.categories?.[0] === cat).length;
  const points = rows.reduce((s, r) => s + r.points, 0);
  return {
    points,
    level: levelFor(points).level,
    completedRoutes: completed.length,
    totalRuns: historyRows.length,
    placesDiscovered: rows.filter((r) => r.key.startsWith('visit:')).length,
    challengesSolved: rows.filter((r) => r.key.startsWith('challenge:')).length,
    specialsFound: rows.filter((r) => r.key.startsWith('special:')).length,
    completedHistory: byCat('historia'),
    completedNature: byCat('naturaleza'),
    completedFood: byCat('gastronomia'),
    totalKm: Math.round(historyRows.reduce((s, h) => s + (h.distanceKm || 0), 0) * 100) / 100
  };
}

export function achievementProgress(stats) {
  return ACHIEVEMENTS.map((a) => ({ ...a, value: Math.min(stats[a.metric] ?? 0, a.target), done: (stats[a.metric] ?? 0) >= a.target }));
}

export function unlockedAchievements(ownerId) { return db.list(KEYS.achievements, (a) => a.ownerId === ownerId); }

/**
 * RN-49 / RN-50: desbloquea automáticamente los logros cumplidos.
 * Se guardan de forma permanente para cuentas registradas; los invitados los ven como progreso temporal.
 */
export function evaluateAchievements(ownerId, stats, { persist = true } = {}) {
  const already = new Set(unlockedAchievements(ownerId).map((a) => a.achievementId));
  const fresh = achievementProgress(stats).filter((a) => a.done && !already.has(a.id));
  if (persist) {
    fresh.forEach((a) => {
      try { db.insert(KEYS.achievements, { ownerId, achievementId: a.id, unlockedAt: new Date().toISOString() }, { prefix: 'ach', unique: (r) => r.ownerId === ownerId && r.achievementId === a.id }); } catch { /* duplicado */ }
    });
  }
  return fresh;
}

/** RN-53: incorpora las recompensas temporales de un invitado a una cuenta, sin duplicar claves. */
export function transferRewards(fromId, toId) {
  const target = new Set(ledger(toId).map((r) => r.key));
  ledger(fromId).forEach((r) => {
    if (target.has(r.key)) db.remove(KEYS.rewards, r.id);
    else db.update(KEYS.rewards, r.id, { ownerId: toId, expiresAt: null });
  });
}
