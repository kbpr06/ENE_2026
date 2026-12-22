// HT-02 · Panel general: dotación activa y estados de asistencia del día (RF-05).
import { KEYS } from '../config.js';
import { $, icon, refreshIcons, options, announce } from '../core/dom.js';
import { escapeHtml, todayISO, formatLongDate, formatNumber, nowHM } from '../core/format.js';
import { listCompanies } from '../services/companies.js';
import { scopeCompanyId } from '../services/scope.js';
import { computeIndicators } from '../services/dashboard.js';
import { getSettings, setSetting } from '../services/settings.js';
import { donut, stackedBars, STATUS_COLORS } from '../components/charts.js';

const pct = (v, t) => (t ? Math.round((v / t) * 100) : 0);

export default function renderPanel(main) {
  document.title = 'Panel general · Holding Triple A';
  const companies = listCompanies();
  const isAdmin = scopeCompanyId() === null;
  // El encargado no tiene selector: 'todas' equivale a su única empresa autorizada.
  let empresa = isAdmin ? String(getSettings().empresaPanel ?? 'todas') : 'todas';
  if (empresa !== 'todas' && !companies.some((c) => String(c.id_empresa) === empresa)) empresa = 'todas';

  main.innerHTML = `
    <header class="page-header">
      <div>
        <h1>Panel general</h1>
        <p class="page-sub">${icon('calendar-days')}<span>${formatLongDate(todayISO())}</span></p>
      </div>
      ${isAdmin ? `<div class="field field--inline">
        <label for="panel-company">Empresa</label>
        <select id="panel-company">${options([{ value: 'todas', label: 'Todas las empresas' },
          ...companies.map((c) => ({ value: c.id_empresa, label: c.nombre }))], empresa)}</select>
      </div>` : `<p class="page-company">${icon('building-2')}<span><span class="sr-only">Empresa: </span>${escapeHtml(companies[0]?.nombre ?? 'Sin empresa')}</span></p>`}
    </header>
    <div id="panel-body"></div>`;

  const body = $('#panel-body', main);

  const draw = () => {
    const ind = computeIndicators({ empresa });
    const cards = [
      { key: 'activos', label: 'Trabajadores activos', value: ind.activos, hint: 'Dotación vigente', ic: 'users', tone: 'base' },
      { key: 'enJornada', label: 'En jornada', value: ind.enJornada, hint: 'Con entrada y sin salida', ic: 'clock-arrow-up', tone: 'shift' },
      { key: 'finalizada', label: 'Jornada finalizada', value: ind.finalizada, hint: 'Con entrada y salida', ic: 'circle-check', tone: 'done' },
      { key: 'sinRegistro', label: 'Sin registro de entrada', value: ind.sinRegistro, hint: 'Sin entrada hoy', ic: 'circle-dashed', tone: 'none' }
    ];
    const legend = [
      { name: 'En jornada', value: ind.enJornada, color: STATUS_COLORS.enJornada },
      { name: 'Jornada finalizada', value: ind.finalizada, color: STATUS_COLORS.finalizada },
      { name: 'Sin registro de entrada', value: ind.sinRegistro, color: STATUS_COLORS.sinRegistro }
    ];
    body.innerHTML = `
      <section class="kpis" aria-label="Indicadores del día">
        ${cards.map((c) => `<article class="kpi kpi--${c.tone}">
          <span class="kpi__icon">${icon(c.ic)}</span>
          <div><p class="kpi__label">${c.label}</p>
          <p class="kpi__value">${formatNumber(c.value)}</p>
          <p class="kpi__hint">${c.hint}</p></div>
        </article>`).join('')}
      </section>

      <div class="grid-2">
        <section class="card" aria-labelledby="h-asistencia">
          <div class="card__head"><h2 id="h-asistencia">Asistencia de hoy</h2>
            <span class="chip">${formatNumber(ind.conEntrada)} con entrada</span></div>
          <div class="donut-wrap">
            ${donut(legend, { center: `${ind.conEntradaPct} %`, caption: 'con entrada',
              label: `Asistencia de hoy: ${ind.conEntradaPct} % con entrada. ${legend.map((l) => `${l.name}: ${l.value}`).join('. ')}` })}
            <ul class="legend">
              ${legend.map((l) => `<li><span class="legend__swatch" style="background:${l.color}" aria-hidden="true"></span>
                <span class="legend__name">${l.name}</span>
                <span class="legend__value">${formatNumber(l.value)} <small>(${pct(l.value, ind.activos)} %)</small></span></li>`).join('')}
            </ul>
          </div>
          <p class="card__foot">Con entrada = (en jornada + finalizada) / dotación activa. «Sin registro» no equivale a una ausencia justificada o injustificada.</p>
        </section>

        <section class="card" aria-labelledby="h-empresas">
          <div class="card__head"><h2 id="h-empresas">Trabajadores activos por empresa</h2></div>
          ${ind.porEmpresa.length ? stackedBars(ind.porEmpresa.map((c) => ({
            label: c.nombre,
            total: c.activos,
            parts: [
              { name: 'en jornada', value: c.enJornada, color: STATUS_COLORS.enJornada },
              { name: 'jornada finalizada', value: c.finalizada, color: STATUS_COLORS.finalizada },
              { name: 'sin registro de entrada', value: c.sinRegistro, color: STATUS_COLORS.sinRegistro }
            ]
          }))) : '<p class="empty">No hay empresas para mostrar.</p>'}
          <ul class="legend legend--row" aria-label="Leyenda">
            ${legend.map((l) => `<li><span class="legend__swatch" style="background:${l.color}" aria-hidden="true"></span>${l.name}</li>`).join('')}
          </ul>
        </section>
      </div>
      <p class="updated">${icon('refresh-cw')}<span>Calculado desde los registros almacenados · ${nowHM()} h</span></p>`;
    refreshIcons();
  };

  $('#panel-company', main)?.addEventListener('change', (e) => {
    empresa = e.target.value;
    setSetting('empresaPanel', empresa);
    draw();
    announce(`Indicadores actualizados para ${e.target.selectedOptions[0].textContent}.`);
  });

  // RN-19: si los datos cambian en otra pestaña del mismo navegador, el panel se recalcula.
  const onStorage = (e) => { if ([KEYS.workers, KEYS.attendance].includes(e.key)) draw(); };
  window.addEventListener('storage', onStorage);

  draw();
  return () => window.removeEventListener('storage', onStorage);
}
