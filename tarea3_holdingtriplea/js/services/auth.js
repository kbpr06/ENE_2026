// Acceso demostrativo (RF-01, RN-07). Es una simulación local, no un mecanismo de seguridad real.
import { KEYS } from '../config.js';
import { load, save, remove } from '../core/storage.js';
import { verifyPassword } from '../core/hash.js';
import { allUsers, normalizeUsername } from './users.js';
import { sessionUser } from './scope.js';
import { ValidationError, RuleError } from './errors.js';

const GENERIC = 'Usuario o contraseña incorrectos.';

export async function login(username, password) {
  const u = normalizeUsername(username);
  const errors = {};
  if (!u) errors.username = 'Ingrese su nombre de usuario.';
  if (!password) errors.password = 'Ingrese su contraseña.';
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const user = allUsers().find((x) => x.username === u);
  if (!user || !(await verifyPassword(password, user.credencial_demo))) throw new RuleError(GENERIC);
  if (!user.activo) throw new RuleError('La cuenta está inactiva. Solicite su activación a un administrador.');
  save(KEYS.session, { id_usuario: user.id_usuario, inicio: new Date().toISOString() });
  return user;
}

/** Usuario de la sesión vigente; si la cuenta fue desactivada o no existe, la sesión se invalida. */
export function currentUser() {
  if (!load(KEYS.session, null)?.id_usuario) return null;
  const user = sessionUser();
  if (!user) remove(KEYS.session);
  return user;
}

export function logout() { remove(KEYS.session); }
