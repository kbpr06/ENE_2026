// R-03 · Recursos: mesas, carta, insumos y proveedores.
import { CATEGORIAS, ESTACIONES, UNIDADES } from '../config.js';
import { leer } from '../core/almacen.js';
import { $, pintar } from '../core/dom.js';
import { cantidad, escapar, normalizar, pesos } from '../core/formato.js';
import { IMAGENES, cambiarEstadoRecurso, guardarRecurso } from '../servicios/recursos.js';
import { activoInsignia, campo, confirmar, editorLineas, modalFormulario, opciones, pestanas, tabla } from '../componentes/ui.js';
import { icono } from '../componentes/iconos.js';

const pares = (lista) => lista.map((x) => [x, x]);
const TIPOS = {
  mesas: {
    titulo: 'Mesas', uno: 'mesa', columnas: [['Identificador'], ['Nombre']], fila: (m) => [m.id, `<strong>${escapar(m.nombre)}</strong>`],
    campos: (m) => campo({ nombre: 'nombre', etiqueta: 'Nombre', valor: m.nombre, attrs: 'maxlength="30"' })
  },
  platos: {
    titulo: 'Carta', uno: 'plato', ancho: 'modal--ancho',
    columnas: [['Plato'], ['Categoría'], ['Precio', 'num'], ['Minutos', 'num'], ['Estación']],
    fila: (p) => [`<span class="plato-celda"><img src="assets/platos/${p.imagen}.svg" alt="" width="56" height="35"><strong>${escapar(p.nombre)}</strong></span>`, p.categoria, pesos(p.precio), p.minutos, ESTACIONES[p.estacion]],
    campos: (p) => `<div class="rejilla">${campo({ nombre: 'nombre', etiqueta: 'Nombre', valor: p.nombre, attrs: 'maxlength="40"' })}
      ${campo({ nombre: 'imagen', etiqueta: 'Imagen', valor: p.imagen ?? 'generico', lista: Object.entries(IMAGENES), vacia: null })}
      ${campo({ nombre: 'categoria', etiqueta: 'Categoría', valor: p.categoria, lista: pares(CATEGORIAS) })}
      ${campo({ nombre: 'estacion', etiqueta: 'Estación', valor: p.estacion, lista: Object.entries(ESTACIONES) })}
      ${campo({ nombre: 'precio', etiqueta: 'Precio (CLP)', valor: p.precio, tipo: 'number', attrs: 'min="1" step="1"' })}
      ${campo({ nombre: 'minutos', etiqueta: 'Minutos por porción', valor: p.minutos, tipo: 'number', attrs: 'min="1" max="240" step="1"' })}
      ${campo({ nombre: 'descripcion', etiqueta: 'Descripción', valor: p.descripcion, clase: 'campo--completo', attrs: 'maxlength="90"' })}</div>
      <fieldset><legend>Receta por porción *</legend><div data-receta></div></fieldset>`
  },
  insumos: {
    titulo: 'Insumos', uno: 'insumo', columnas: [['Insumo'], ['Unidad'], ['Stock mínimo', 'num']],
    fila: (i) => [`<strong>${escapar(i.nombre)}</strong>`, UNIDADES[i.unidad], cantidad(i.minimo, i.unidad)],
    campos: (i) => campo({ nombre: 'nombre', etiqueta: 'Nombre', valor: i.nombre, attrs: 'maxlength="40"' })
      + `<div class="rejilla">${campo({ nombre: 'unidad', etiqueta: 'Unidad', valor: i.unidad, lista: Object.entries(UNIDADES) })}${campo({ nombre: 'minimo', etiqueta: 'Stock mínimo', valor: i.minimo, tipo: 'number', attrs: 'min="1" step="1"' })}</div>`
  },
  proveedores: {
    titulo: 'Proveedores', uno: 'proveedor', ancho: 'modal--ancho', columnas: [['Proveedor'], ['Categoría principal'], ['RUT'], ['Contacto']],
    fila: (p) => [`<strong>${escapar(p.nombre)}</strong><br><span class="tenue">${escapar(p.razonSocial)}</span>`, escapar(p.categoria), `<span class="fijo">${p.rut}</span>`, `${escapar(p.contacto)}<br><span class="tenue">${escapar(p.correo)}</span>`],
    campos: (p) => `<div class="rejilla">${[['nombre', 'Nombre comercial'], ['categoria', 'Categoría principal'], ['razonSocial', 'Razón social'], ['rut', 'RUT', 'Use datos ficticios.'], ['contacto', 'Contacto'], ['telefono', 'Teléfono'], ['correo', 'Correo'], ['direccion', 'Dirección']]
      .map(([n, t, ayuda]) => campo({ nombre: n, etiqueta: t, valor: p[n], ayuda, attrs: 'maxlength="80"' })).join('')}</div>`
  }
};

const filtros = { tipo: 'mesas', q: '', estado: '', categoria: '' };

export default function recursos(el) {
  el.innerHTML = `<header class="encabezado"><h1>Recursos</h1><button type="button" class="btn btn--principal" data-crear data-foco="crear"></button></header>
    <div data-pestanas></div>
    <div class="filtros"><label class="buscador">${icono('buscar')}<span class="solo-lector">Buscar por nombre</span><input type="search" placeholder="Buscar por nombre" value="${escapar(filtros.q)}"></label>
      <label data-solo-carta><span class="solo-lector">Categoría</span><select data-filtro="categoria">${opciones(pares(CATEGORIAS), filtros.categoria, 'Todas las categorías')}</select></label>
      <label><span class="solo-lector">Estado</span><select data-filtro="estado">${opciones([['activo', 'Activos'], ['inactivo', 'Inactivos']], filtros.estado, 'Todos los estados')}</select></label></div>
    <section class="tarjeta tarjeta--tabla" data-lista></section>`;

  const refrescar = () => {
    const t = TIPOS[filtros.tipo];
    $('[data-crear]', el).innerHTML = `${icono('mas')}Crear ${t.uno}`;
    $('[data-solo-carta]', el).hidden = filtros.tipo !== 'platos';
    pintar($('[data-pestanas]', el), pestanas(Object.entries(TIPOS).map(([k, v]) => [k, v.titulo]), filtros.tipo, 'Tipo de recurso'));
    const filas = leer()[filtros.tipo].filter((r) => normalizar(r.nombre).includes(normalizar(filtros.q))
      && (!filtros.estado || r.activo === (filtros.estado === 'activo')) && (filtros.tipo !== 'platos' || !filtros.categoria || r.categoria === filtros.categoria));
    pintar($('[data-lista]', el), tabla(t.titulo, [...t.columnas, ['Estado'], ['Acciones', 'acciones-col']], filas.map((r) => [...t.fila(r), activoInsignia(r.activo),
      `<div class="fila-acciones"><button type="button" class="btn btn--suave btn--chico" data-editar="${r.id}" data-foco="editar-${r.id}" aria-label="Editar ${escapar(r.nombre)}">Editar</button>
       <button type="button" class="btn btn--suave btn--chico" data-estado="${r.id}" data-foco="estado-${r.id}" aria-label="${r.activo ? 'Desactivar' : 'Activar'} ${escapar(r.nombre)}">${r.activo ? 'Desactivar' : 'Activar'}</button></div>`]),
    'No hay registros que coincidan con la búsqueda.'));
  };

  const formulario = (id = null) => {
    const { tipo } = filtros;
    const t = TIPOS[tipo];
    const e = leer();
    const r = id ? e[tipo].find((x) => x.id === id) : {};
    let receta = null;
    const m = modalFormulario({
      titulo: `${id ? 'Editar' : 'Crear'} ${t.uno}`, contenido: t.campos(r), ancho: t.ancho, exito: id ? 'Cambios guardados.' : 'Registro creado.',
      alEnviar: (d) => guardarRecurso(tipo, receta ? { ...d, receta: receta() } : d, id), despues: refrescar
    });
    if (tipo === 'platos') receta = editorLineas($('[data-receta]', m.el), { insumos: e.insumos, lineas: r.receta ?? [], error: 'receta' });
  };

  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.pestana) { filtros.tipo = b.dataset.pestana; refrescar(); }
    else if ('crear' in b.dataset) formulario();
    else if (b.dataset.editar) formulario(b.dataset.editar);
    else if (b.dataset.estado) {
      const { tipo } = filtros;
      const r = leer()[tipo].find((x) => x.id === b.dataset.estado);
      confirmar({
        titulo: `${r.activo ? 'Desactivar' : 'Activar'} ${TIPOS[tipo].uno}`, accion: r.activo ? 'Desactivar' : 'Activar', clase: r.activo ? 'btn--peligro' : undefined,
        mensaje: r.activo ? `<strong>${escapar(r.nombre)}</strong> dejará de estar disponible. Sus registros se conservan.` : `<strong>${escapar(r.nombre)}</strong> volverá a estar disponible.`,
        exito: 'Estado actualizado.', alConfirmar: () => cambiarEstadoRecurso(tipo, r.id, !r.activo), despues: refrescar
      });
    }
  });
  el.addEventListener('input', (ev) => { if (ev.target.type === 'search') { filtros.q = ev.target.value; refrescar(); } });
  el.addEventListener('change', (ev) => { if (ev.target.dataset.filtro) { filtros[ev.target.dataset.filtro] = ev.target.value; refrescar(); } });
  refrescar();
  return { refrescar };
}
