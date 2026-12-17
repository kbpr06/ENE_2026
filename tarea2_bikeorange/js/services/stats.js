// Indicadores calculados desde los registros del prototipo (RN-70). No se usan cifras fijas.
import * as db from '../core/storage.js';
import { KEYS } from '../config.js';
import { allRuns } from './history.js';
import { experiences, challengesOf } from './catalog.js';

export function runsOf(experienceId) { return allRuns().filter((r) => r.experienceId === experienceId); }

/** Popularidad para "Experiencias populares": participación y valoraciones. */
export function popularity(exp) {
  const runs = runsOf(exp.id).length;
  const reviews = db.list(KEYS.reviews, (r) => r.experienceId === exp.id);
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  return runs * 2 + avg * reviews.length * 0.5;
}

export function operatorIndicators(operatorId, now = Date.now()) {
  const exps = experiences().filter((e) => e.operatorId === operatorId);
  const runs = allRuns().filter((r) => r.operatorId === operatorId);
  const active = db.list(KEYS.activeRoute, (r) => r.operatorId === operatorId);
  const reviews = db.list(KEYS.reviews, (r) => r.operatorId === operatorId);
  const completed = runs.filter((r) => r.status === 'completed');
  const started = runs.length + active.length;
  const explorers = new Set([...runs.map((r) => r.ownerId), ...active.map((r) => r.ownerId)]);
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const byExp = exps.map((e) => {
    const rs = runs.filter((r) => r.experienceId === e.id);
    const rv = reviews.filter((r) => r.experienceId === e.id);
    return {
      exp: e, runs: rs.length, completed: rs.filter((r) => r.status === 'completed').length,
      rating: rv.length ? rv.reduce((s, r) => s + r.rating, 0) / rv.length : 0, reviews: rv.length
    };
  }).sort((a, b) => b.runs - a.runs);

  const days = [...Array(7)].map((_, i) => {
    const d = new Date(now - (6 - i) * 86400000);
    const key = d.toISOString().slice(0, 10);
    return { key, date: d, count: runs.filter((r) => r.endedAt.slice(0, 10) === key).length };
  });

  const profiles = { tourist: 0, local: 0, unknown: 0 };
  runs.forEach((r) => { profiles[r.profile === 'tourist' || r.profile === 'local' ? r.profile : 'unknown']++; });

  const interests = {};
  runs.forEach((r) => { const c = r.snapshot?.categories?.[0]; if (c) interests[c] = (interests[c] || 0) + 1; });

  let chTotal = 0, chAnswered = 0, chCorrect = 0;
  runs.forEach((r) => { chTotal += r.challengesTotal || 0; chAnswered += r.challengesAnswered || 0; chCorrect += r.challengesCorrect || 0; });

  const distribution = [1, 2, 3, 4, 5].map((n) => reviews.filter((r) => r.rating === n).length);

  return {
    published: exps.filter((e) => e.status === 'published').length,
    totalExperiences: exps.length,
    started, finished: runs.length, completed: completed.length, inProgress: active.length,
    completionRate: started ? completed.length / started : 0,
    explorers: explorers.size, avgRating, reviewsCount: reviews.length,
    byExp, days, profiles, interests, distribution,
    challenges: { offered: chTotal, answered: chAnswered, correct: chCorrect },
    comments: reviews.filter((r) => r.comment).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    totalChallengesConfigured: exps.reduce((s, e) => s + challengesOf(e.id).length, 0)
  };
}
