// Autenticación y sesiones DEMOSTRATIVAS. No constituyen seguridad productiva:
// todo se guarda en el navegador y cualquier persona con acceso al dispositivo puede modificarlo.
import * as db from '../core/storage.js';
import { KEYS } from '../config.js';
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

/* ---------- Sesión ---------- */
export function getSession() {
  let s = db.getObject(KEYS.session);
  if (!s || !s.guestId) {
    s = { role: 'guest', userId: null, guestId: db.uid('guest'), admin: null, startedAt: new Date().toISOString() };
    db.setObject(KEYS.session, s);
  }
  return s;
}
function saveSession(patch) { return db.setObject(KEYS.session, { ...getSession(), ...patch }); }

export function currentUser() {
  const s = getSession();
  return s.role === 'explorer' && s.userId ? db.get(KEYS.users, s.userId) : null;
}
export function isRegistered() { return !!currentUser(); }
/** Propietario de los datos personales: cuenta registrada o identificador de invitado del dispositivo. */
export function ownerId() { const u = currentUser(); return u ? u.id : getSession().guestId; }
export function isGuestOwner(id) { return String(id).startsWith('guest_'); }

export function continueAsGuest() { return saveSession({ role: 'guest', userId: null }); }

/* ---------- Registro y acceso de exploradores ---------- */
export function registerErrors(data) {
  const errors = validate(data, {
    name: [[required, 'form.required'], [(v) => String(v).length >= 2 && String(v).length <= 60, 'form.nameLength']],
    email: [[required, 'form.required'], [isEmail, 'form.email']],
    password: [[required, 'form.required'], [(v) => String(v).length >= 8, 'form.passwordLength']],
    confirm: [[required, 'form.required'], [(v, d) => v === d.password, 'form.passwordMatch']]
  });
  if (!errors.email && db.findOne(KEYS.users, (u) => u.email === normalizeEmail(data.email))) errors.email = 'form.emailTaken';
  return errors;
}

export async function register({ name, email, password }) {
  const salt = db.uid('salt');
  const user = db.insert(KEYS.users, {
    role: 'explorer', name: String(name).trim(), email: normalizeEmail(email),
    salt, passwordHash: await hashPassword(password, salt)
  }, { prefix: 'usr', unique: (u) => u.email === normalizeEmail(email) });
  saveSession({ role: 'explorer', userId: user.id });
  return user;
}

export async function login(email, password, role = 'explorer') {
  const user = db.findOne(KEYS.users, (u) => u.email === normalizeEmail(email) && u.role === role);
  if (!user || !user.passwordHash) return null;
  if ((await hashPassword(password, user.salt)) !== user.passwordHash) return null;
  if (role === 'explorer') saveSession({ role: 'explorer', userId: user.id });
  else saveSession({ admin: { userId: user.id, operatorId: user.operatorId } });
  return user;
}

export function logout() {
  // Se crea un nuevo identificador de invitado para no mezclar datos con la cuenta cerrada.
  return saveSession({ role: 'guest', userId: null, guestId: db.uid('guest') });
}

export function updateProfile(userId, { name }) {
  return db.update(KEYS.users, userId, { name: String(name).trim() });
}

/* ---------- Operadores (entorno administrativo separado, RN-61) ---------- */
export function adminSession() {
  const a = getSession().admin;
  if (!a) return null;
  const user = db.get(KEYS.users, a.userId);
  return user && user.role === 'operator' ? { user, operatorId: user.operatorId } : null;
}
export function adminLogout() { saveSession({ admin: null }); }
