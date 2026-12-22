// HT-04 · Reportes: cinco consultas, filtros dinámicos, gráfico, tabla paginada y exportación CSV (RF-06, RF-07).
import { REPORT_PAGE_SIZE } from '../config.js';
import { $, icon, refreshIcons, options, readForm, showErrors, clearErrors, toast, announce, setBusy } from '../core/dom.js';
import { escapeHtml, todayISO, addDays, formatNumber, formatDate, compareText } from '../core/format.js';
import { formatRun } from '../core/run.js';
import { toCsv, downloadCsv } from '../core/csv.js';
import { ESTADOS_CIVILES, COMUNAS } from '../data/catalogs.js';
import { listCompanies } from '../services/companies.js';
import { scopeCompanyId, inScope, sessionKey } from '../services/scope.js';
import { fullName } from '../services/workers.js';
import { REPORTS, ESTADO_OPTIONS, getReport, reportWorkers, generateReport, reportToCsvData, csvFilename } from '../services/reports.js';
import { ValidationError } from '../services/errors.js';
import { paginationHtml, pageSlice } from '../components/pagination.js';
import { columnChart } from '../components/charts.js';
import { badge } from '../components/status.js';

const initialState = () => ({
  tipo: '',
  values: { empresa: '', estadoCivil: '', comuna: '', estado: 'activos', trabajador: '', desde: addDays(todayISO(), -30), hasta: todayISO() },
  result: null,
  page: 1,
  stale: false
});
let state = initialState();
let stateFor = ''; // Sesión a la que pertenecen filtros y resultados: al cambiar de cuenta se descartan.

const opt = (arr) => arr.map((v) => ({ value: v, label: v }));

function filterField(name, companies, workers) {
  const v = state.values;
  const err = `<p class="field__error" id="err-${name}" data-error-for="${name}" hidden></p>`;
  switch (name) {
    case 'empresa': {
      const isAdmin = scopeCompanyId() === null; // El encargado ve su empresa fija, sin poder cambiarla.
      const label = isAdmin && state.tipo === 'REP-04' ? 'Empresa histórica (opcional)' : 'Empresa';
      return `<div class="field"><label for="r-empresa">${label}</label><select id="r-empresa" name="empresa" aria-describedby="err-empresa" ${isAdmin ? '' : 'disabled'}>
        ${options([...(isAdmin ? [{ value: '', label: 'Todas' }] : []), ...companies.map((c) => ({ value: c.id_empresa, label: c.nombre }))], v.empresa)}</select>${err}</div>`;
    }
    case 'estadoCivil':
      return `<div class="field"><label for="r-civil">Estado civil</label><select id="r-civil" name="estadoCivil">
        ${options([{ value: '', label: 'Todos' }, ...opt(ESTADOS_CIVILES)], v.estadoCivil)}</select>${err}</div>`;
    case 'comuna':
      return `<div class="field"><label for="r-comuna">Comuna</label><select id="r-comuna" name="comuna">
        ${options([{ value: '', label: 'Todas' }, ...opt(COMUNAS)], v.comuna)}</select>${err}</div>`;
    case 'estado':
      return `<div class="field"><label for="r-estado">Estado laboral</label><select id="r-estado" name="estado">
        ${options(Object.entries(ESTADO_OPTIONS).map(([value, label]) => ({ value, label })), v.estado)}</select>${err}</div>`;
    case 'trabajador':
      return `<div class="field field--wide"><label for="r-trabajador">Trabajador <span class="req">(obligatorio)</span></label>
        <div class="worker-picker">
          <div class="input-icon">${icon('search')}<input id="r-buscar" type="search" placeholder="Filtrar por nombre o RUN" aria-label="Filtrar lista de trabajadores" autocomplete="off"></div>
          <select id="r-trabajador" name="trabajador" aria-describedby="err-trabajador" required>
            ${workerOptions(workers, '', v.trabajador)}</select>
        </div>${err}</div>`;
    case 'desde':
      return `<div class="field"><label for="r-desde">Fecha inicial</label><input id="r-desde" name="desde" type="date" value="${v.desde}" aria-describedby="err-desde" required>${err}</div>`;
    case 'hasta':
      return `<div class="field"><label for="r-hasta">Fecha final</label><input id="r-hasta" name="hasta" type="date" value="${v.hasta}" aria-describedby="err-hasta" required>${err}</div>`;
    default: return '';
  }
}

function workerOptions(workers, text, selected) {
  const t = text.trim().toLowerCase();
  const list = workers.filter((w) => !t || fullName(w).toLowerCase().includes(t) || w.run.replace('-', '').includes(t.replace(/[.-]/g, '')));
  return options([{ value: '', label: list.length ? `Seleccione un trabajador (${list.length})` : 'Sin coincidencias' },
    ...list.map((w) => ({ value: w.id_trabajador, label: `${w.apellidos}, ${w.nombres} · ${formatRun(w.run)}${!inScope(w.id_empresa) ? ' (trasladado)' : w.activo ? '' : ' (inactivo)'}` }))], selected);
}

export default function renderReports(main) {
  document.title = 'Reportes · Holding Triple A';
  if (stateFor !== sessionKey()) { state = initialState(); stateFor = sessionKey(); }
  const isAdmin = scopeCompanyId() === null;
  const companies = listCompanies();
  const workers = reportWorkers().sort((a, b) => compareText(a.apellidos, b.apellidos) || compareText(a.nombres, b.nombres));

  main.innerHTML = `
    <header class="page-header">
      <div><h1>Reportes</h1><p class="page-sub">Consultas de dotación y asistencia ${isAdmin ? 'del holding' : `de ${escapeHtml(companies[0]?.nombre ?? 'su empresa')}`}, con exportación CSV.</p></div>
    </header>
    <section class="card" aria-label="Parámetros del reporte">
      <form id="report-form" novalidate>
        <div class="filters__grid filters__grid--report">
          <div class="field field--wide">
            <label for="r-tipo">Tipo de reporte</label>
            <select id="r-tipo" name="tipo" aria-describedby="r-help err-tipo">
              ${options([{ value: '', label: 'Seleccione un tipo de reporte' }, ...REPORTS.map((r) => ({ value: r.id, label: `${r.id} · ${r.label}` }))], state.tipo)}
            </select>
            <p class="field__error" id="err-tipo" data-error-for="tipo" hidden></p>
          </div>
          <div id="r-dynamic" class="filters__dynamic"></div>
        </div>
        <p class="field__hint report-help" id="r-help"></p>
        <p class="form-alert" role="alert" tabindex="-1" hidden></p>
        <div class="form-actions form-actions--start">
          <button type="submit" class="btn btn--primary">${icon('play')}<span>Generar reporte</span></button>
          <button type="button" class="btn btn--secondary" data-action="export" disabled>${icon('download')}<span>Exportar CSV</span></button>
        </div>
      </form>
    </section>
    <div id="r-output" class="stack" aria-live="polite"></div>`;

  const form = $('#report-form', main);
  const dynamic = $('#r-dynamic', main);
  const output = $('#r-output', main);
  const exportBtn = $('[data-action="export"]', main);

  const drawFilters = () => {
    const rep = getReport(state.tipo);
    dynamic.innerHTML = rep ? rep.filters.map((f) => filterField(f, companies, workers)).join('') : '';
    $('#r-help', main).textContent = rep ? rep.help : 'Seleccione el tipo de reporte para ver sus filtros.';
    const search = $('#r-buscar', main);
    search?.addEventListener('input', () => {
      const sel = $('#r-trabajador', main);
      sel.innerHTML = workerOptions(workers, search.value, sel.value);
    });
    refreshIcons();
  };

  const drawOutput = () => {
    exportBtn.disabled = !state.result || state.stale;
    if (state.stale) {
      output.innerHTML = `<p class="notice notice--warn">${icon('triangle-alert')}<span>Los filtros cambiaron. Presione «Generar reporte» para actualizar el resultado antes de exportar.</span></p>`;
      refreshIcons();
      return;
    }
    const r = state.result;
    if (!r) {
      output.innerHTML = `<div class="card empty">${icon('file-search')}<p>Seleccione un tipo de reporte, ajuste los filtros y presione <strong>Generar reporte</strong>.</p></div>`;
      refreshIcons();
      return;
    }
    const { items, current } = pageSlice(r.rows, state.page, REPORT_PAGE_SIZE);
    state.page = current;
    const statusCol = r.kind === 'lista' ? r.columns.length - 1 : -1;
    output.innerHTML = `
      <section class="summary-chips" aria-label="Totales del reporte">
        ${r.summary.map((s) => `<div class="summary-chip"><span>${escapeHtml(s.label)}</span><strong>${typeof s.value === 'number' ? formatNumber(s.value) : escapeHtml(s.value)}</strong></div>`).join('')}
      </section>
      ${r.chart && r.total ? `<section class="card" aria-labelledby="r-chart-title">
        <div class="card__head"><h2 id="r-chart-title">Representación gráfica</h2><span class="chip">${escapeHtml(r.columns[0])}</span></div>
        ${columnChart(r.chart, { label: `${r.title}: ${r.chart.map((c) => `${c.label} ${c.value}`).join(', ')}` })}
      </section>` : ''}
      <section class="card card--flush" aria-labelledby="r-table-title">
        <div class="card__head card__head--pad"><h2 id="r-table-title">${escapeHtml(r.id)} · ${escapeHtml(r.title)}</h2>
          <span class="chip">${formatNumber(r.rows.length)} ${r.kind === 'lista' ? 'registros' : 'filas'}</span></div>
        ${r.total === 0 ? `<div class="empty">${icon('inbox')}<p><strong>Sin coincidencias.</strong> No hay datos para los filtros seleccionados (total 0).</p></div>` : `
        <div class="table-wrap" tabindex="0" role="region" aria-label="Tabla de resultados">
          <table class="table${r.kind === 'matriz' ? ' table--matrix' : ''}">
            <thead><tr>${r.columns.map((c, i) => `<th scope="col"${r.numeric[i] ? ' class="num"' : ''}>${escapeHtml(c)}</th>`).join('')}</tr></thead>
            <tbody>${items.map((row) => `<tr>${row.map((cell, i) => {
              if (i === 0 && r.kind === 'matriz') return `<th scope="row">${escapeHtml(cell)}</th>`;
              if (i === statusCol) return `<td>${badge(cell)}</td>`;
              return `<td${r.numeric[i] ? ' class="num"' : ''}>${cell === '' ? '—' : escapeHtml(typeof cell === 'number' ? formatNumber(cell) : cell)}</td>`;
            }).join('')}</tr>`).join('')}</tbody>
            ${r.footer ? `<tfoot><tr>${r.footer.map((c, i) => (i === 0 ? `<th scope="row">${escapeHtml(c)}</th>` : `<td class="num">${formatNumber(c)}</td>`)).join('')}</tr></tfoot>` : ''}
          </table>
        </div>
        ${paginationHtml({ total: r.rows.length, page: current, size: REPORT_PAGE_SIZE, label: r.kind === 'lista' ? 'registros' : 'filas' })}`}
        <p class="card__foot card__foot--pad">${r.kind === 'lista'
          ? `Período ${formatDate(r.filters.desde)} a ${formatDate(r.filters.hasta)} (inclusive). La empresa corresponde a la registrada al momento de la entrada.`
          : 'Trabajadores únicos según su empresa vigente.'} La exportación incluye todas las filas, no solo la página visible.</p>
      </section>`;
    refreshIcons();
  };

  // Cambiar el tipo limpia los resultados previos; cambiar un filtro invalida el resultado vigente.
  form.addEventListener('change', (e) => {
    if (e.target.name === 'tipo') {
      state.tipo = e.target.value;
      state.result = null;
      state.stale = false;
      clearErrors(form);
      drawFilters();
      drawOutput();
      return;
    }
    if (e.target.name && e.target.name in state.values) {
      state.values[e.target.name] = e.target.value;
      if (state.result) { state.stale = true; drawOutput(); }
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const data = readForm(form);
    Object.keys(state.values).forEach((k) => { if (k in data) state.values[k] = data[k]; });
    setBusy(submit, true, 'Generando…');
    setTimeout(() => {
      try {
        const rep = getReport(data.tipo);
        const filters = rep ? Object.fromEntries(rep.filters.map((f) => [f, state.values[f]])) : {};
        state.result = generateReport(data.tipo, filters);
        state.page = 1;
        state.stale = false;
        clearErrors(form);
        drawOutput();
        announce(`Reporte generado: ${state.result.rows.length} filas.`);
      } catch (err) {
        if (err instanceof ValidationError) showErrors(form, err.fields);
        else throw err;
      } finally {
        setBusy(submit, false);
      }
    }, 120);
  });

  exportBtn.addEventListener('click', () => {
    const r = state.result;
    if (!r || state.stale) return;
    const { headers, rows } = reportToCsvData(r);
    downloadCsv(csvFilename(r), toCsv(headers, rows));
    toast(`CSV exportado con ${formatNumber(rows.length)} filas de datos.`);
  });

  output.addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (b) { state.page = Number(b.dataset.page); drawOutput(); $('.table-wrap', output)?.focus(); }
  });

  drawFilters();
  drawOutput();
}
