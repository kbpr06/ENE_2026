// Motor del recorrido simulado (RF-04, RN-05 a RN-08).
// Estados: no iniciado → en curso ⇄ pausado → completado | finalizado anticipadamente.
// La posición es SIMULADA: el marcador se desplaza sobre el trazado referencial (sin GPS).
// El recorrido activo se conserva en memoria durante la navegación; recargar la página lo descarta.
import { REWARDS, ARRIVAL_RADIUS_M } from '../config.js';
import { pointAt, project } from './geo.js';
import { routeModel } from './catalog.js';

let active = null;

export const getActive = () => active;

/** RN-05: un único recorrido activo por usuario o sesión de invitado. */
export function start(exp, { now = Date.now() } = {}) {
  if (active) throw new Error('Ya tienes un recorrido en curso. Finalízalo antes de iniciar otro.');
  const { route, points } = routeModel(exp);
  if (route.coords.length < 2 || !points.length) throw new Error('Esta experiencia no tiene un recorrido disponible.');
  const located = points.map((p) => ({ ...p, offset: project(route, [p.lat, p.lng]).dist }));
  active = {
    id: `run_${now.toString(36)}`, experienceId: exp.id, experienceName: exp.name, category: exp.category,
    route, points: located, challenges: [...(exp.challenges || [])],
    status: 'active', s: 0, maxS: 0, activeMs: 0, lastTickAt: now,
    visited: [], answers: {}, earned: 0, startedAt: new Date(now).toISOString()
  };
  return active;
}

/** Tiempo activo: solo avanza mientras el recorrido está en curso (RN-06). */
export function tick(run, now = Date.now()) {
  if (run.status === 'active' && run.lastTickAt != null) {
    run.activeMs += Math.max(0, now - run.lastTickAt);
    run.lastTickAt = now;
  }
  return run;
}
export function pause(run, now = Date.now()) {
  if (run.status !== 'active') return run;
  tick(run, now);
  run.status = 'paused'; run.lastTickAt = null;
  return run;
}
export function resume(run, now = Date.now()) {
  if (run.status !== 'paused') return run;
  run.status = 'active'; run.lastTickAt = now;
  return run;
}

export const position = (run) => pointAt(run.route, run.s);
/** Distancia simulada: tramo efectivamente avanzado; retroceder o repetir un tramo no la duplica. */
export const distanceM = (run) => run.maxS;
/** Progreso: proporción de puntos obligatorios visitados (todos los puntos de la experiencia). */
export const progress = (run) => (run.points.length ? run.visited.length / run.points.length : 0);
export const runPoints = (run) => run.earned;
export const nextPoint = (run) => run.points.find((p) => !run.visited.includes(p.id)) || null;

/**
 * Desplaza el marcador a `sNew` metros del inicio del trazado.
 * Se evalúa todo el tramo recorrido para no omitir puntos al arrastrar rápidamente el marcador.
 * Devuelve los puntos visitados en este movimiento; en pausa no hay avance (RN-06).
 */
export function moveTo(run, sNew, now = Date.now()) {
  if (run.status !== 'active') return { blocked: true, arrivals: [] };
  tick(run, now);
  const target = Math.max(0, Math.min(run.route.total, Number(sNew) || 0));
  const lo = Math.min(run.s, target), hi = Math.max(run.s, target);
  run.s = target;
  run.maxS = Math.max(run.maxS, target);
  const arrivals = [];
  run.points.forEach((p) => {
    if (run.visited.includes(p.id)) return;
    const along = p.s >= lo && p.s <= hi ? 0 : Math.min(Math.abs(p.s - lo), Math.abs(p.s - hi));
    if (Math.hypot(along, p.offset) <= ARRIVAL_RADIUS_M) {
      run.visited.push(p.id); // RN-08: la visita se premia una sola vez por ejecución.
      run.earned += REWARDS.visit;
      arrivals.push(p);
    }
  });
  return { blocked: false, arrivals };
}

/** Desafío opcional: un intento por ejecución, disponible solo tras visitar su punto. */
export function answerChallenge(run, challengeId, choice) {
  const ch = run.challenges.find((c) => c.id === challengeId);
  if (!ch) throw new Error('El desafío no existe.');
  if (!run.visited.includes(ch.pointId)) throw new Error('Visita el punto para responder su desafío.');
  if (run.answers[ch.id]) return { already: true, ...run.answers[ch.id], earned: 0 };
  const correct = Number(choice) === ch.answer;
  run.answers[ch.id] = { choice: Number(choice), correct };
  if (correct) run.earned += REWARDS.challenge;
  return { already: false, correct, choice: Number(choice), earned: correct ? REWARDS.challenge : 0 };
}

/**
 * Finaliza el recorrido. Completado si se visitaron todos los puntos obligatorios (RN-07): bono una vez.
 * Si se finaliza antes, se conservan las recompensas obtenidas sin bono de finalización.
 */
export function finish(run, now = Date.now()) {
  tick(run, now);
  const completed = run.points.length > 0 && run.points.every((p) => run.visited.includes(p.id));
  const bonus = completed ? REWARDS.complete : 0;
  run.earned += bonus;
  run.status = completed ? 'completed' : 'early';
  const correct = Object.entries(run.answers).filter(([, a]) => a.correct).map(([id]) => id);
  active = null;
  return {
    id: run.id, experienceId: run.experienceId, experienceName: run.experienceName, category: run.category,
    completed, status: run.status, bonus,
    startedAt: run.startedAt, endedAt: new Date(now).toISOString(),
    activeMs: Math.round(run.activeMs), distanceKm: Math.round(run.maxS) / 1000,
    visited: [...run.visited], visitedNames: run.points.filter((p) => run.visited.includes(p.id)).map((p) => p.name),
    totalPoints: run.points.length, correct, challengesTotal: run.challenges.length, points: run.earned
  };
}

/** Descarta el recorrido activo sin registrar resultados. */
export function discard() { active = null; }
