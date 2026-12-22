// Generación de los cinco reportes (RF-06, RF-07, RN-21 a RN-24).
// Las colecciones ya vienen limitadas al alcance de la sesión. Los filtros se aplican antes de agrupar, ordenar o exportar. El resultado contiene todas las filas
// (no solo la página visible), de modo que la exportación CSV coincide con el conjunto filtrado.
import { todayISO, formatDate, isISODate, compareText } from '../core/format.js';
import { formatRun } from '../core/run.js';
import { ESTADOS_CIVILES, COMUNAS } from '../data/catalogs.js';
import { listCompanies, companyName } from './companies.js';
import { listWorkers, allWorkers, fullName } from './workers.js';
import { listAttendance, recordStatus, STATUS } from './attendance.js';
import { ValidationError } from './errors.js';

export const REPORTS = Object.freeze([
  { id: 'REP-01', slug: 'estado-civil', label: 'Personal por estado civil', filters: ['empresa', 'estadoCivil', 'estado'],
    help: 'Cantidad de trabajadores por estado civil y empresa vigente, con totales por fila y columna.' },
  { id: 'REP-02', slug: 'comuna', label: 'Personal por comuna', filters: ['empresa', 'comuna', 'estado'],
    help: 'Cantidad de trabajadores por comuna y empresa vigente, con totales por fila y columna.' },
  { id: 'REP-03', slug: 'total-empresa', label: 'Total de trabajadores por empresa', filters: ['empresa', 'estado'],
    help: 'Dotación de cada empresa y total general.' },
  { id: 'REP-04', slug: 'asistencia-trabajador', label: 'Asistencia por trabajador', filters: ['trabajador', 'empresa', 'desde', 'hasta'],
    help: 'Registros de entrada y salida de un trabajador en el rango de fechas, con la empresa registrada en cada jornada.' },
  { id: 'REP-05', slug: 'asistencia-empresa', label: 'Asistencia por empresa', filters: ['empresa', 'desde', 'hasta'],
    help: 'Registros de entrada y salida agrupados por la empresa histórica almacenada en cada asistencia.' }
]);

export const ESTADO_OPTIONS = Object.freeze({ activos: 'Activos', inactivos: 'Inactivos', todos: 'Todos' });

export const getReport = (id) => REPORTS.find((r) => r.id === id) ?? null;

/** Trabajadores consultables en REP-04: los de la empresa vigente y los trasladados con registros autorizados. */
export function reportWorkers() {
  const ids = new Set([...listWorkers(), ...listAttendance()].map((r) => r.id_trabajador));
  return allWorkers().filter((w) => ids.has(w.id_trabajador));
}

function byEstado(estado) {
  if (estado === 'inactivos') return (w) => !w.activo;
  if (estado === 'todos') return () => true;
  return (w) => w.activo; // RN-22: activos por defecto.
}

function scopeCompanies(empresa) {
  const all = listCompanies();
  return empresa ? all.filter((c) => c.id_empresa === Number(empresa)) : all;
}

function matrix(f, field, filterKey, categories, title) {
  const companies = scopeCompanies(f.empresa);
  const cats = f[filterKey] ? [f[filterKey]] : categories;
  const workers = listWorkers().filter(byEstado(f.estado)).filter((w) => companies.some((c) => c.id_empresa === w.id_empresa));
  const rows = cats.map((cat) => {
    const counts = companies.map((c) => workers.filter((w) => w[field] === cat && w.id_empresa === c.id_empresa).length);
    return [cat, ...counts, counts.reduce((a, b) => a + b, 0)];
  });
  const colTotals = companies.map((_, i) => rows.reduce((a, r) => a + r[i + 1], 0));
  const total = colTotals.reduce((a, b) => a + b, 0);
  return {
    kind: 'matriz',
    columns: [title, ...companies.map((c) => c.nombre), 'Total'],
    numeric: [false, ...companies.map(() => true), true],
    rows,
    footer: ['Total', ...colTotals, total],
    total,
    chart: rows.map((r) => ({ label: r[0], value: r[r.length - 1] })),
    summary: [
      { label: 'Trabajadores', value: total },
      { label: 'Empresas', value: companies.length },
      { label: 'Estado considerado', value: ESTADO_OPTIONS[f.estado] ?? 'Activos' }
    ]
  };
}

function totalByCompany(f) {
  const companies = scopeCompanies(f.empresa);
  const workers = listWorkers().filter(byEstado(f.estado));
  const rows = companies.map((c) => [c.nombre, workers.filter((w) => w.id_empresa === c.id_empresa).length]);
  const total = rows.reduce((a, r) => a + r[1], 0);
  return {
    kind: 'matriz',
    columns: ['Empresa', 'Cantidad de trabajadores'],
    numeric: [false, true],
    rows,
    footer: ['Total general', total],
    total,
    chart: rows.map((r) => ({ label: r[0], value: r[1] })),
    summary: [
      { label: 'Trabajadores', value: total },
      { label: 'Empresas', value: companies.length },
      { label: 'Estado considerado', value: ESTADO_OPTIONS[f.estado] ?? 'Activos' }
    ]
  };
}

function attendanceList(f, { requireWorker }) {
  const today = todayISO();
  const workers = new Map(allWorkers().map((w) => [w.id_trabajador, w]));
  const companies = listCompanies();
  const records = listAttendance().filter((r) =>
    r.fecha >= f.desde && r.fecha <= f.hasta &&
    (!requireWorker || r.id_trabajador === Number(f.trabajador)) &&
    (!f.empresa || r.id_empresa === Number(f.empresa)) // RN-23: empresa histórica del registro.
  );
  records.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id_empresa - b.id_empresa ||
    compareText(workers.get(a.id_trabajador)?.apellidos ?? '', workers.get(b.id_trabajador)?.apellidos ?? ''));
  const counts = { [STATUS.FINALIZADA]: 0, [STATUS.EN_JORNADA]: 0, [STATUS.SIN_SALIDA]: 0 };
  const rows = records.map((r) => {
    const w = workers.get(r.id_trabajador);
    const status = recordStatus(r, today);
    counts[status]++;
    return [formatDate(r.fecha), companyName(r.id_empresa, companies), w ? formatRun(w.run) : '—', w ? fullName(w) : '—',
      r.hora_entrada, r.hora_salida ?? '', status];
  });
  return {
    kind: 'lista',
    columns: ['Fecha', 'Empresa histórica', 'RUN', 'Nombre', 'Entrada', 'Salida', 'Estado'],
    numeric: [false, false, false, false, false, false, false],
    rows,
    footer: null,
    total: rows.length,
    chart: null,
    summary: [
      { label: 'Registros', value: rows.length },
      { label: 'Jornadas finalizadas', value: counts[STATUS.FINALIZADA] },
      { label: 'En jornada', value: counts[STATUS.EN_JORNADA] },
      { label: 'Sin salida', value: counts[STATUS.SIN_SALIDA] }
    ]
  };
}

/** Valida los filtros del tipo de reporte. Devuelve errores por campo. */
export function validateFilters(id, f) {
  const report = getReport(id);
  const errors = {};
  if (!report) { errors.tipo = 'Seleccione un tipo de reporte.'; return errors; }
  if (report.filters.includes('trabajador') && !reportWorkers().some((w) => w.id_trabajador === Number(f.trabajador))) {
    errors.trabajador = 'Seleccione un trabajador.';
  }
  if (f.empresa && !listCompanies().some((c) => c.id_empresa === Number(f.empresa))) errors.empresa = 'No tiene acceso a esta empresa.';
  if (report.filters.includes('desde')) {
    if (!isISODate(f.desde)) errors.desde = 'Ingrese una fecha inicial válida.';
    if (!isISODate(f.hasta)) errors.hasta = 'Ingrese una fecha final válida.';
    if (!errors.desde && !errors.hasta && f.desde > f.hasta) errors.hasta = 'La fecha final no puede ser anterior a la fecha inicial.';
  }
  return errors;
}

export function generateReport(id, filters = {}) {
  const f = { empresa: '', estado: 'activos', ...filters };
  const errors = validateFilters(id, f);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const report = getReport(id);
  let result;
  switch (id) {
    case 'REP-01': result = matrix(f, 'estado_civil', 'estadoCivil', ESTADOS_CIVILES, 'Estado civil'); break;
    case 'REP-02': result = matrix(f, 'comuna', 'comuna', COMUNAS, 'Comuna'); break;
    case 'REP-03': result = totalByCompany(f); break;
    case 'REP-04': result = attendanceList(f, { requireWorker: true }); break;
    default: result = attendanceList(f, { requireWorker: false });
  }
  return { id, title: report.label, slug: report.slug, filters: f, ...result };
}

/** RN-24: exporta todas las filas del resultado (más la fila de totales), no solo la página visible. */
export function reportToCsvData(result) {
  return { headers: result.columns, rows: result.footer ? [...result.rows, result.footer] : result.rows };
}

export function csvFilename(result, today = todayISO()) {
  return `HoldingTripleA_${result.id}_${result.slug}_${today}.csv`;
}
