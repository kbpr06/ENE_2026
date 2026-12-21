// Acceso DEMOSTRATIVO (RF-01, RN-01, RN-02, RN-11). No constituye seguridad productiva:
// los datos se guardan en el navegador y cualquier persona con acceso al dispositivo puede modificarlos.
import * as db from '../core/storage.js';
import { KEYS, EXPLORER_TYPES } from '../config.js';
import { isEmail, normalizeEmail, validate, required } from '../core/validation.js';

export async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const buf = await subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Respaldo no criptográfico para contextos sin SubtleCrypto (solo demostración).
  let h = 2166136261;
  for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
  return `fnv_${(h >>> 0).toString(16)}`;
}

/* ---------- Sesión (bo_session: identificador y rol demostrativo) ---------- */
export function getSession() { return db.getObject(KEYS.session); }
function openSession(user) {
  return db.setObject(KEYS.session, { id: db.uid('ses'), userId: user.id, role: user.role, startedAt: new Date().toISOString() });
}
export function logout() { db.clearKey(KEYS.session); }

function sessionUser(role) {
  const s = getSession();
  if (!s || s.role !== role) return null;
  const user = db.get(KEYS.users, s.userId);
  return user && user.role === role ? user : null;
}
/** Explorador registrado con sesión iniciada. */
export const currentUser = () => sessionUser('explorer');
/** Perfil administrativo con sesión iniciada (RN-11). */
export const currentAdmin = () => sessionUser('admin');

/* ---------- Invitado: solo en memoria, sin historial permanente (RN-01) ---------- */
let guestActive = false;
let guestType = null;
/** RN-02: perfil elegido por el invitado (turista o ciudadano local). Es opcional y no restringe el uso. */
export function setGuestType(explorerType) {
  if (!EXPLORER_TYPES[explorerType]) throw new Error('El perfil debe ser turista o ciudadano local.');
  guestType = explorerType;
}
export function currentGuestType() { return guestType; }
/** Inicia el modo invitado; conserva el perfil elegido antes, si existe. */
export function startGuest() { guestActive = true; return currentGuest(); }
export function currentGuest() { return guestActive ? { id: 'guest', name: 'Invitado', explorerType: guestType } : null; }
export function endGuest() { guestActive = false; guestType = null; }

/* ---------- Registro e inicio de sesión de exploradores ---------- */
export function registerErrors(data) {
  const errors = validate(data, {
    name: [[required, 'Ingresa tu nombre.'], [(v) => String(v).trim().length >= 2 && String(v).trim().length <= 60, 'El nombre debe tener entre 2 y 60 caracteres.']],
    email: [[required, 'Ingresa tu correo.'], [isEmail, 'Ingresa un correo válido, por ejemplo nombre@dominio.cl.']],
    password: [[required, 'Ingresa una contraseña.'], [(v) => String(v).length >= 8, 'La contraseña debe tener al menos 8 caracteres.']],
    explorerType: [[(v) => !!EXPLORER_TYPES[v], 'Selecciona si eres turista o ciudadano local.']]
  });
  if (!errors.email && db.findOne(KEYS.users, (u) => u.email === normalizeEmail(data.email))) errors.email = 'Este correo ya está registrado.';
  return errors;
}

export async function register(data) {
  const errors = registerErrors(data);
  if (Object.keys(errors).length) { const e = new Error('Datos de registro no válidos.'); e.errors = errors; throw e; }
  const salt = db.uid('salt');
  const user = db.insert(KEYS.users, {
    role: 'explorer', name: String(data.name).trim(), email: normalizeEmail(data.email), explorerType: data.explorerType,
    salt, passwordHash: await hashPassword(data.password, salt)
  }, { prefix: 'usr', unique: (u) => u.email === normalizeEmail(data.email) });
  openSession(user);
  return user;
}

/** Inicia sesión con el rol indicado. Las credenciales de otro rol no permiten el acceso. */
export async function login(email, password, role = 'explorer') {
  const user = db.findOne(KEYS.users, (u) => u.email === normalizeEmail(email) && u.role === role);
  if (!user || !user.passwordHash) return null;
  if ((await hashPassword(password, user.salt)) !== user.passwordHash) return null;
  openSession(user);
  return user;
}

export function updateExplorerType(userId, explorerType) {
  if (!EXPLORER_TYPES[explorerType]) throw new Error('Tipo de explorador no válido.');
  return db.update(KEYS.users, userId, { explorerType });
}
