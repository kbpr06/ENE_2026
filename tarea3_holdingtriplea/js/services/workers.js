// Gestión de trabajadores (RF-03). Los registros no se eliminan: solo se activan o desactivan (RN-05).
import { KEYS } from '../config.js';
import { loadList, save, nextId } from '../core/storage.js';
import { isValidRun, normalizeRun, cleanRun } from '../core/run.js';
import { normalizeText, compareText } from '../core/format.js';
import { ESTADOS_CIVILES, COMUNAS } from '../data/catalogs.js';
import { companyExists } from './companies.js';
import { scopeCompanyId, inScope, onlyInScope } from './scope.js';
import { ValidationError } from './errors.js';

/** Todas las fichas del holding. Uso interno: unicidad del RUN, guardado y nombres en registros históricos. */
export function allWorkers() { return loadList(KEYS.workers); }

/** Trabajadores cuya empresa vigente está dentro del alcance de la sesión (RN-10). */
export function listWorkers() { return onlyInScope(allWorkers()); }

export function getWorker(id) { return listWorkers().find((w) => w.id_trabajador === Number(id)) ?? null; }

export const fullName = (w) => `${w.nombres} ${w.apellidos}`;

function clean(data) {
  return {
    run: String(data.run ?? '').trim(),
    nombres: String(data.nombres ?? '').trim().replace(/\s+/g, ' '),
    apellidos: String(data.apellidos ?? '').trim().replace(/\s+/g, ' '),
    estado_civil: String(data.estado_civil ?? ''),
    comuna: String(data.comuna ?? ''),
    id_empresa: Number(data.id_empresa) || scopeCompanyId() || null, // El encargado usa la empresa de su sesión.
    activo: data.activo === undefined ? true : Boolean(data.activo)
  };
}

/** RN-02, RN-03 y RN-04. Devuelve un objeto de errores por campo (vacío si es válido). */
export function validateWorker(data, currentId = null, workers = allWorkers()) {
  const d = clean(data);
  const errors = {};
  const nameRe = /^[\p{L}' .-]{2,60}$/u;
  if (!d.run) errors.run = 'Ingrese el RUN.';
  else if (!isValidRun(d.run)) errors.run = 'El RUN no es válido. Revise el dígito verificador.';
  else {
    const norm = normalizeRun(d.run);
    if (workers.some((w) => w.run === norm && w.id_trabajador !== currentId)) errors.run = 'Ya existe un trabajador con este RUN en el holding.';
  }
  if (!d.nombres) errors.nombres = 'Ingrese los nombres.';
  else if (!nameRe.test(d.nombres)) errors.nombres = 'Use solo letras (entre 2 y 60 caracteres).';
  if (!d.apellidos) errors.apellidos = 'Ingrese los apellidos.';
  else if (!nameRe.test(d.apellidos)) errors.apellidos = 'Use solo letras (entre 2 y 60 caracteres).';
  if (!ESTADOS_CIVILES.includes(d.estado_civil)) errors.estado_civil = 'Seleccione el estado civil.';
  if (!COMUNAS.includes(d.comuna)) errors.comuna = 'Seleccione la comuna.';
  if (!d.id_empresa || !companyExists(d.id_empresa)) errors.id_empresa = 'Seleccione una empresa vigente.';
  else if (!inScope(d.id_empresa)) errors.id_empresa = 'Solo puede asignar trabajadores a su empresa.';
  return errors;
}

export function createWorker(data) {
  const workers = allWorkers();
  const errors = validateWorker(data, null, workers);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const d = clean(data);
  const worker = { id_trabajador: nextId(workers, 'id_trabajador'), ...d, run: normalizeRun(d.run) };
  workers.push(worker);
  save(KEYS.workers, workers);
  return worker;
}

/** El cambio de empresa no altera las asistencias ya registradas (RN-06, RN-16). */
export function updateWorker(id, data) {
  const workers = allWorkers();
  const idx = workers.findIndex((w) => w.id_trabajador === Number(id));
  if (idx === -1 || !inScope(workers[idx].id_empresa)) throw new ValidationError({}, 'El trabajador no existe o no pertenece a su empresa.');
  const errors = validateWorker(data, workers[idx].id_trabajador, workers);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const d = clean(data);
  workers[idx] = { ...workers[idx], ...d, run: normalizeRun(d.run) };
  save(KEYS.workers, workers);
  return workers[idx];
}

/**
 * Filtros combinables: q (RUN o nombre), empresa, comuna, estadoCivil y estado (activos | inactivos | todos).
 */
export function filterWorkers({ q = '', empresa = '', comuna = '', estadoCivil = '', estado = 'todos' } = {}, workers = listWorkers()) {
  const text = normalizeText(q);
  const runText = cleanRun(q);
  return workers
    .filter((w) => {
      if (empresa && w.id_empresa !== Number(empresa)) return false;
      if (comuna && w.comuna !== comuna) return false;
      if (estadoCivil && w.estado_civil !== estadoCivil) return false;
      if (estado === 'activos' && !w.activo) return false;
      if (estado === 'inactivos' && w.activo) return false;
      if (text) {
        const byName = normalizeText(fullName(w)).includes(text);
        const byRun = /\d/.test(runText) && cleanRun(w.run).includes(runText);
        if (!byName && !byRun) return false;
      }
      return true;
    })
    .sort((a, b) => compareText(a.apellidos, b.apellidos) || compareText(a.nombres, b.nombres));
}
