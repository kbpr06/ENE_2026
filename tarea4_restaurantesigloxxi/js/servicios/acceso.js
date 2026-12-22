// Acceso y permisos por perfil (RF-01, RN-01). Simulación local: no constituye seguridad real.
// La sesión pertenece a la pestaña, lo que permite demostrar varios perfiles en paralelo.
import { CLAVE_SESION, CLAVE_CARRITO, PERMISOS } from '../config.js';
import { leer } from '../core/almacen.js';
import { verifyPassword } from '../core/hash.js';
import { normalizar } from '../core/formato.js';
import { ErrorRegla, ErrorValidacion } from '../core/errores.js';

const almacen = () => globalThis.sessionStorage;

export async function ingresar(usuario, clave) {
  const campos = {};
  if (!normalizar(usuario)) campos.usuario = 'Ingrese su nombre de usuario.';
  if (!clave) campos.clave = 'Ingrese su contraseña.';
  if (Object.keys(campos).length) throw new ErrorValidacion(campos);
  const cuenta = leer().usuarios.find((u) => u.usuario === normalizar(usuario));
  if (!cuenta || !(await verifyPassword(clave, cuenta.credencial))) throw new ErrorRegla('Usuario o contraseña incorrectos.');
  if (!cuenta.activo) throw new ErrorRegla('La cuenta está inactiva. Solicite su activación a un administrador.');
  almacen().removeItem(CLAVE_CARRITO);
  almacen().setItem(CLAVE_SESION, JSON.stringify({ usuarioId: cuenta.id }));
}

/** Simula la asignación de la tablet a una mesa. */
export function ingresarMesa(mesaId) {
  if (!leer().mesas.some((m) => m.id === mesaId && m.activo)) throw new ErrorRegla('La mesa no está habilitada.');
  almacen().removeItem(CLAVE_CARRITO);
  almacen().setItem(CLAVE_SESION, JSON.stringify({ mesaId }));
}

export function salir() {
  almacen().removeItem(CLAVE_SESION);
  almacen().removeItem(CLAVE_CARRITO);
}

/** Usuario o mesa de la sesión vigente; null si no existe, fue desactivado o cambió su condición. */
export function actor(estado = leer()) {
  let sesion = null;
  try { sesion = JSON.parse(almacen().getItem(CLAVE_SESION)); } catch { /* sesión no válida */ }
  if (sesion?.mesaId) {
    const mesa = estado.mesas.find((m) => m.id === sesion.mesaId && m.activo);
    return mesa ? { id: null, nombre: mesa.nombre, perfil: 'cliente', mesaId: mesa.id } : null;
  }
  const u = estado.usuarios.find((x) => x.id === sesion?.usuarioId && x.activo);
  return u ? { id: u.id, nombre: u.nombre, perfil: u.perfil, mesaId: null } : null;
}

export const puede = (perfil, funcion) => PERMISOS[funcion]?.includes(perfil) ?? false;

/** Valida el permiso en cada acción, no solo en la interfaz. Devuelve el responsable. */
export function exigir(estado, funcion) {
  const a = actor(estado);
  if (!a) throw new ErrorRegla('La sesión no está vigente. Ingrese nuevamente.');
  if (!puede(a.perfil, funcion)) throw new ErrorRegla('Su perfil no tiene permiso para realizar esta acción.');
  return a;
}
