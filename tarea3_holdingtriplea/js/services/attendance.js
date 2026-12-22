// Registro manual de asistencia (RF-04) y derivación de estados (RN-11 a RN-18).
import { KEYS } from '../config.js';
import { loadList, save, nextId } from '../core/storage.js';
import { todayISO, isHM } from '../core/format.js';
import { listWorkers } from './workers.js';
import { onlyInScope, inScope } from './scope.js';
import { RuleError } from './errors.js';

export const STATUS = Object.freeze({
  EN_JORNADA: 'En jornada',
  FINALIZADA: 'Jornada finalizada',
  SIN_REGISTRO: 'Sin registro de entrada',
  SIN_SALIDA: 'Sin salida'
});

const allAttendance = () => loadList(KEYS.attendance);

/** Registros cuya empresa histórica está dentro del alcance de la sesión (RN-06, RN-10). */
export function listAttendance() { return onlyInScope(allAttendance()); }

/** Índice trabajador|fecha → registro, para consultas rápidas sobre miles de registros. */
export function indexByWorkerDate(rows = listAttendance()) {
  const map = new Map();
  rows.forEach((r) => map.set(`${r.id_trabajador}|${r.fecha}`, r));
  return map;
}

/** Registro del trabajador en la fecha, solo si corresponde a su empresa vigente (panel y listado). */
export function currentRecord(index, worker, fecha) {
  const record = index.get(`${worker.id_trabajador}|${fecha}`);
  return record?.id_empresa === worker.id_empresa ? record : undefined;
}

export function findRecord(workerId, fecha = todayISO(), rows = listAttendance()) {
  return rows.find((r) => r.id_trabajador === Number(workerId) && r.fecha === fecha) ?? null;
}

/** RN-18: estado del día actual a partir de las horas registradas. */
export function dailyStatus(record) {
  if (!record || !record.hora_entrada) return STATUS.SIN_REGISTRO;
  return record.hora_salida ? STATUS.FINALIZADA : STATUS.EN_JORNADA;
}

/** Estado de un registro histórico: una jornada pasada con entrada y sin salida se presenta como Sin salida. */
export function recordStatus(record, today = todayISO()) {
  if (record.hora_salida) return STATUS.FINALIZADA;
  return record.fecha < today ? STATUS.SIN_SALIDA : STATUS.EN_JORNADA;
}

function activeWorker(workerId) {
  const worker = listWorkers().find((w) => w.id_trabajador === Number(workerId));
  if (!worker) throw new RuleError('El trabajador no existe o no pertenece a su empresa.');
  if (!worker.activo) throw new RuleError('No es posible registrar asistencia de un trabajador inactivo.');
  return worker;
}

const TRANSFERRED = 'El trabajador ya registra asistencia en esta fecha en su empresa anterior. Solicite la gestión al administrador.';

/** RN-11, RN-12, RN-13 y RN-15: una entrada por día; la empresa se guarda al momento de la entrada. */
export function registerEntry(workerId, hora, { fecha = todayISO() } = {}) {
  const worker = activeWorker(workerId);
  if (!isHM(hora)) throw new RuleError('Ingrese una hora válida en formato HH:mm.');
  const rows = allAttendance();
  const existing = findRecord(worker.id_trabajador, fecha, rows);
  if (existing) throw new RuleError(inScope(existing.id_empresa) ? 'El trabajador ya registra una entrada en esta fecha.' : TRANSFERRED);
  const record = {
    id_asistencia: nextId(rows, 'id_asistencia'),
    id_trabajador: worker.id_trabajador,
    id_empresa: worker.id_empresa,
    fecha,
    hora_entrada: hora,
    hora_salida: null
  };
  rows.push(record);
  save(KEYS.attendance, rows);
  return record;
}

/** RN-14 y RN-15: la salida exige una entrada existente, sin salida previa y con hora posterior. */
export function registerExit(workerId, hora, { fecha = todayISO() } = {}) {
  const worker = activeWorker(workerId);
  if (!isHM(hora)) throw new RuleError('Ingrese una hora válida en formato HH:mm.');
  const rows = allAttendance();
  const record = findRecord(worker.id_trabajador, fecha, rows);
  if (!record) throw new RuleError('No es posible registrar la salida: no existe una entrada en esta fecha.');
  if (!inScope(record.id_empresa)) throw new RuleError(TRANSFERRED);
  if (record.hora_salida) throw new RuleError('El trabajador ya registra una salida en esta fecha.');
  if (hora <= record.hora_entrada) throw new RuleError(`La hora de salida debe ser posterior a la entrada (${record.hora_entrada}).`);
  record.hora_salida = hora;
  save(KEYS.attendance, rows);
  return record;
}

/** Historial autorizado del trabajador, del más reciente al más antiguo (RN-16). */
export function workerHistory(workerId, rows = listAttendance()) {
  return rows
    .filter((r) => r.id_trabajador === Number(workerId))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}
