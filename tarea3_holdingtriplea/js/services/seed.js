// Inicialización única de los datos de demostración (300 trabajadores, 30 días de asistencia y 5 cuentas).
// No sobrescribe cambios: si ht_seed_version existe, solo verifica que las colecciones sean legibles.

import { KEYS, SEED_VERSION } from '../config.js';
import * as storage from '../core/storage.js';
import { computeDv } from '../core/run.js';
import { todayISO, addDays, weekday } from '../core/format.js';
import { hashPassword } from '../core/hash.js';
import { COMPANIES, ESTADOS_CIVILES, COMUNAS, NOMBRES, APELLIDOS, DEMO_ACCOUNTS } from '../data/catalogs.js';

const WORKERS_PER_COMPANY = 100;
const HISTORY_DAYS = 30;
// Distribución del día actual por empresa (informe técnico, Datos iniciales).
const TODAY_IN_SHIFT = 46;
const TODAY_FINISHED = 38;

/** Generador pseudoaleatorio determinista (mulberry32) para obtener datos reproducibles. */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hm = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

function weighted(rand, items, weights) {
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r < 0) return items[i]; }
  return items[items.length - 1];
}

export function buildWorkers(rand) {
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const usedRuns = new Set();
  const workers = [];
  for (let i = 0; i < WORKERS_PER_COMPANY * COMPANIES.length; i++) {
    let body;
    do { body = 8_000_000 + Math.floor(rand() * 18_000_000); } while (usedRuns.has(body));
    usedRuns.add(body);
    const first = pick(NOMBRES);
    let second = pick(NOMBRES);
    while (second === first) second = pick(NOMBRES);
    workers.push({
      id_trabajador: i + 1,
      run: `${body}-${computeDv(body)}`,
      nombres: rand() < 0.55 ? `${first} ${second}` : first,
      apellidos: `${pick(APELLIDOS)} ${pick(APELLIDOS)}`,
      estado_civil: weighted(rand, ESTADOS_CIVILES, [40, 33, 11, 11, 5]),
      comuna: pick(COMUNAS),
      id_empresa: COMPANIES[i % COMPANIES.length].id_empresa,
      activo: true
    });
  }
  return workers;
}

export function buildAttendance(workers, rand, today) {
  const rows = [];
  const add = (w, fecha, entrada, salida) => rows.push({
    id_asistencia: rows.length + 1,
    id_trabajador: w.id_trabajador,
    id_empresa: w.id_empresa,
    fecha,
    hora_entrada: hm(entrada),
    hora_salida: salida === null ? null : hm(salida)
  });

  // 30 días anteriores en días hábiles: asistencia habitual, con algunas jornadas sin salida.
  for (let d = HISTORY_DAYS; d >= 1; d--) {
    const fecha = addDays(today, -d);
    const wd = weekday(fecha);
    if (wd === 0 || wd === 6) continue;
    for (const w of workers) {
      if (rand() > 0.93) continue;
      const entrada = 450 + Math.floor(rand() * 105);             // 07:30 a 09:14
      const salida = rand() < 0.015 ? null : entrada + 480 + Math.floor(rand() * 75);
      add(w, fecha, entrada, salida);
    }
  }

  // Día actual: 46 en jornada, 38 finalizadas y 16 sin registro por empresa.
  for (const c of COMPANIES) {
    const group = workers.filter((w) => w.id_empresa === c.id_empresa);
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    group.forEach((w, k) => {
      if (k < TODAY_IN_SHIFT) {
        add(w, today, 480 + Math.floor(rand() * 75), null);           // 08:00 a 09:14
      } else if (k < TODAY_IN_SHIFT + TODAY_FINISHED) {
        const entrada = 360 + Math.floor(rand() * 60);                 // 06:00 a 06:59
        add(w, today, entrada, entrada + 240 + Math.floor(rand() * 60)); // jornada parcial ya finalizada
      }
    });
  }
  rows.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id_trabajador - b.id_trabajador);
  rows.forEach((r, i) => { r.id_asistencia = i + 1; });
  return rows;
}

export async function buildUsers() {
  const users = [];
  for (const [i, a] of DEMO_ACCOUNTS.entries()) {
    users.push({
      id_usuario: i + 1,
      nombre: a.nombre,
      username: a.username,
      credencial_demo: await hashPassword(a.clave),
      perfil: a.perfil,
      id_empresa: a.id_empresa,
      activo: a.activo
    });
  }
  return users;
}

/** Devuelve true si generó los datos en esta llamada. */
export async function ensureSeed({ today = todayISO(), seed = 2026 } = {}) {
  if (storage.has(KEYS.seedVersion)) {
    const version = storage.load(KEYS.seedVersion);
    if (version !== SEED_VERSION) {
      throw new storage.StorageError(`La versión de datos almacenada (${version}) no corresponde a la versión actual (${SEED_VERSION}).`);
    }
    for (const key of [KEYS.companies, KEYS.workers, KEYS.attendance, KEYS.users]) {
      if (!storage.has(key)) throw new storage.StorageError(`Falta la colección «${key}» en el almacenamiento local.`);
      storage.loadList(key);
    }
    return false;
  }
  const rand = prng(seed);
  const workers = buildWorkers(rand);
  const attendance = buildAttendance(workers, rand, today);
  const users = await buildUsers();
  storage.save(KEYS.companies, COMPANIES.map((c) => ({ ...c })));
  storage.save(KEYS.workers, workers);
  storage.save(KEYS.attendance, attendance);
  storage.save(KEYS.users, users);
  storage.save(KEYS.settings, { empresaPanel: 'todas', fechaCarga: today });
  storage.save(KEYS.seedVersion, SEED_VERSION);
  return true;
}
