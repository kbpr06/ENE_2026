// Usuarios y perfiles (RF-02, RN-02): creación, edición y eliminación lógica.
import { PERFILES } from '../config.js';
import { leer, transaccion, nuevoId } from '../core/almacen.js';
import { hashPassword } from '../core/hash.js';
import { limpiar, normalizar } from '../core/formato.js';
import { ErrorRegla, ErrorValidacion } from '../core/errores.js';
import { exigir } from './acceso.js';

const esUltimoAdmin = (e, u) => u.perfil === 'administrador' && u.activo
  && e.usuarios.filter((x) => x.perfil === 'administrador' && x.activo).length === 1;

function validar(e, d, id) {
  const campos = {};
  const nombre = limpiar(d.nombre);
  const usuario = normalizar(d.usuario);
  if (nombre.length < 3) campos.nombre = 'Ingrese un nombre de al menos 3 caracteres.';
  if (!/^[a-z0-9._-]{3,20}$/.test(usuario)) campos.usuario = 'Use entre 3 y 20 letras, números, punto o guion.';
  else if (e.usuarios.some((u) => u.usuario === usuario && u.id !== id)) campos.usuario = 'Este nombre de usuario ya existe.';
  if (!Object.hasOwn(PERFILES, d.perfil)) campos.perfil = 'Seleccione un perfil.';
  if (!id && !d.clave) campos.clave = 'Ingrese una contraseña de prueba.';
  else if (d.clave && d.clave.length < 6) campos.clave = 'Use al menos 6 caracteres.';
  if (Object.keys(campos).length) throw new ErrorValidacion(campos);
  return { nombre, usuario, perfil: d.perfil };
}

export async function guardarUsuario(datos, id = null) {
  const previo = leer();
  exigir(previo, 'usuarios');
  validar(previo, datos, id);
  const credencial = datos.clave ? await hashPassword(datos.clave) : null;
  return transaccion((e) => {
    exigir(e, 'usuarios');
    const d = validar(e, datos, id);
    if (!id) {
      const u = { id: nuevoId(e, 'usuarios'), ...d, credencial, activo: true };
      e.usuarios.push(u);
      return u.id;
    }
    const u = e.usuarios.find((x) => x.id === id);
    if (!u) throw new ErrorRegla('El usuario no existe.');
    if (d.perfil !== 'administrador' && esUltimoAdmin(e, u)) throw new ErrorValidacion({ perfil: 'Debe existir al menos un administrador activo.' });
    Object.assign(u, d, credencial ? { credencial } : {});
    return u.id;
  });
}

export function cambiarEstadoUsuario(id, activo) {
  transaccion((e) => {
    exigir(e, 'usuarios');
    const u = e.usuarios.find((x) => x.id === id);
    if (!u) throw new ErrorRegla('El usuario no existe.');
    if (!activo && esUltimoAdmin(e, u)) throw new ErrorRegla('No es posible desactivar al último administrador activo.');
    u.activo = activo;
  });
}
