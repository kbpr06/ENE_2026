// Alcance por perfil y empresa de la sesión (RN-10, RN-20). Todos los servicios filtran y validan con este módulo.
// Es una restricción demostrativa en el navegador: no ofrece aislamiento seguro de los datos.
import { KEYS } from '../config.js';
import { load, loadList } from '../core/storage.js';

/** Cuenta activa de la sesión vigente, o null. */
export function sessionUser() {
  const id = load(KEYS.session, null)?.id_usuario;
  return id ? loadList(KEYS.users).find((u) => u.id_usuario === id && u.activo) ?? null : null;
}

/** null: las tres empresas (administrador). Número: única empresa autorizada. 0: sin sesión, sin acceso a datos. */
export function scopeCompanyId() {
  const user = sessionUser();
  if (!user) return 0;
  return user.perfil === 'administrador' ? null : Number(user.id_empresa) || 0;
}

export function inScope(companyId, scope = scopeCompanyId()) {
  return scope === null || (scope !== 0 && Number(companyId) === scope);
}

/** Filtra registros con id_empresa según el alcance de la sesión. */
export function onlyInScope(rows) {
  const scope = scopeCompanyId();
  return scope === null ? rows : rows.filter((r) => inScope(r.id_empresa, scope));
}

/** Identifica la sesión y su alcance: si cambia, se descartan los filtros y resultados que las vistas tenían en memoria. */
export function sessionKey() {
  const user = sessionUser();
  return user ? [user.id_usuario, user.perfil, user.id_empresa, load(KEYS.session)?.inicio].join('|') : '';
}
