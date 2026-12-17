// Motor del recorrido simulado (documento técnico, secciones 3 y 4).
// Estados: no iniciado → en curso ⇄ pausado → completado | finalizado anticipadamente.
// La posición es SIMULADA: el ciclista se desplaza sobre el trazado referencial (sin GPS).
// Tiempo activo = tiempo real en curso + tiempo de desplazamiento simulado a la velocidad configurada.
import * as db from '../core/storage.js';
import { KEYS, REWARDS, DEFAULT_OPERATOR_SETTINGS } from '../config.js';
import { pointAt, haversine, project } from './geo.js';
import { award, rewardKey, ledger, pointsForRun, totalPoints, levelFor, evaluateAchievements, userStats } from './gamification.js';
import { recordRun, historyFor } from './history.js';
import { isGuestOwner } from './auth.js';

export function getActive(ownerId) { return db.findOne(KEYS.activeRoute, (r) => r.ownerId === ownerId); }
function save(run) { return db.update(KEYS.activeRoute, run.id, run); }
/** Guarda el estado actual (RN-33: posición, estadísticas y puntos visitados). */
export function persist(run) { return save(run); }

/** RN-23: un único recorrido activo o pausado por usuario. */
export function start(ownerId, exp, config, { now = Date.now(), profile = null } = {}) {
  if (getActive(ownerId)) throw new Error('ride.alreadyActive');
  return db.insert(KEYS.activeRoute, {
    ownerId, experienceId: exp.id, operatorId: exp.operatorId, status: 'active',
    config: normalizeConfig(config), profile,
    s: 0, distanceM: 0, activeMs: 0, simMs: 0, lastTickAt: now, lastMoveAt: null,
    visited: [], approached: [], played: [], zones: [], answers: {}, allVisitedNotified: false,
    startedAt: new Date(now).toISOString()
  }, { prefix: 'run', unique: (r) => r.ownerId === ownerId });
}

export function normalizeConfig(c = {}) {
  const audio = c.audio !== false && c.mode !== 'off';
  return {
    audio,
    mode: audio ? (['full', 'points', 'manual'].includes(c.mode) ? c.mode : 'full') : 'off',
    lang: ['es', 'en', 'pt'].includes(c.lang) ? c.lang : 'es',
    challenges: c.challenges !== false
  };
}

/** RN-25: cambia preferencias de audioguía sin perder el progreso. */
export function updateConfig(run, patch) {
  run.config = normalizeConfig({ ...run.config, ...patch });
  return save(run);
}

/** RN-27 / RN-28: el contador solo avanza en curso. */
export function tick(run, now = Date.now()) {
  if (run.status === 'active' && run.lastTickAt) {
    run.activeMs += Math.max(0, now - run.lastTickAt);
    run.lastTickAt = now;
  }
  return run;
}
export function pause(run, now = Date.now()) {
  tick(run, now);
  run.status = 'paused'; run.lastTickAt = null;
  return save(run);
}
export function resume(run, now = Date.now()) {
  run.status = 'active'; run.lastTickAt = now;
  return save(run);
}
/** Al recuperar tras recargar, no se contabiliza el tiempo con la aplicación cerrada. */
export function recover(run) {
  if (run.status === 'active') { run.status = 'paused'; run.lastTickAt = null; save(run); }
  return run;
}

export function elapsedMs(run) { return run.activeMs + run.simMs; }
export function avgSpeedKmh(run) {
  const h = elapsedMs(run) / 3600000;
  return h > 0 ? (run.distanceM / 1000) / h : 0;
}

/**
 * Desplaza el ciclista a `sNew` metros del inicio del trazado y devuelve los eventos activados.
 * Se evalúa todo el tramo recorrido para no omitir puntos al arrastrar rápidamente el marcador.
 */
export function moveTo(run, model, sNew, opSettings = DEFAULT_OPERATOR_SETTINGS, { narrations = [], now = Date.now() } = {}) {
  if (run.status !== 'active') return { blocked: true, events: [] };
  const { route, points } = model;
  const target = Math.max(0, Math.min(route.total, sNew));
  const delta = Math.abs(target - run.s);
  tick(run, now);
  const lo = Math.min(run.s, target), hi = Math.max(run.s, target);
  run.distanceM += delta;
  run.simMs += delta > 0 ? (delta / (opSettings.simSpeedKmh / 3.6)) * 1000 : 0; // RN-29
  run.s = target;
  if (delta > 0) run.lastMoveAt = now;
  const pos = pointAt(route, target);
  const events = [];

  const effectiveDistance = (lat, lng, sAt) => {
    const geo = haversine(pos, [lat, lng]);
    if (sAt == null) return geo;
    const offset = project(route, [lat, lng]).dist;
    const along = sAt >= lo && sAt <= hi ? 0 : Math.min(Math.abs(sAt - lo), Math.abs(sAt - hi));
    return Math.min(geo, Math.hypot(along, offset));
  };

  points.forEach((pt) => {
    if (run.visited.includes(pt.id)) return;
    const d = effectiveDistance(pt.lat, pt.lng, pt.s);
    if (d <= opSettings.arrivalRadius) {
      run.visited.push(pt.id); // RN-32: una única vez por recorrido.
      if (!run.approached.includes(pt.id)) run.approached.push(pt.id);
      events.push({ type: 'arrival', point: pt });
    } else if (d <= opSettings.approachRadius && !run.approached.includes(pt.id)) {
      run.approached.push(pt.id);
      events.push({ type: 'approach', point: pt });
    }
  });

  narrations.filter((n) => n.trigger?.kind === 'zone' && !run.zones.includes(n.id)).forEach((n) => {
    const sAt = project(route, [n.trigger.lat, n.trigger.lng]).s;
    if (effectiveDistance(n.trigger.lat, n.trigger.lng, sAt) <= (n.trigger.radius || 80)) {
      run.zones.push(n.id);
      events.push({ type: 'zone', narration: n });
    }
  });

  if (!run.allVisitedNotified && points.length && points.every((p) => run.visited.includes(p.id))) {
    run.allVisitedNotified = true;
    events.push({ type: 'allVisited' });
  }
  save(run);
  return { blocked: false, events, position: pos };
}

/** Otorga las recompensas de llegada a un punto (una vez por usuario). */
export function rewardArrival(run, point) {
  const meta = { runId: run.id, experienceId: run.experienceId };
  const out = [];
  const v = award(run.ownerId, rewardKey.visit(point.id), REWARDS.visit, meta);
  if (v) out.push(v);
  if (point.special) { const s = award(run.ownerId, rewardKey.special(point.id), REWARDS.special, meta); if (s) out.push(s); }
  return out;
}

/** Desafío opcional (RN-43): un intento por recorrido; puntos solo la primera vez que se acierta. */
export function answerChallenge(run, challenge, choice, allChallenges) {
  if (run.answers[challenge.id]) return { already: true, ...run.answers[challenge.id], rewards: [] };
  const correct = Number(choice) === challenge.correctIndex;
  run.answers[challenge.id] = { choice: Number(choice), correct };
  const rewards = [];
  if (correct) {
    const meta = { runId: run.id, experienceId: run.experienceId };
    const r = award(run.ownerId, rewardKey.challenge(challenge.id), challenge.points || REWARDS.challenge, meta);
    if (r) rewards.push(r);
    const keys = new Set(ledger(run.ownerId).map((x) => x.key));
    if (allChallenges.length && allChallenges.every((c) => keys.has(rewardKey.challenge(c.id)))) {
      const b = award(run.ownerId, rewardKey.allChallenges(run.experienceId), REWARDS.allChallenges, meta);
      if (b) rewards.push(b);
    }
  }
  save(run);
  return { already: false, correct, choice: Number(choice), rewards };
}

export function markPlayed(run, narrationId) {
  if (!run.played.includes(narrationId)) { run.played.push(narrationId); save(run); }
}

/**
 * Finaliza el recorrido (RN-26, RN-34). Completado si se visitaron todos los puntos;
 * en caso contrario, finalizado anticipadamente sin bono de finalización.
 */
export function finish(run, exp, model, { now = Date.now(), snapshotName, challengesTotal = 0 } = {}) {
  tick(run, now);
  const completed = model.points.length > 0 && model.points.every((p) => run.visited.includes(p.id));
  const pointsBefore = totalPoints(run.ownerId);
  const levelBefore = levelFor(pointsBefore - pointsForRun(run.ownerId, run.id));
  if (completed) award(run.ownerId, rewardKey.complete(exp.id), REWARDS.complete, { runId: run.id, experienceId: exp.id });
  const earned = pointsForRun(run.ownerId, run.id);
  const entry = {
    id: run.id, ownerId: run.ownerId, experienceId: exp.id, operatorId: exp.operatorId,
    status: completed ? 'completed' : 'early', profile: run.profile, lang: run.config.lang,
    startedAt: run.startedAt, endedAt: new Date(now).toISOString(),
    distanceKm: Math.round(run.distanceM) / 1000, elapsedMs: Math.round(elapsedMs(run)), avgSpeedKmh: Math.round(avgSpeedKmh(run) * 10) / 10,
    visited: [...run.visited], visitedCount: run.visited.length, totalStops: model.points.length,
    challengesCorrect: Object.values(run.answers).filter((a) => a.correct).length,
    challengesAnswered: Object.keys(run.answers).length, challengesTotal,
    pointsEarned: earned,
    snapshot: {
      name: snapshotName || exp.name, categories: [...(exp.categories || [])], difficulty: exp.difficulty,
      routeKm: Math.round(model.route.total) / 1000, durationMin: exp.durationMin,
      stops: model.points.map((p) => ({ id: p.id, name: p.name }))
    }
  };
  const saved = recordRun(entry, { now });
  db.remove(KEYS.activeRoute, run.id);
  const levelAfter = levelFor(totalPoints(run.ownerId));
  const stats = userStats(run.ownerId, historyFor(run.ownerId, now));
  const achievements = evaluateAchievements(run.ownerId, stats, { persist: !isGuestOwner(run.ownerId) });
  return { entry: saved, levelBefore, levelAfter, achievements };
}

export function discard(run) { db.remove(KEYS.activeRoute, run.id); }
