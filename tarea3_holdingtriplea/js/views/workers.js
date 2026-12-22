// HT-03 · Trabajadores: búsqueda, filtros, fichas, registro manual de asistencia e historial (RF-03, RF-04).
import { PAGE_SIZE } from '../config.js';
import { $, icon, refreshIcons, options, readForm, showErrors, toast, announce, debounce } from '../core/dom.js';
import { escapeHtml, todayISO, formatLongDate, formatDate, nowHM } from '../core/format.js';
import { formatRun, isValidRun } from '../core/run.js';
import { ESTADOS_CIVILES, COMUNAS } from '../data/catalogs.js';
import { listCompanies, companyName } from '../services/companies.js';
import { scopeCompanyId, sessionKey } from '../services/scope.js';
import { filterWorkers, getWorker, createWorker, updateWorker, fullName } from '../services/workers.js';
import {
  listAttendance, indexByWorkerDate, currentRecord, dailyStatus, recordStatus, findRecord, registerEntry, registerExit, workerHistory, STATUS
} from '../services/attendance.js';
import { ValidationError, RuleError } from '../services/errors.js';
import { openModal } from '../components/modal.js';
import { paginationHtml, pageSlice } from '../components/pagination.js';
import { badge } from '../components/status.js';

// Selección contextual: los filtros se conservan al volver a la vista durante la sesión de la página.
const initialState = () => ({ q: '', empresa: '', comuna: '', estadoCivil: '', estado: 'todos', page: 1 });
let state = initialState();
let stateFor = ''; // Sesión a la que pertenecen los filtros: al cambiar de cuenta se reinician.

const opt = (arr) => arr.map((v) => ({ value: v, label: v }));

export default function renderWorkers(main) {
  document.title = 'Trabajadores · Holding Triple A';
  if (stateFor !== sessionKey()) { state = initialState(); stateFor = sessionKey(); }
  const isAdmin = scopeCompanyId() === null;
  const companies = listCompanies();
  const companyOpts = companies.map((c) => ({ value: c.id_empresa, label: c.nombre }));

  main.innerHTML = `
    <header class="page-header">
      <div><h1>Trabajadores</h1><p class="page-sub">Fichas del personal y registro manual de entradas y salidas.</p></div>
      <button type="button" class="btn btn--primary" data-action="new">${icon('user-plus')}<span>Nuevo trabajador</span></button>
    </header>

    <section class="card filters" aria-label="Búsqueda y filtros">
      <div class="filters__grid filters__grid--workers${isAdmin ? '' : ' filters__grid--fixed'}">
        <div class="field field--search">
          <label for="w-q">Buscar</label>
          <div class="input-icon">${icon('search')}<input id="w-q" type="search" placeholder="Nombre o RUN" value="${escapeHtml(state.q)}" autocomplete="off"></div>
        </div>
        ${isAdmin ? `<div class="field"><label for="w-empresa">Empresa</label>
          <select id="w-empresa" data-filter="empresa">${options([{ value: '', label: 'Todas' }, ...companyOpts], state.empresa)}</select></div>` : ''}
        <div class="field"><label for="w-civil">Estado civil</label>
          <select id="w-civil" data-filter="estadoCivil">${options([{ value: '', label: 'Todos' }, ...opt(ESTADOS_CIVILES)], state.estadoCivil)}</select></div>
        <div class="field"><label for="w-comuna">Comuna</label>
          <select id="w-comuna" data-filter="comuna">${options([{ value: '', label: 'Todas' }, ...opt(COMUNAS)], state.comuna)}</select></div>
        <div class="field"><label for="w-estado">Estado laboral</label>
          <select id="w-estado" data-filter="estado">${options([{ value: 'todos', label: 'Todos' }, { value: 'activos', label: 'Activos' }, { value: 'inactivos', label: 'Inactivos' }], state.estado)}</select></div>
        <div class="filters__actions">
          <button type="button" class="btn btn--ghost" data-action="clear">${icon('filter-x')}<span>Limpiar</span></button>
        </div>
      </div>
    </section>

    <section class="card card--flush" aria-labelledby="w-table-title">
      <h2 id="w-table-title" class="sr-only">Listado de trabajadores</h2>
      <div id="w-results"></div>
    </section>`;

  const results = $('#w-results', main);

  const draw = () => {
    const rows = filterWorkers(state);
    const { items, current } = pageSlice(rows, state.page, PAGE_SIZE);
    state.page = current;
    const today = todayISO();
    const index = indexByWorkerDate(listAttendance().filter((r) => r.fecha === today));
    if (!rows.length) {
      results.innerHTML = `<div class="empty">${icon('search-x')}<p><strong>Sin coincidencias.</strong> Ajuste la búsqueda o limpie los filtros.</p></div>`;
      refreshIcons();
      return;
    }
    results.innerHTML = `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Tabla de trabajadores">
        <table class="table">
          <thead><tr><th scope="col">RUN</th><th scope="col">Nombre</th><th scope="col">Empresa</th>
            <th scope="col">Asistencia de hoy</th><th scope="col" class="col-actions">Acciones</th></tr></thead>
          <tbody>
            ${items.map((w) => {
              const rec = currentRecord(index, w, today);
              const status = dailyStatus(rec);
              const extra = status === STATUS.EN_JORNADA ? `desde ${rec.hora_entrada}` : status === STATUS.FINALIZADA ? `${rec.hora_entrada}–${rec.hora_salida}` : '';
              return `<tr${w.activo ? '' : ' class="is-inactive"'}>
                <td class="mono">${formatRun(w.run)}</td>
                <td><span class="cell-main">${escapeHtml(fullName(w))}</span>
                  <span class="cell-sub">${escapeHtml(w.comuna)} · ${escapeHtml(w.estado_civil)}</span></td>
                <td>${escapeHtml(companyName(w.id_empresa, companies))}</td>
                <td>${w.activo ? `${badge(status)}${extra ? `<span class="cell-sub mono">${extra} h</span>` : ''}` : badge('Inactivo')}</td>
                <td class="col-actions"><div class="row-actions">
                  <button type="button" class="btn btn--ghost btn--sm" data-action="edit" data-id="${w.id_trabajador}"
                    aria-label="Editar ficha de ${escapeHtml(fullName(w))}" title="Editar ficha">${icon('pencil')}<span>Editar</span></button>
                  <button type="button" class="btn btn--ghost btn--sm" data-action="attendance" data-id="${w.id_trabajador}"
                    aria-label="Registrar asistencia de ${escapeHtml(fullName(w))}" ${w.activo ? 'title="Registrar entrada o salida"' : 'disabled title="Trabajador inactivo: no registra asistencia"'}>${icon('clock')}<span>Asistencia</span></button>
                  <button type="button" class="btn btn--ghost btn--sm" data-action="history" data-id="${w.id_trabajador}"
                    aria-label="Ver historial de ${escapeHtml(fullName(w))}" title="Historial de asistencia">${icon('history')}<span>Historial</span></button>
                </div></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      ${paginationHtml({ total: rows.length, page: current, size: PAGE_SIZE, label: 'trabajadores' })}`;
    refreshIcons();
  };

  const applyFilter = () => { state.page = 1; draw(); announce(`${filterWorkers(state).length} trabajadores encontrados.`); };

  $('#w-q', main).addEventListener('input', debounce((e) => { state.q = e.target.value; applyFilter(); }, 220));
  main.querySelectorAll('[data-filter]').forEach((sel) => sel.addEventListener('change', (e) => {
    state[e.target.dataset.filter] = e.target.value;
    applyFilter();
  }));

  main.addEventListener('click', (e) => {
    const pageBtn = e.target.closest('[data-page]');
    if (pageBtn && results.contains(pageBtn)) {
      state.page = Number(pageBtn.dataset.page);
      draw();
      $('.table-wrap', results)?.focus();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    switch (btn.dataset.action) {
      case 'new': openWorkerForm(null, draw); break;
      case 'edit': openWorkerForm(getWorker(id), draw); break;
      case 'attendance': openAttendance(getWorker(id), draw); break;
      case 'history': openHistory(getWorker(id)); break;
      case 'clear':
        Object.assign(state, initialState());
        $('#w-q', main).value = '';
        main.querySelectorAll('[data-filter]').forEach((s) => { s.value = state[s.dataset.filter]; });
        applyFilter();
        break;
      default:
    }
  });

  draw();
}

/* ---------- Ficha del trabajador (crear / editar) ---------- */

function field(name, label, control, hint = '') {
  return `<div class="field">
    <label for="f-${name}">${label}</label>
    ${control}
    ${hint ? `<p class="field__hint" id="hint-${name}">${hint}</p>` : ''}
    <p class="field__error" id="err-${name}" data-error-for="${name}" hidden></p>
  </div>`;
}

function openWorkerForm(worker, onSaved) {
  const editing = Boolean(worker);
  const w = worker ?? { run: '', nombres: '', apellidos: '', estado_civil: '', comuna: '', id_empresa: '', activo: true };
  const isAdmin = scopeCompanyId() === null;
  const companies = listCompanies().map((c) => ({ value: c.id_empresa, label: c.nombre }));
  const desc = (n, hint = false) => `aria-describedby="${hint ? `hint-${n} ` : ''}err-${n}"`;
  const { el, close } = openModal({
    title: editing ? 'Editar trabajador' : 'Nuevo trabajador',
    subtitle: editing ? `${fullName(w)} · ${formatRun(w.run)}` : 'Todos los campos son obligatorios.',
    content: `
      <form id="worker-form" class="form" novalidate>
        <div class="form-grid">
          ${field('run', 'RUN', `<input id="f-run" name="run" type="text" inputmode="text" autocomplete="off" maxlength="12"
            value="${escapeHtml(editing ? formatRun(w.run) : '')}" placeholder="12.345.678-5" ${desc('run', true)} required>`, 'Con dígito verificador. Debe ser único en el holding.')}
          ${field('id_empresa', 'Empresa', `<select id="f-id_empresa" name="id_empresa" ${desc('id_empresa', editing || !isAdmin)} ${isAdmin ? 'required' : 'disabled'}>
            ${options(isAdmin ? [{ value: '', label: 'Seleccione…' }, ...companies] : companies, w.id_empresa)}</select>`,
            !isAdmin ? 'Asignada automáticamente según su cuenta.' : editing ? 'Si cambia la empresa, las asistencias ya registradas conservan su empresa histórica.' : '')}
          ${field('nombres', 'Nombres', `<input id="f-nombres" name="nombres" type="text" autocomplete="off" maxlength="60" value="${escapeHtml(w.nombres)}" ${desc('nombres')} required>`)}
          ${field('apellidos', 'Apellidos', `<input id="f-apellidos" name="apellidos" type="text" autocomplete="off" maxlength="60" value="${escapeHtml(w.apellidos)}" ${desc('apellidos')} required>`)}
          ${field('estado_civil', 'Estado civil', `<select id="f-estado_civil" name="estado_civil" ${desc('estado_civil')} required>
            ${options([{ value: '', label: 'Seleccione…' }, ...opt(ESTADOS_CIVILES)], w.estado_civil)}</select>`)}
          ${field('comuna', 'Comuna', `<select id="f-comuna" name="comuna" ${desc('comuna')} required>
            ${options([{ value: '', label: 'Seleccione…' }, ...opt(COMUNAS)], w.comuna)}</select>`)}
        </div>
        <label class="switch">
          <input type="checkbox" name="activo" ${w.activo ? 'checked' : ''}>
          <span class="switch__track" aria-hidden="true"></span>
          <span><strong>Trabajador activo</strong><small>Los inactivos conservan su historial y no pueden registrar asistencia.</small></span>
        </label>
        <p class="form-alert" role="alert" tabindex="-1" hidden></p>
        <div class="form-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="submit" class="btn btn--primary">${icon('save')}<span>${editing ? 'Guardar cambios' : 'Registrar trabajador'}</span></button>
        </div>
      </form>`
  });
  refreshIcons();
  const form = $('#worker-form', el);
  const run = form.elements.run;
  run.addEventListener('blur', () => { if (isValidRun(run.value)) run.value = formatRun(run.value); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const data = readForm(form);
      const saved = editing ? updateWorker(w.id_trabajador, data) : createWorker(data);
      close();
      toast(editing ? `Ficha de ${fullName(saved)} actualizada.` : `${fullName(saved)} fue registrado en ${companyName(saved.id_empresa)}.`);
      onSaved();
    } catch (err) {
      if (err instanceof ValidationError) showErrors(form, err.fields, err.fields && Object.keys(err.fields).length ? '' : err.message);
      else throw err;
    }
  });
}

/* ---------- Registro manual de asistencia ---------- */

function openAttendance(worker, onSaved) {
  const today = todayISO();
  const rec = findRecord(worker.id_trabajador, today);
  const status = dailyStatus(rec);
  const canEntry = !rec;
  const canExit = Boolean(rec && !rec.hora_salida);
  const { el, close } = openModal({
    title: 'Registrar asistencia',
    content: `
      <form id="att-form" class="form" novalidate>
        <dl class="summary-list">
          <div><dt>Trabajador</dt><dd>${escapeHtml(fullName(worker))}</dd></div>
          <div><dt>RUN</dt><dd class="mono">${formatRun(worker.run)}</dd></div>
          <div><dt>Empresa</dt><dd>${escapeHtml(companyName(worker.id_empresa))}</dd></div>
          <div><dt>Fecha</dt><dd>${formatLongDate(today)} <small class="muted">(asignada automáticamente)</small></dd></div>
          <div><dt>Estado actual</dt><dd>${badge(status, rec ? (rec.hora_salida ? `${rec.hora_entrada}–${rec.hora_salida}` : `desde ${rec.hora_entrada}`) : '')}</dd></div>
        </dl>
        ${!canEntry && !canExit ? `<p class="notice notice--info">${icon('info')}<span>La jornada de hoy ya registra entrada y salida. No se permiten registros duplicados.</span></p>` : ''}
        <fieldset class="segmented" ${!canEntry && !canExit ? 'disabled' : ''}>
          <legend>Tipo de registro</legend>
          <label class="segmented__opt"><input type="radio" name="tipo" value="entrada" ${canEntry ? 'checked' : 'disabled'}>
            <span>${icon('log-in')}Entrada</span></label>
          <label class="segmented__opt"><input type="radio" name="tipo" value="salida" ${canExit ? 'checked' : 'disabled'}>
            <span>${icon('log-out')}Salida</span></label>
        </fieldset>
        <p class="field__hint">${canEntry ? 'Aún no registra entrada hoy: corresponde registrar la entrada.' : canExit ? `Entrada registrada a las ${rec.hora_entrada}${rec.id_empresa === worker.id_empresa ? '' : ` en ${escapeHtml(companyName(rec.id_empresa))}`}. La salida debe ser posterior.` : ''}</p>
        <div class="field field--narrow">
          <label for="att-hora">Hora (HH:mm)</label>
          <input id="att-hora" name="hora" type="time" value="${nowHM()}" required aria-describedby="err-hora" ${!canEntry && !canExit ? 'disabled' : ''}>
          <p class="field__error" id="err-hora" data-error-for="hora" hidden></p>
        </div>
        <p class="form-alert" role="alert" tabindex="-1" hidden></p>
        <div class="form-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="submit" class="btn btn--primary" ${!canEntry && !canExit ? 'disabled' : ''}>${icon('check')}<span>Guardar registro</span></button>
        </div>
      </form>`
  });
  refreshIcons();
  const form = $('#att-form', el);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { tipo, hora } = readForm(form);
    if (!hora) { showErrors(form, { hora: 'Ingrese la hora del registro.' }); return; }
    try {
      if (tipo === 'salida') registerExit(worker.id_trabajador, hora);
      else registerEntry(worker.id_trabajador, hora);
      close();
      toast(`${tipo === 'salida' ? 'Salida' : 'Entrada'} de ${fullName(worker)} registrada a las ${hora}. Indicadores actualizados.`);
      onSaved();
    } catch (err) {
      if (err instanceof RuleError) showErrors(form, {}, err.message);
      else throw err;
    }
  });
}

/* ---------- Historial ---------- */

function openHistory(worker) {
  const rows = workerHistory(worker.id_trabajador);
  const companies = listCompanies();
  const today = todayISO();
  let page = 1;
  const { el } = openModal({
    title: 'Historial de asistencia',
    subtitle: `${fullName(worker)} · ${formatRun(worker.run)} · ${companyName(worker.id_empresa, companies)}${worker.activo ? '' : ' · Inactivo'}`,
    size: 'lg',
    content: '<div id="hist-body"></div><div class="form-actions"><button type="button" class="btn btn--ghost" data-close>Cerrar</button></div>'
  });
  const body = $('#hist-body', el);
  const draw = () => {
    if (!rows.length) { body.innerHTML = '<p class="empty">El trabajador no registra asistencias.</p>'; return; }
    const { items, current } = pageSlice(rows, page, PAGE_SIZE);
    page = current;
    body.innerHTML = `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Historial de asistencia">
        <table class="table table--compact">
          <thead><tr><th scope="col">Fecha</th><th scope="col">Empresa histórica</th><th scope="col">Entrada</th><th scope="col">Salida</th><th scope="col">Estado</th></tr></thead>
          <tbody>${items.map((r) => `<tr><td>${formatDate(r.fecha)}</td><td>${escapeHtml(companyName(r.id_empresa, companies))}</td>
            <td class="mono">${r.hora_entrada}</td><td class="mono">${r.hora_salida ?? '—'}</td><td>${badge(recordStatus(r, today))}</td></tr>`).join('')}</tbody>
        </table>
      </div>
      ${paginationHtml({ total: rows.length, page, size: PAGE_SIZE, label: 'registros' })}`;
    refreshIcons();
  };
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (b) { page = Number(b.dataset.page); draw(); }
  });
  draw();
}
