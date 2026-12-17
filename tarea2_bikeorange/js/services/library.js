// Favoritos (RF-06) y valoraciones (RF-07, RN-69).
import * as db from '../core/storage.js';
import { KEYS } from '../config.js';

/* ---------- Favoritos ---------- */
export function favoritesOf(ownerId) { return db.list(KEYS.favorites, (f) => f.ownerId === ownerId); }
export function isFavorite(ownerId, experienceId) { return favoritesOf(ownerId).some((f) => f.experienceId === experienceId); }

/** Alterna un favorito y devuelve el nuevo estado. Impide duplicados. */
export function toggleFavorite(ownerId, experienceId) {
  if (isFavorite(ownerId, experienceId)) {
    db.remove(KEYS.favorites, (f) => f.ownerId === ownerId && f.experienceId === experienceId);
    return false;
  }
  db.insert(KEYS.favorites, { ownerId, experienceId }, { prefix: 'fav', unique: (f) => f.ownerId === ownerId && f.experienceId === experienceId });
  return true;
}

/* ---------- Valoraciones ---------- */
export function reviewForRun(runId) { return db.findOne(KEYS.reviews, (r) => r.runId === runId); }
export function reviewsOf(experienceId) { return db.list(KEYS.reviews, (r) => r.experienceId === experienceId); }
export function reviewsOfOperator(operatorId) { return db.list(KEYS.reviews, (r) => r.operatorId === operatorId); }

export function ratingSummary(experienceId) {
  const rows = reviewsOf(experienceId);
  const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;
  return { count: rows.length, avg };
}

/** Solo después de finalizar un recorrido y una por recorrido realizado (RN-69). */
export function saveReview({ run, ownerId, rating, comment }) {
  if (!run || !['completed', 'early'].includes(run.status)) throw new Error('review.notFinished');
  if (run.ownerId !== ownerId) throw new Error('review.notOwner');
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) throw new Error('review.rating');
  const text = String(comment || '').trim().slice(0, 500);
  return db.insert(KEYS.reviews, {
    runId: run.id, ownerId, experienceId: run.experienceId, operatorId: run.operatorId, rating: r, comment: text
  }, { prefix: 'rev', unique: (x) => x.runId === run.id });
}
