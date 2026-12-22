// R-10 · Usuarios: alta, edición y eliminación lógica de cuentas con su perfil.
import { PERFILES } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, pintar } from '../core/dom.js';
import { escapar, normalizar } from '../core/formato.js';
import { cambiarEstadoUsuario, guardarUsuario } from '../servicios/usuarios.js';
import { activoInsignia, campo, confirmar, modalFormulario, opciones, tabla } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';

const f = { q: '', perfil: '', estado: '' };

export default function usuarios(el, { ir, quien }) {
  el.innerHTML = `<header class="encabezado"><h1>Usuarios</h1><button type="button" class="btn btn--principal" data-crear data-foco="crear">${icono('mas')}Crear usuario</button></header>
    <div class="filtros"><label class="buscador">${icono('buscar')}<span class="solo-lector">Buscar por nombre o usuario</span><input type="search" placeholder="Nombre o usuario" value="${escapar(f.q)}"></label>
      <label><span class="solo-lector">Perfil</span><select data-filtro="perfil">${opciones(Object.entries(PERFILES), f.perfil, 'Todos los perfiles')}</select></label>
      <label><span class="solo-lector">Estado</span><select data-filtro="estado">${opciones([['activo', 'Activos'], ['inactivo', 'Inactivos']], f.estado, 'Todos los estados')}</select></label></div>
    <section class="tarjeta tarjeta--tabla" data-lista></section>`;

  const refrescar = () => pintar($('[data-lista]', el), tabla('Usuarios', [['Nombre'], ['Usuario'], ['Perfil'], ['Estado'], ['Acciones', 'acciones-col']],
    leer().usuarios.filter((u) => normalizar(`${u.nombre} ${u.usuario}`).includes(normalizar(f.q)) && (!f.perfil || u.perfil === f.perfil) && (!f.estado || u.activo === (f.estado === 'activo')))
      .map((u) => [`<strong>${escapar(u.nombre)}</strong>${u.id === quien.id ? ' <span class="tenue">(su cuenta)</span>' : ''}`, escapar(u.usuario), PERFILES[u.perfil], activoInsignia(u.activo),
        `<div class="fila-acciones"><button type="button" class="btn btn--suave btn--chico" data-editar="${u.id}" data-foco="editar-${u.id}" aria-label="Editar a ${escapar(u.nombre)}">Editar</button>
         <button type="button" class="btn btn--suave btn--chico" data-estado="${u.id}" data-foco="estado-${u.id}" aria-label="${u.activo ? 'Desactivar' : 'Activar'} a ${escapar(u.nombre)}">${u.activo ? 'Desactivar' : 'Activar'}</button></div>`]),
    'No hay usuarios que coincidan.'));

  /** Un cambio sobre la propia cuenta puede modificar el acceso: se vuelve a resolver la pantalla. */
  const despues = (id) => (id === quien.id ? ir('usuarios') : refrescar());

  const formulario = (id = null) => {
    const u = id ? leer().usuarios.find((x) => x.id === id) : {};
    modalFormulario({
      titulo: id ? 'Editar usuario' : 'Crear usuario', exito: id ? 'Cambios guardados.' : 'Usuario creado.', alEnviar: (d) => guardarUsuario(d, id), despues,
      contenido: `${campo({ nombre: 'nombre', etiqueta: 'Nombre completo', valor: u.nombre, attrs: 'maxlength="50"' })}
        <div class="rejilla">${campo({ nombre: 'usuario', etiqueta: 'Usuario', valor: u.usuario, attrs: 'maxlength="20" autocapitalize="none" spellcheck="false"' })}
        ${campo({ nombre: 'perfil', etiqueta: 'Perfil', valor: u.perfil, lista: Object.entries(PERFILES) })}</div>
        ${campo({ nombre: 'clave', etiqueta: id ? 'Nueva contraseña' : 'Contraseña', tipo: 'password', opcional: Boolean(id), ayuda: id ? 'Déjela vacía para conservar la actual.' : 'Al menos 6 caracteres. Use solo contraseñas de prueba.' })}`
    });
  };

  el.addEventListener('click', (ev) => {
    const d = ev.target.closest('button')?.dataset;
    if (!d) return;
    if ('crear' in d) formulario();
    else if (d.editar) formulario(d.editar);
    else if (d.estado) {
      const u = leer().usuarios.find((x) => x.id === d.estado);
      confirmar({
        titulo: u.activo ? 'Desactivar usuario' : 'Activar usuario', accion: u.activo ? 'Desactivar' : 'Activar', clase: u.activo ? 'btn--peligro' : undefined, exito: 'Estado actualizado.',
        mensaje: u.activo ? `<strong>${escapar(u.nombre)}</strong> no podrá ingresar al sistema. Su historial se conserva y la cuenta puede reactivarse.` : `<strong>${escapar(u.nombre)}</strong> podrá ingresar nuevamente.`,
        alConfirmar: () => cambiarEstadoUsuario(u.id, !u.activo), despues: () => despues(u.id)
      });
    }
  });
  el.addEventListener('input', (ev) => { if (ev.target.type === 'search') { f.q = ev.target.value; refrescar(); } });
  el.addEventListener('change', (ev) => { if (ev.target.dataset.filtro) { f[ev.target.dataset.filtro] = ev.target.value; refrescar(); } });
  refrescar();
  return { refrescar };
}
