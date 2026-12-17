// Carga inicial de datos demostrativos. La actividad de ejemplo se genera con las mismas reglas
// de recompensas del prototipo, de modo que puntos, niveles e indicadores se calculan y no son cifras fijas.
import * as db from '../core/storage.js';
import { KEYS, SEED_VERSION, REWARDS, DEFAULT_SETTINGS } from '../config.js';
import { OPERATORS, EXPERIENCES, POINTS, NARRATIONS, CHALLENGES, DEMO_ACCOUNTS, DEMO_EXPLORERS, DEMO_ACTIVITY } from '../../data/seed.js';
import { hashPassword } from './auth.js';
import { award, rewardKey, evaluateAchievements, userStats } from './gamification.js';
import { buildRoute, locatePoints } from './geo.js';
import { historyFor } from './history.js';

const DAY = 86400000;

export async function ensureSeed({ force = false } = {}) {
  const meta = db.getObject(KEYS.meta, {});
  if (!force && meta.seedVersion === SEED_VERSION && db.list(KEYS.experiences).length) return false;
  db.clearAll();
  await seed();
  db.setObject(KEYS.meta, { seedVersion: SEED_VERSION, seededAt: new Date().toISOString() });
  return true;
}

async function seed(now = Date.now()) {
  const stamp = new Date(now - 30 * DAY).toISOString();
  db.replaceAll(KEYS.operators, OPERATORS.map((o) => ({ ...o, defaults: { name: o.name, slogan: o.slogan, description: o.description, primaryColor: o.primaryColor, hero: o.hero }, createdAt: stamp })));
  db.replaceAll(KEYS.experiences, EXPERIENCES.map((e) => ({ ...e, createdAt: stamp, updatedAt: stamp })));
  db.replaceAll(KEYS.points, POINTS.map((p) => ({ ...p })));
  db.replaceAll(KEYS.narrations, NARRATIONS.map((n) => ({ ...n })));
  db.replaceAll(KEYS.challenges, CHALLENGES.map((c) => ({ ...c })));
  db.setObject(KEYS.settings, { ...DEFAULT_SETTINGS });

  // Cuentas demostrativas.
  const users = [];
  const mk = async (data, password) => {
    const salt = db.uid('salt');
    return { id: db.uid('usr'), createdAt: stamp, salt, passwordHash: password ? await hashPassword(password, salt) : null, ...data };
  };
  const ex = DEMO_ACCOUNTS.explorer;
  const camila = await mk({ role: 'explorer', name: ex.name, email: ex.email, demo: true }, ex.password);
  users.push(camila);
  for (const op of DEMO_ACCOUNTS.operators) users.push(await mk({ role: 'operator', name: op.name, email: op.email, operatorId: op.operatorId, demo: true }, op.password));
  const explorers = [];
  for (const [name, profile] of DEMO_EXPLORERS) {
    const u = await mk({ role: 'explorer', name, email: `${name.split(' ')[0].toLowerCase()}.${explorers.length + 1}@ejemplo.demo`, demo: true, profile }, null);
    explorers.push(u); users.push(u);
  }
  db.replaceAll(KEYS.users, users);

  // Actividad de exploradores ficticios (indicadores del operador).
  DEMO_ACTIVITY.forEach(([idx, expId, daysAgo, visited, correct, rating, comment], i) => {
    const u = explorers[idx];
    const run = simulateRun(u.id, expId, { endedAt: now - daysAgo * DAY - i * 3600000, visited, correct, profile: u.profile });
    if (rating) db.insert(KEYS.reviews, { runId: run.id, ownerId: u.id, experienceId: expId, operatorId: run.operatorId, rating, comment, createdAt: run.endedAt }, { prefix: 'rev' });
  });

  // Historial y preferencias de la cuenta demostrativa de explorador.
  simulateRun(camila.id, 'exp_historico', { endedAt: now - 5 * DAY, visited: 'all', correct: 4, profile: 'local' });
  simulateRun(camila.id, 'exp_yungay', { endedAt: now - 2 * DAY, visited: 3, correct: 1, profile: 'local' });
  db.insert(KEYS.preferences, { ownerId: camila.id, profile: 'local', interests: ['cultura', 'historia', 'naturaleza'], time: '120', difficulty: 'easy', discovery: 'hidden', completed: true }, { prefix: 'pref' });
  db.insert(KEYS.favorites, { ownerId: camila.id, experienceId: 'exp_cerros' }, { prefix: 'fav' });
  [camila, ...explorers].forEach((u) => evaluateAchievements(u.id, userStats(u.id, historyFor(u.id))));
}

/** Genera un recorrido finalizado aplicando las mismas recompensas que el motor de recorridos. */
function simulateRun(ownerId, expId, { endedAt, visited, correct, profile }) {
  const exp = db.get(KEYS.experiences, expId);
  const route = buildRoute(exp.route);
  const pts = locatePoints(route, db.list(KEYS.points, (p) => p.experienceId === expId).sort((a, b) => a.order - b.order));
  const chs = db.list(KEYS.challenges, (c) => c.experienceId === expId);
  const n = visited === 'all' ? pts.length : Math.min(visited, pts.length);
  const visitedPts = pts.slice(0, n);
  const runId = db.uid('run');
  const meta = { runId, experienceId: expId };
  let earned = 0;
  const add = (r) => { if (r) earned += r.points; };
  visitedPts.forEach((p) => {
    add(award(ownerId, rewardKey.visit(p.id), REWARDS.visit, meta));
    if (p.special) add(award(ownerId, rewardKey.special(p.id), REWARDS.special, meta));
  });
  const reachable = chs.filter((c) => visitedPts.some((p) => p.id === c.pointId));
  const solved = reachable.slice(0, correct);
  solved.forEach((c) => add(award(ownerId, rewardKey.challenge(c.id), c.points, meta)));
  const completed = n === pts.length;
  if (completed) add(award(ownerId, rewardKey.complete(expId), REWARDS.complete, meta));
  if (chs.length && solved.length === chs.length) add(award(ownerId, rewardKey.allChallenges(expId), REWARDS.allChallenges, meta));
  const distM = n ? (completed ? route.total : visitedPts[n - 1].s) : 0;
  const speed = 11 + ((runId.charCodeAt(6) % 30) / 10); // velocidad simulada referencial entre 11 y 14 km/h
  const travelMs = (distM / 1000 / speed) * 3600000;
  const elapsed = Math.round(travelMs + n * 6 * 60000); // incluye detenciones de 6 min por punto
  const entry = {
    id: runId, ownerId, experienceId: expId, operatorId: exp.operatorId,
    status: completed ? 'completed' : 'early', profile, lang: 'es',
    startedAt: new Date(endedAt - elapsed).toISOString(), endedAt: new Date(endedAt).toISOString(),
    distanceKm: Math.round(distM) / 1000, elapsedMs: elapsed, avgSpeedKmh: Math.round(((distM / 1000) / (elapsed / 3600000)) * 10) / 10,
    visited: visitedPts.map((p) => p.id), visitedCount: n, totalStops: pts.length,
    challengesCorrect: solved.length, challengesAnswered: Math.min(reachable.length, solved.length + 1), challengesTotal: chs.length,
    pointsEarned: earned, demo: true,
    snapshot: { name: exp.name, categories: [...exp.categories], difficulty: exp.difficulty, routeKm: Math.round(route.total) / 1000, durationMin: exp.durationMin, stops: pts.map((p) => ({ id: p.id, name: p.name })) }
  };
  // Las fechas de las recompensas siguen la fecha del recorrido.
  db.list(KEYS.rewards, (r) => r.runId === runId).forEach((r) => db.update(KEYS.rewards, r.id, { createdAt: entry.endedAt }));
  return db.insert(KEYS.history, entry);
}
