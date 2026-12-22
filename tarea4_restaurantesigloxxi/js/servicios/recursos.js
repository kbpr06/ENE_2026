// Recursos del restaurante: mesas, carta con recetas, insumos y proveedores (RF-03, RN-03, RN-04).
import { CATEGORIAS, ESTACIONES, UNIDADES } from '../config.js';
import { transaccion, nuevoId } from '../core/almacen.js';
import { entero, formatearRut, limpiar, normalizar, rutValido } from '../core/formato.js';
import { ErrorRegla, ErrorValidacion } from '../core/errores.js';
import { exigir } from './acceso.js';

export const IMAGENES = Object.freeze({
  'sopa-de-verduras': 'Sopa', 'ensalada-chilena': 'Ensalada', 'pollo-con-arroz': 'Pollo con arroz', 'pastel-de-choclo': 'Pastel en greda',
  'cazuela-de-vacuno': 'Cazuela', 'tallarines-bolonesa': 'Pasta', 'flan-casero': 'Postre', limonada: 'Bebida', generico: 'Plato genérico'
});

/** Valida una receta: insumos activos, sin repetir y con cantidades enteras positivas. */
export function validarReceta(e, lineas, previa = []) {
  const receta = (lineas ?? []).map((r) => ({ insumoId: r.insumoId, cantidad: entero(r.cantidad) }));
  if (!receta.length) return { error: 'Agregue al menos un insumo.' };
  if (receta.some((r) => !(r.cantidad > 0))) return { error: 'Cada cantidad debe ser un número entero mayor que cero.' };
  if (new Set(receta.map((r) => r.insumoId)).size !== receta.length) return { error: 'No repita insumos.' };
  const permitido = (id) => e.insumos.some((i) => i.id === id && (i.activo || previa.some((p) => p.insumoId === id)));
  if (!receta.every((r) => permitido(r.insumoId))) return { error: 'Seleccione un insumo activo en cada línea.' };
  return { receta };
}

const VALIDADORES = {
  mesas: () => ({ campos: {}, datos: {} }),

  platos(e, d, previo) {
    const campos = {};
    const precio = entero(d.precio);
    const minutos = entero(d.minutos);
    if (!CATEGORIAS.includes(d.categoria)) campos.categoria = 'Seleccione una categoría.';
    if (!Object.hasOwn(ESTACIONES, d.estacion)) campos.estacion = 'Seleccione una estación.';
    if (!(precio > 0)) campos.precio = 'Ingrese un precio entero mayor que cero.';
    if (!(minutos > 0 && minutos <= 240)) campos.minutos = 'Ingrese entre 1 y 240 minutos.';
    if (!limpiar(d.descripcion)) campos.descripcion = 'Ingrese una descripción breve.';
    const { receta, error } = validarReceta(e, d.receta, previo?.receta);
    if (error) campos.receta = error;
    return { campos, datos: { categoria: d.categoria, estacion: d.estacion, precio, minutos, receta, descripcion: limpiar(d.descripcion), imagen: Object.hasOwn(IMAGENES, d.imagen) ? d.imagen : 'generico' } };
  },

  insumos(e, d, previo) {
    const campos = {};
    const minimo = entero(d.minimo);
    if (!Object.hasOwn(UNIDADES, d.unidad)) campos.unidad = 'Seleccione una unidad.';
    else if (previo && previo.unidad !== d.unidad && (e.lotes.some((l) => l.insumoId === previo.id)
      || e.platos.some((p) => p.receta.some((r) => r.insumoId === previo.id))
      || e.compras.some((c) => c.lineas.some((l) => l.insumoId === previo.id)))) campos.unidad = 'La unidad no puede cambiar: el insumo ya tiene registros.';
    if (!(minimo > 0)) campos.minimo = 'Ingrese un stock mínimo entero mayor que cero.';
    return { campos, datos: { unidad: d.unidad, minimo } };
  },

  proveedores(e, d, previo) {
    const campos = {};
    const datos = {};
    for (const [k, etiqueta] of Object.entries({ categoria: 'la categoría principal', razonSocial: 'la razón social', contacto: 'el contacto', telefono: 'el teléfono', direccion: 'la dirección' })) {
      datos[k] = limpiar(d[k]);
      if (!datos[k]) campos[k] = `Ingrese ${etiqueta}.`;
    }
    datos.correo = limpiar(d.correo);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)) campos.correo = 'Ingrese un correo válido.';
    if (!rutValido(d.rut)) campos.rut = 'El RUT o su dígito verificador no es válido.';
    else {
      datos.rut = formatearRut(d.rut);
      if (e.proveedores.some((p) => p.rut === datos.rut && p.id !== previo?.id)) campos.rut = 'Ya existe un proveedor con este RUT.';
    }
    return { campos, datos };
  }
};

/** Crea o edita un recurso de la colección indicada. */
export function guardarRecurso(coleccion, d, id = null) {
  return transaccion((e) => {
    exigir(e, 'recursos');
    const previo = id ? e[coleccion].find((x) => x.id === id) : null;
    if (id && !previo) throw new ErrorRegla('El registro no existe.');
    const nombre = limpiar(d.nombre);
    const { campos, datos } = VALIDADORES[coleccion](e, d, previo);
    if (nombre.length < 2) campos.nombre = 'Ingrese un nombre.';
    else if (e[coleccion].some((x) => normalizar(x.nombre) === normalizar(nombre) && x.id !== id)) campos.nombre = 'Ya existe un registro con este nombre.';
    if (Object.keys(campos).length) throw new ErrorValidacion(campos);
    if (previo) { Object.assign(previo, datos, { nombre }); return previo.id; }
    const nuevo = { id: nuevoId(e, coleccion), nombre, ...datos, activo: true };
    e[coleccion].push(nuevo);
    return nuevo.id;
  });
}

export function cambiarEstadoRecurso(coleccion, id, activo) {
  transaccion((e) => {
    exigir(e, 'recursos');
    const r = e[coleccion].find((x) => x.id === id);
    if (!r) throw new ErrorRegla('El registro no existe.');
    if (!activo && coleccion === 'mesas' && e.cuentas.some((c) => c.mesaId === id && c.estado !== 'pagada')) throw new ErrorRegla('La mesa tiene una cuenta abierta. Ciérrela antes de desactivarla.');
    if (!activo && coleccion === 'insumos') {
      const uso = e.platos.filter((p) => p.activo && p.receta.some((x) => x.insumoId === id)).map((p) => p.nombre);
      if (uso.length) throw new ErrorRegla(`El insumo se utiliza en platos activos: ${uso.join(', ')}.`);
    }
    if (activo && coleccion === 'platos' && r.receta.some((x) => !e.insumos.find((i) => i.id === x.insumoId)?.activo)) throw new ErrorRegla('La receta incluye insumos inactivos. Actívelos o edite la receta.');
    r.activo = activo;
  });
}

/** Bodega mantiene las recetas; los pedidos ya registrados conservan la suya. */
export function guardarReceta(platoId, lineas) {
  transaccion((e) => {
    exigir(e, 'bodega');
    const plato = e.platos.find((p) => p.id === platoId);
    if (!plato) throw new ErrorRegla('El plato no existe.');
    const { receta, error } = validarReceta(e, lineas, plato.receta);
    if (error) throw new ErrorValidacion({ receta: error });
    plato.receta = receta;
  });
}
