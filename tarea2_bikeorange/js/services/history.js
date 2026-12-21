// Historial de recorridos completados de usuarios registrados (RF-06, RN-10).
// Cada registro guarda un resumen propio, independiente de las ediciones posteriores del catálogo.
import * as db from '../core/storage.js';
import { KEYS } from '../config.js';

export function historyFor(userId) {
  return db.list(KEYS.history, (h) => h.userId === userId).sort((a, b) => b.endedAt.localeCompare(a.endedAt));
}

export function recordCompleted(userId, result) {
  return db.insert(KEYS.history, {
    userId,
    experienceId: result.experienceId,
    experienceName: result.experienceName,
    category: result.category,
    startedAt: result.startedAt,
    endedAt: result.endedAt,
    activeMs: result.activeMs,
    distanceKm: result.distanceKm,
    visitedCount: result.visited.length,
    totalPoints: result.totalPoints,
    challengesCorrect: result.correct.length,
    pointsEarned: result.points
  }, { prefix: 'run' });
}
