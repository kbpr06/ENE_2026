// Carga inicial de datos demostrativos. El historial de ejemplo se genera con las mismas reglas
// de recompensas del prototipo, de modo que puntos, nivel y logros se calculan y no son cifras fijas.
import * as db from '../core/storage.js';
import { KEYS, SCHEMA_VERSION, REWARDS, DEFAULT_SETTINGS, DEFAULT_BRAND } from '../config.js';
import { EXPERIENCES, DEMO_ACCOUNTS, DEMO_HISTORY } from '../../data/seed.js';
import { hashPassword } from './auth.js';
import { applyRun } from './gamification.js';
import { recordCompleted } from './history.js';
import { routeModel } from './catalog.js';

const DAY = 86400000;

/** Datos válidos: experiencias del esquema vigente (con puntos y desafíos incluidos). */
function isCurrent() {
  const exps = db.list(KEYS.experiences);
  return exps.length > 0 && exps.every((e) => e.schema === SCHEMA_VERSION && Array.isArray(e.points) && Array.isArray(e.challenges));
}

/**
 * Crea los datos iniciales si no existen o pertenecen a una versión anterior del prototipo.
 * En ese caso se eliminan todas las claves bo_* (incluidas las obsoletas) antes de regenerar.
 */
export async function ensureSeed({ force = false, now = Date.now() } = {}) {
  if (!force && isCurrent()) return false;
  db.clearAll();
  await seed(now);
  return true;
}

async function seed(now) {
  const stamp = new Date(now - 30 * DAY).toISOString();
  db.replaceAll(KEYS.experiences, EXPERIENCES.map((e) => ({ ...structuredClone(e), status: 'published', schema: SCHEMA_VERSION, createdAt: stamp, updatedAt: stamp })));
  db.setObject(KEYS.settings, { ...DEFAULT_SETTINGS });
  db.setObject(KEYS.brand, { ...DEFAULT_BRAND });

  const account = async (data, password) => {
    const salt = db.uid('salt');
    return { id: db.uid('usr'), createdAt: stamp, salt, passwordHash: await hashPassword(password, salt), demo: true, ...data };
  };
  const ex = DEMO_ACCOUNTS.explorer;
  const ad = DEMO_ACCOUNTS.admin;
  const explorer = await account({ role: 'explorer', name: ex.name, email: ex.email, explorerType: ex.explorerType }, ex.password);
  const admin = await account({ role: 'admin', name: ad.name, email: ad.email }, ad.password);
  db.replaceAll(KEYS.users, [explorer, admin]);

  DEMO_HISTORY.forEach(([expId, daysAgo, correct]) => {
    const exp = EXPERIENCES.find((e) => e.id === expId);
    const { route, points } = routeModel(exp);
    const endedAt = now - daysAgo * DAY;
    const activeMs = Math.round((route.total / 1000 / 12) * 3600000 + points.length * 5 * 60000);
    const result = {
      experienceId: exp.id, experienceName: exp.name, category: exp.category,
      startedAt: new Date(endedAt - activeMs).toISOString(), endedAt: new Date(endedAt).toISOString(),
      activeMs, distanceKm: Math.round(route.total) / 1000, totalPoints: points.length,
      visited: points.map((p) => p.id), correct,
      points: points.length * REWARDS.visit + correct.length * REWARDS.challenge + REWARDS.complete
    };
    recordCompleted(explorer.id, result);
    applyRun(explorer.id, { ...result, completed: true }, endedAt);
  });
}
