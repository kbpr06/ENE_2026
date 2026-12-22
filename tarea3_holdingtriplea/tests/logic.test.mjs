// Pruebas de la lógica de negocio de Holding Triple A (casos PF-01 a PF-10 del informe técnico).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetStorage } from './setup.mjs';

import { KEYS } from '../js/config.js';
import * as storage from '../js/core/storage.js';
import { isValidRun, computeDv, formatRun } from '../js/core/run.js';
import { csvCell, toCsv } from '../js/core/csv.js';
import { todayISO, addDays } from '../js/core/format.js';
import { ensureSeed } from '../js/services/seed.js';
import { login, logout, currentUser } from '../js/services/auth.js';
import { listWorkers, createWorker, updateWorker, filterWorkers } from '../js/services/workers.js';
import { registerEntry, registerExit, listAttendance, findRecord, workerHistory } from '../js/services/attendance.js';
import { computeIndicators } from '../js/services/dashboard.js';
import { generateReport, reportToCsvData, reportWorkers } from '../js/services/reports.js';
import { listCompanies } from '../js/services/companies.js';
import { createUser, updateUser, listUsers, filterUsers } from '../js/services/users.js';
import { ValidationError, RuleError } from '../js/services/errors.js';

const TODAY = todayISO();
const validRun = (body) => `${body}-${computeDv(body)}`;
const newWorker = (extra = {}) => ({
  run: validRun(30123456), nombres: 'Prueba', apellidos: 'Ficticia Demo', estado_civil: 'Soltero/a',
  comuna: 'Santiago', id_empresa: 1, activo: true, ...extra
});

beforeEach(async () => {
  resetStorage();
  storage.__resetForTests();
  await ensureSeed({ today: TODAY });
  await login('admin', 'Admin.Demo26');
});

test('Datos iniciales: 300 trabajadores activos, 100 por empresa y RUN válidos y únicos', () => {
  const workers = listWorkers();
  assert.equal(workers.length, 300);
  for (const id of [1, 2, 3]) assert.equal(workers.filter((w) => w.id_empresa === id && w.activo).length, 100);
  assert.ok(workers.every((w) => isValidRun(w.run)));
  assert.equal(new Set(workers.map((w) => w.run)).size, 300);
});

test('Panel: indicadores del día calculados desde las colecciones (138 / 114 / 48, 84 %)', () => {
  const all = computeIndicators({ empresa: 'todas' });
  assert.deepEqual([all.activos, all.enJornada, all.finalizada, all.sinRegistro, all.conEntradaPct], [300, 138, 114, 48, 84]);
  const austral = computeIndicators({ empresa: 1 });
  assert.deepEqual([austral.activos, austral.enJornada, austral.finalizada, austral.sinRegistro], [100, 46, 38, 16]);
  assert.equal(austral.porEmpresa.length, 1);
});

test('La inicialización no sobrescribe cambios existentes', async () => {
  createWorker(newWorker());
  const generated = await ensureSeed({ today: TODAY });
  assert.equal(generated, false);
  assert.equal(listWorkers().length, 301);
});

test('Datos dañados: se informa el error y no se reinicia silenciosamente', async () => {
  globalThis.localStorage.setItem(KEYS.workers, '{dañado');
  await assert.rejects(() => ensureSeed({ today: TODAY }), storage.StorageError);
  assert.equal(globalThis.localStorage.getItem(KEYS.workers), '{dañado');
});

test('PF-01 Acceso: usuario activo, clave errónea, cuenta inactiva y cierre de sesión', async () => {
  await assert.rejects(() => login('admin', 'incorrecta'), RuleError);
  await assert.rejects(() => login('demo_inactivo', 'Inactivo.Demo26'), /inactiva/);
  await assert.rejects(() => login('', ''), ValidationError);
  const user = await login('ADMIN', 'Admin.Demo26');
  assert.equal(user.username, 'admin');
  assert.equal(currentUser().id_usuario, user.id_usuario);
  logout();
  assert.equal(currentUser(), null);
});

test('PF-02 Trabajador: crear aumenta el indicador; desactivar lo reduce', () => {
  const w = createWorker(newWorker({ run: '30.123.456-' + computeDv(30123456) }));
  assert.equal(w.run, validRun(30123456));
  assert.equal(computeIndicators({ empresa: 1 }).activos, 101);
  assert.equal(computeIndicators({ empresa: 1 }).sinRegistro, 17);
  updateWorker(w.id_trabajador, { ...w, activo: false });
  assert.equal(computeIndicators({ empresa: 1 }).activos, 100);
});

test('PF-03 Unicidad: RUN duplicado o inválido y usuario repetido', async () => {
  const existing = listWorkers()[0];
  assert.throws(() => createWorker(newWorker({ run: existing.run })), (e) => e instanceof ValidationError && /Ya existe/.test(e.fields.run));
  assert.throws(() => createWorker(newWorker({ run: '12345678-0' })), (e) => /no es válido/.test(e.fields.run));
  assert.throws(() => createWorker(newWorker({ comuna: 'Inexistente', id_empresa: 9 })), (e) => Boolean(e.fields.comuna && e.fields.id_empresa));
  await assert.rejects(() => createUser({ nombre: 'Otra', username: 'Austral', clave: 'Clave.Demo1', perfil: 'administrador' }),
    (e) => /en uso/.test(e.fields.username));
});

test('PF-04 Filtros combinables y búsqueda por RUN o nombre', () => {
  const w = listWorkers()[10];
  assert.ok(filterWorkers({ q: formatRun(w.run) }).some((x) => x.id_trabajador === w.id_trabajador));
  assert.ok(filterWorkers({ q: w.apellidos.split(' ')[0].toUpperCase() }).some((x) => x.id_trabajador === w.id_trabajador));
  const combo = filterWorkers({ empresa: 2, comuna: 'Maipú', estadoCivil: 'Casado/a', estado: 'activos' });
  assert.ok(combo.every((x) => x.id_empresa === 2 && x.comuna === 'Maipú' && x.estado_civil === 'Casado/a' && x.activo));
});

test('PF-05 Asistencia: entrada y salida válidas actualizan estados e indicadores', () => {
  const w = createWorker(newWorker());
  registerEntry(w.id_trabajador, '08:30');
  assert.equal(computeIndicators({ empresa: 1 }).enJornada, 47);
  const rec = registerExit(w.id_trabajador, '17:45');
  assert.equal(rec.hora_salida, '17:45');
  const ind = computeIndicators({ empresa: 1 });
  assert.equal(ind.enJornada, 46);
  assert.equal(ind.finalizada, 39);
});

test('PF-05 Traslado: la asistencia conserva la empresa histórica', () => {
  const w = createWorker(newWorker());
  registerEntry(w.id_trabajador, '08:00', { fecha: addDays(TODAY, -1) });
  updateWorker(w.id_trabajador, { ...w, id_empresa: 3 });
  assert.equal(findRecord(w.id_trabajador, addDays(TODAY, -1)).id_empresa, 1);
  registerEntry(w.id_trabajador, '08:10');
  assert.equal(findRecord(w.id_trabajador, TODAY).id_empresa, 3);
  const rep = generateReport('REP-05', { empresa: 1, desde: addDays(TODAY, -1), hasta: addDays(TODAY, -1) });
  assert.ok(rep.rows.some((r) => r[3] === 'Prueba Ficticia Demo' && r[1] === 'Austral Corp'));
});

test('PF-06 Errores: salida sin entrada, salida anterior, dobles registros e inactivos', () => {
  const w = createWorker(newWorker());
  assert.throws(() => registerExit(w.id_trabajador, '17:00'), /no existe una entrada/);
  assert.throws(() => registerEntry(w.id_trabajador, '25:00'), /hora válida/);
  registerEntry(w.id_trabajador, '09:00');
  assert.throws(() => registerEntry(w.id_trabajador, '09:30'), /ya registra una entrada/);
  assert.throws(() => registerExit(w.id_trabajador, '09:00'), /posterior/);
  assert.throws(() => registerExit(w.id_trabajador, '08:59'), /posterior/);
  registerExit(w.id_trabajador, '18:00');
  assert.throws(() => registerExit(w.id_trabajador, '19:00'), /ya registra una salida/);
  const inactive = updateWorker(w.id_trabajador, { ...w, run: w.run, activo: false });
  assert.throws(() => registerEntry(inactive.id_trabajador, '08:00', { fecha: addDays(TODAY, 1) }), /inactivo/);
});

test('PF-07 Reportes: cinco informes, totales y rango de fechas inclusivo', () => {
  const r1 = generateReport('REP-01', {});
  assert.deepEqual(r1.footer.slice(1), [100, 100, 100, 300]);
  const r2 = generateReport('REP-02', { empresa: 2 });
  assert.equal(r2.total, 100);
  assert.equal(r2.columns.length, 3);
  const r3 = generateReport('REP-03', { estado: 'inactivos' });
  assert.equal(r3.total, 0);
  const w = listWorkers()[0];
  const r4 = generateReport('REP-04', { trabajador: w.id_trabajador, desde: TODAY, hasta: TODAY });
  assert.equal(r4.total, listAttendance().filter((a) => a.id_trabajador === w.id_trabajador && a.fecha === TODAY).length);
  const day = addDays(TODAY, -3);
  const r5 = generateReport('REP-05', { empresa: '', desde: day, hasta: day });
  assert.equal(r5.total, listAttendance().filter((a) => a.fecha === day).length);
  assert.throws(() => generateReport('REP-05', { desde: TODAY, hasta: addDays(TODAY, -1) }), (e) => /anterior/.test(e.fields.hasta));
  assert.throws(() => generateReport('REP-04', { desde: TODAY, hasta: TODAY }), (e) => Boolean(e.fields.trabajador));
});

test('PF-08 CSV: todas las filas filtradas, separador punto y coma y protección de fórmulas', () => {
  const rep = generateReport('REP-05', { empresa: 3, desde: addDays(TODAY, -30), hasta: TODAY });
  const data = reportToCsvData(rep);
  assert.equal(data.rows.length, rep.total);
  assert.ok(rep.total > 15, 'el conjunto supera una página');
  const csv = toCsv(data.headers, data.rows);
  assert.equal(csv.split('\r\n').length, rep.total + 1);
  assert.ok(csv.startsWith('Fecha;Empresa histórica;RUN'));
  assert.equal(csvCell('=SUMA(A1)'), "'=SUMA(A1)");
  assert.equal(csvCell('a;b "c"'), '"a;b ""c"""');
  const matrix = reportToCsvData(generateReport('REP-01', {}));
  assert.equal(matrix.rows.at(-1)[0], 'Total');
});

test('PF-09 Usuarios: crear, editar, desactivar y protecciones', async () => {
  const admin = await login('admin', 'Admin.Demo26');
  await assert.rejects(() => createUser({ nombre: 'Sin empresa', username: 'enc1', clave: 'Clave.Demo1', perfil: 'encargado' }),
    (e) => Boolean(e.fields.id_empresa));
  const u = await createUser({ nombre: 'Nuevo Encargado', username: 'Nuevo.Enc', clave: 'Clave.Demo1', perfil: 'encargado', id_empresa: 2 });
  assert.equal(u.username, 'nuevo.enc');
  const before = u.credencial_demo;
  const edited = await updateUser(u.id_usuario, { ...u, nombre: 'Encargado Editado', clave: '' });
  assert.equal(edited.credencial_demo, before, 'conserva la clave si no se reemplaza');
  await updateUser(u.id_usuario, { ...edited, activo: false });
  await assert.rejects(() => login('nuevo.enc', 'Clave.Demo1'), /inactiva/);
  await assert.rejects(() => updateUser(admin.id_usuario, { ...admin, activo: false }), /inició sesión/);
  await assert.rejects(() => updateUser(admin.id_usuario, { ...admin, perfil: 'encargado', id_empresa: 1 }), /último administrador/);
  assert.equal(filterUsers({ estado: 'inactivos' }).length, 2);
  assert.equal(listUsers().length, 6);
});

test('PF-10 Capacidad: 500 trabajadores con filtros y paginación', () => {
  for (let i = 0; i < 200; i++) {
    createWorker(newWorker({ run: validRun(40000000 + i), nombres: 'Carga', apellidos: `Prueba Volumen`, id_empresa: (i % 3) + 1 }));
  }
  assert.equal(listWorkers().length, 500);
  const res = filterWorkers({ q: 'carga', estado: 'activos' });
  assert.equal(res.length, 200);
  assert.equal(res.slice(190, 200).length, 10);
  assert.equal(computeIndicators({}).activos, 500);
});

/* ---------- Alcance por perfil y empresa (RN-10, RN-20 a RN-24) ---------- */
const MANAGERS = [['austral', 'Austral.Demo26', 1, 'Austral Corp'], ['american', 'American.Demo26', 2, 'American Tur'], ['astral', 'Astral.Demo26', 3, 'Astral Trip']];
const RANGE = { desde: addDays(TODAY, -30), hasta: TODAY };

for (const [username, clave, id, nombre] of MANAGERS) {
  test(`Alcance de ${username}: panel, trabajadores, asistencia, reportes y CSV solo de ${nombre}`, async () => {
    const other = (id % 3) + 1;
    const foreign = listWorkers().find((w) => w.id_empresa === other);
    await login(username, clave);
    assert.deepEqual(listCompanies().map((c) => c.nombre), [nombre]);
    const ind = computeIndicators();
    assert.deepEqual([ind.activos, ind.enJornada, ind.finalizada, ind.sinRegistro, ind.conEntradaPct], [100, 46, 38, 16, 84]);
    assert.deepEqual(ind.porEmpresa.map((c) => c.nombre), [nombre]);
    assert.equal(computeIndicators({ empresa: other }).activos, 0);
    assert.equal(filterWorkers({}).length, 100);
    assert.equal(filterWorkers({ empresa: other }).length, 0);
    assert.ok(listAttendance().length > 0 && listAttendance().every((r) => r.id_empresa === id));
    assert.equal(workerHistory(foreign.id_trabajador).length, 0);
    for (const rep of ['REP-01', 'REP-02']) {
      const r = generateReport(rep, {});
      assert.equal(r.total, 100);
      assert.deepEqual(r.columns.slice(1), [nombre, 'Total']);
    }
    assert.deepEqual(generateReport('REP-03', {}).rows, [[nombre, 100]]);
    const csv = reportToCsvData(generateReport('REP-05', RANGE));
    assert.equal(csv.rows.length, listAttendance().length);
    assert.ok(csv.rows.every((r) => r[1] === nombre));
    for (const rep of ['REP-01', 'REP-02', 'REP-03', 'REP-05']) {
      assert.throws(() => generateReport(rep, { ...RANGE, empresa: other }), (e) => Boolean(e.fields.empresa));
    }
    assert.throws(() => generateReport('REP-04', { ...RANGE, trabajador: foreign.id_trabajador }), (e) => Boolean(e.fields.trabajador));
    assert.ok(listUsers().every((u) => u.perfil === 'encargado' && u.id_empresa === id));
  });
}

test('Alcance: el encargado crea en su empresa y no opera sobre otras', async () => {
  const foreign = listWorkers().find((w) => w.id_empresa === 1);
  const admin = listUsers().find((u) => u.username === 'admin');
  const austral = listUsers().find((u) => u.username === 'austral');
  await login('american', 'American.Demo26');
  const { id_empresa, ...noCompany } = newWorker();
  const w = createWorker(noCompany);
  assert.equal(w.id_empresa, 2);
  assert.throws(() => createWorker(newWorker({ run: validRun(30123457), id_empresa: 1 })), (e) => Boolean(e.fields.id_empresa));
  assert.throws(() => createWorker({ ...noCompany, run: foreign.run }), (e) => /Ya existe/.test(e.fields.run), 'RUN único en todo el holding');
  assert.throws(() => updateWorker(w.id_trabajador, { ...w, id_empresa: 3 }), (e) => Boolean(e.fields.id_empresa));
  assert.throws(() => updateWorker(foreign.id_trabajador, { ...foreign, id_empresa: 2 }), /no pertenece/);
  assert.throws(() => registerEntry(foreign.id_trabajador, '08:00'), /no pertenece/);
  assert.throws(() => registerExit(foreign.id_trabajador, '23:59'), /no pertenece/);

  const account = { nombre: 'Encargado Dos', username: 'american2', clave: 'Clave.Demo1' };
  const u = await createUser(account);
  assert.deepEqual([u.perfil, u.id_empresa], ['encargado', 2]);
  await assert.rejects(() => createUser({ ...account, username: 'x-admin', perfil: 'administrador' }), (e) => Boolean(e.fields.perfil));
  await assert.rejects(() => createUser({ ...account, username: 'x-otra', id_empresa: 1 }), (e) => Boolean(e.fields.id_empresa));
  await assert.rejects(() => createUser({ ...account, username: 'austral' }), (e) => /en uso/.test(e.fields.username));
  await assert.rejects(() => updateUser(u.id_usuario, { ...u, perfil: 'administrador' }), (e) => Boolean(e.fields.perfil));
  await assert.rejects(() => updateUser(austral.id_usuario, { ...austral, activo: false }), /no pertenece/);
  await assert.rejects(() => updateUser(admin.id_usuario, { ...admin, activo: false }), /no pertenece/);

  await login('admin', 'Admin.Demo26');
  assert.equal(listWorkers().length, 301, 'guardar desde un encargado conserva las demás empresas');
  assert.equal(listUsers().length, 6);
});

test('Alcance: el traslado mantiene cada registro en su empresa histórica', async () => {
  const w = createWorker(newWorker());
  const total = listAttendance().length;
  registerEntry(w.id_trabajador, '08:00');
  updateWorker(w.id_trabajador, { ...w, id_empresa: 3 });
  assert.equal(computeIndicators({ empresa: 3 }).sinRegistro, 17, 'el registro de la empresa anterior no cuenta en la nueva');
  await login('astral', 'Astral.Demo26');
  assert.ok(filterWorkers({}).some((x) => x.id_trabajador === w.id_trabajador));
  assert.equal(workerHistory(w.id_trabajador).length, 0);
  assert.throws(() => registerEntry(w.id_trabajador, '09:00'), /empresa anterior/);
  assert.throws(() => registerExit(w.id_trabajador, '18:00'), /empresa anterior/);
  await login('austral', 'Austral.Demo26');
  assert.equal(filterWorkers({}).some((x) => x.id_trabajador === w.id_trabajador), false);
  assert.ok(reportWorkers().some((x) => x.id_trabajador === w.id_trabajador));
  const rep = generateReport('REP-04', { ...RANGE, trabajador: w.id_trabajador });
  assert.deepEqual(rep.rows.map((r) => [r[1], r[3]]), [['Austral Corp', 'Prueba Ficticia Demo']]);
  await login('admin', 'Admin.Demo26');
  assert.equal(listAttendance().length, total + 1);
  assert.equal(registerExit(w.id_trabajador, '18:00').id_empresa, 1);
});

test('Alcance: sin sesión no se entregan datos ni se permiten cambios', async () => {
  logout();
  assert.equal(listWorkers().length + listAttendance().length + listUsers().length + listCompanies().length, 0);
  assert.throws(() => createWorker(newWorker()), ValidationError);
  await assert.rejects(() => createUser({ nombre: 'Nadie', username: 'nadie', clave: 'Clave.Demo1', perfil: 'administrador' }), ValidationError);
});
