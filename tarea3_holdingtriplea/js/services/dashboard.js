// Indicadores del panel general (RF-05, RN-17 a RN-20).
// Se agrupa por la empresa vigente de los trabajadores activos; el estado diario se obtiene de los registros de esa empresa.
import { todayISO } from '../core/format.js';
import { listWorkers } from './workers.js';
import { listAttendance, indexByWorkerDate, currentRecord, dailyStatus, STATUS } from './attendance.js';
import { listCompanies } from './companies.js';

function tally(workers, index, fecha) {
  const t = { activos: workers.length, enJornada: 0, finalizada: 0, sinRegistro: 0 };
  for (const w of workers) {
    const s = dailyStatus(currentRecord(index, w, fecha));
    if (s === STATUS.EN_JORNADA) t.enJornada++;
    else if (s === STATUS.FINALIZADA) t.finalizada++;
    else t.sinRegistro++;
  }
  // Con entrada (%) = (En jornada + Jornada finalizada) / Dotación activa × 100; 0 % si no hay activos.
  t.conEntrada = t.enJornada + t.finalizada;
  t.conEntradaPct = t.activos ? Math.round((t.conEntrada / t.activos) * 100) : 0;
  return t;
}

/** empresa: 'todas' (las autorizadas para la sesión) o id_empresa. */
export function computeIndicators({ empresa = 'todas', fecha = todayISO() } = {}) {
  const companies = listCompanies();
  const index = indexByWorkerDate(listAttendance());
  const active = listWorkers().filter((w) => w.activo);
  const selected = empresa === 'todas' ? companies : companies.filter((c) => c.id_empresa === Number(empresa));
  const scoped = active.filter((w) => selected.some((c) => c.id_empresa === w.id_empresa));
  return {
    fecha,
    ...tally(scoped, index, fecha),
    porEmpresa: selected.map((c) => ({
      id_empresa: c.id_empresa,
      nombre: c.nombre,
      ...tally(scoped.filter((w) => w.id_empresa === c.id_empresa), index, fecha)
    }))
  };
}
