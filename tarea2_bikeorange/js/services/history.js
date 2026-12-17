// Historial de recorridos, conservación temporal de invitados y transferencia a cuentas (RN-06 a RN-09, RN-67).
import * as db from '../core/storage.js';
import { KEYS, GUEST_RETENTION_MS } from '../config.js';
import { isGuestOwner } from './auth.js';
import { transferRewards, evaluateAchievements, userStats } from './gamification.js';
import { transferPreferences } from './preferences.js';

export function historyFor(ownerId, now = Date.now()) {
  if (isGuestOwner(ownerId)) {
    return db.list(KEYS.guestHistory, (h) => h.ownerId === ownerId && Date.parse(h.expiresAt) > now)
      .sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  }
  return db.list(KEYS.history, (h) => h.ownerId === ownerId).sort((a, b) => b.endedAt.localeCompare(a.endedAt));
}

export function getRun(runId) { return db.get(KEYS.history, runId) || db.get(KEYS.guestHistory, runId); }

/** Todos los recorridos finalizados (registrados e invitados vigentes), para indicadores del operador. */
export function allRuns() { return [...db.list(KEYS.history), ...db.list(KEYS.guestHistory)]; }

/** Guarda un recorrido finalizado con una copia resumida de la experiencia (RN-67). */
export function recordRun(entry, { now = Date.now() } = {}) {
  if (isGuestOwner(entry.ownerId)) {
    const expiresAt = new Date(now + GUEST_RETENTION_MS).toISOString();
    db.list(KEYS.rewards, (r) => r.ownerId === entry.ownerId && r.runId === entry.id)
      .forEach((r) => db.update(KEYS.rewards, r.id, { expiresAt }));
    return db.insert(KEYS.guestHistory, { ...entry, expiresAt });
  }
  return db.insert(KEYS.history, entry);
}

/**
 * RN-08: elimina resultados de invitados con más de 24 horas desde su finalización.
 * Se ejecuta al cargar la aplicación (LocalStorage no permite tareas programadas con el navegador cerrado).
 */
export function purgeExpiredGuestData(now = Date.now()) {
  const expired = db.list(KEYS.guestHistory, (h) => Date.parse(h.expiresAt) <= now);
  const removedRuns = db.remove(KEYS.guestHistory, (h) => Date.parse(h.expiresAt) <= now);
  const removedRewards = db.remove(KEYS.rewards, (r) => r.expiresAt && Date.parse(r.expiresAt) <= now);
  return { removedRuns, removedRewards, expired };
}

/** RN-09 / RN-53: transfiere los resultados vigentes de un invitado a su nueva cuenta. */
export function transferGuestData(guestId, userId, now = Date.now()) {
  purgeExpiredGuestData(now);
  const runs = db.list(KEYS.guestHistory, (h) => h.ownerId === guestId);
  runs.forEach((h) => {
    const { expiresAt, ...rest } = h;
    db.insert(KEYS.history, { ...rest, ownerId: userId, transferredAt: new Date(now).toISOString() });
  });
  db.remove(KEYS.guestHistory, (h) => h.ownerId === guestId);
  transferRewards(guestId, userId);
  transferPreferences(guestId, userId);
  db.list(KEYS.favorites, (f) => f.ownerId === guestId).forEach((f) => {
    if (db.findOne(KEYS.favorites, (x) => x.ownerId === userId && x.experienceId === f.experienceId)) db.remove(KEYS.favorites, f.id);
    else db.update(KEYS.favorites, f.id, { ownerId: userId });
  });
  db.list(KEYS.reviews, (r) => r.ownerId === guestId).forEach((r) => db.update(KEYS.reviews, r.id, { ownerId: userId }));
  const active = db.findOne(KEYS.activeRoute, (a) => a.ownerId === guestId);
  if (active && !db.findOne(KEYS.activeRoute, (a) => a.ownerId === userId)) db.update(KEYS.activeRoute, active.id, { ownerId: userId });
  const stats = userStats(userId, historyFor(userId));
  evaluateAchievements(userId, stats);
  return { runs: runs.length };
}
