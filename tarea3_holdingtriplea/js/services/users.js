// Administración de cuentas de acceso (RF-02, RN-08 a RN-10).
// Las cuentas son independientes de las fichas de trabajadores y no se eliminan: se activan o desactivan.
import { KEYS } from '../config.js';
import { loadList, save, nextId, load } from '../core/storage.js';
import { normalizeText, compareText } from '../core/format.js';
import { hashPassword } from '../core/hash.js';
import { PERFILES } from '../data/catalogs.js';
import { companyExists } from './companies.js';
import { scopeCompanyId, inScope } from './scope.js';
import { ValidationError, RuleError } from './errors.js';

/** Todas las cuentas. Uso interno: inicio de sesión, unicidad del usuario, protecciones y guardado. */
export function allUsers() { return loadList(KEYS.users); }

/** El administrador gestiona todas las cuentas; el encargado, solo las de encargados de su empresa (RN-10). */
function canManage(user, scope = scopeCompanyId()) {
  return scope === null || (user.perfil === 'encargado' && inScope(user.id_empresa, scope));
}

export function listUsers() {
  const scope = scopeCompanyId();
  return allUsers().filter((u) => canManage(u, scope));
}

export function getUser(id) { return listUsers().find((u) => u.id_usuario === Number(id)) ?? null; }

export const normalizeUsername = (s) => String(s ?? '').trim().toLowerCase();

function sessionUserId() { return load(KEYS.session, null)?.id_usuario ?? null; }

function clean(data) {
  const scope = scopeCompanyId();
  // Para el encargado, perfil y empresa se asignan automáticamente.
  const perfil = String(data.perfil || (scope === null ? '' : 'encargado'));
  return {
    nombre: String(data.nombre ?? '').trim().replace(/\s+/g, ' '),
    username: normalizeUsername(data.username),
    clave: String(data.clave ?? ''),
    perfil,
    id_empresa: Number(data.id_empresa) || scope || null,
    activo: data.activo === undefined ? true : Boolean(data.activo)
  };
}

export function validateUser(data, currentId = null, users = allUsers()) {
  const d = clean(data);
  const errors = {};
  if (!d.nombre) errors.nombre = 'Ingrese el nombre.';
  else if (d.nombre.length < 3 || d.nombre.length > 60) errors.nombre = 'El nombre debe tener entre 3 y 60 caracteres.';
  if (!d.username) errors.username = 'Ingrese el nombre de usuario.';
  else if (!/^[a-z0-9._-]{3,20}$/.test(d.username)) errors.username = 'Use entre 3 y 20 caracteres: letras sin tilde, números, punto, guion o guion bajo.';
  else if (users.some((u) => u.username === d.username && u.id_usuario !== currentId)) errors.username = 'El nombre de usuario ya está en uso.';
  if (currentId === null && !d.clave) errors.clave = 'Ingrese una contraseña demostrativa.';
  else if (d.clave && (d.clave.length < 8 || d.clave.length > 40)) errors.clave = 'La contraseña debe tener entre 8 y 40 caracteres.';
  if (!PERFILES[d.perfil]) errors.perfil = 'Seleccione un perfil.';
  else if (scopeCompanyId() !== null && d.perfil !== 'encargado') errors.perfil = 'Solo un administrador puede asignar este perfil.';
  if (d.perfil === 'encargado' && !d.id_empresa) errors.id_empresa = 'La empresa es obligatoria para el encargado de empresa.';
  else if (d.id_empresa && !companyExists(d.id_empresa)) errors.id_empresa = 'Seleccione una empresa vigente.';
  else if (!inScope(d.id_empresa)) errors.id_empresa = 'Solo puede asignar cuentas a su empresa.';
  return errors;
}

/** Protecciones: no desactivar la cuenta de la sesión actual ni dejar el sistema sin administradores activos. */
function assertProtections(before, after, users) {
  if (before.activo && !after.activo && before.id_usuario === sessionUserId()) {
    throw new RuleError('No es posible desactivar la cuenta con la que inició sesión.');
  }
  const wasActiveAdmin = before.activo && before.perfil === 'administrador';
  const isActiveAdmin = after.activo && after.perfil === 'administrador';
  if (wasActiveAdmin && !isActiveAdmin) {
    const others = users.filter((u) => u.id_usuario !== before.id_usuario && u.activo && u.perfil === 'administrador');
    if (!others.length) throw new RuleError('Debe existir al menos un administrador activo. No es posible desactivar o cambiar el perfil del último administrador.');
  }
}

export async function createUser(data) {
  const users = allUsers();
  const errors = validateUser(data, null, users);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const d = clean(data);
  const user = {
    id_usuario: nextId(users, 'id_usuario'),
    nombre: d.nombre,
    username: d.username,
    credencial_demo: await hashPassword(d.clave),
    perfil: d.perfil,
    id_empresa: d.id_empresa,
    activo: d.activo
  };
  users.push(user);
  save(KEYS.users, users);
  return user;
}

/** Si no se proporciona una nueva clave, se conserva la actual. */
export async function updateUser(id, data) {
  const users = allUsers();
  const idx = users.findIndex((u) => u.id_usuario === Number(id));
  if (idx === -1 || !canManage(users[idx])) throw new RuleError('La cuenta no existe o no pertenece a su empresa.');
  const errors = validateUser(data, users[idx].id_usuario, users);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const d = clean(data);
  const next = { ...users[idx], nombre: d.nombre, username: d.username, perfil: d.perfil, id_empresa: d.id_empresa, activo: d.activo };
  assertProtections(users[idx], next, users);
  if (d.clave) next.credencial_demo = await hashPassword(d.clave);
  users[idx] = next;
  save(KEYS.users, users);
  return next;
}

export function filterUsers({ q = '', perfil = '', estado = 'todos' } = {}, users = listUsers()) {
  const text = normalizeText(q);
  return users
    .filter((u) => (!perfil || u.perfil === perfil) &&
      (estado === 'todos' || (estado === 'activos' ? u.activo : !u.activo)) &&
      (!text || normalizeText(u.nombre).includes(text) || u.username.includes(text)))
    .sort((a, b) => Number(b.activo) - Number(a.activo) || compareText(a.username, b.username));
}

export function countUsers(users = listUsers()) {
  const activos = users.filter((u) => u.activo).length;
  return { activos, inactivos: users.length - activos };
}
