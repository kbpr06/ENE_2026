// BO-02. Explorar: experiencias publicadas, búsqueda por nombre y filtros combinables (RF-02, RN-03).
import { app, query } from '../app.js';
import { esc, icon, on, announce, refreshIcons } from '../core/dom.js';
import { plural } from '../core/format.js';
import { expCard, emptyState, pageHeader } from '../components/cards.js';
import { publishedExperiences, filterExperiences, isFiltering, EMPTY_FILTERS } from '../services/catalog.js';
import { CATEGORIES, TYPES, DURATION_LIMIT_MIN } from '../config.js';

// Los filtros se conservan mientras se navega entre el catálogo y el detalle.
const state = { ...EMPTY_FILTERS };

export default function explore(root) {
  const qp = query();
  if (CATEGORIES[qp.categoria]) Object.assign(state, EMPTY_FILTERS, { category: qp.categoria });
  else if (TYPES[qp.tipo]) Object.assign(state, EMPTY_FILTERS, { type: qp.tipo });
  else if (qp.tipo === 'todos') Object.assign(state, EMPTY_FILTERS);
  // El filtro del enlace es solo inicial: se quita de la dirección para no reponerlo sobre los cambios del usuario.
  if (qp.categoria || qp.tipo) window.history.replaceState(null, '', '#/explorar');

  const select = (name, label, options) => `<label class="field"><span class="field-label">${label}</span>
    <select name="${name}">${options.map(([v, l]) => `<option value="${v}" ${state[name] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;

  const results = () => {
    const list = filterExperiences(publishedExperiences(), state);
    return `<p class="results-count" role="status">${esc(isFiltering(state) ? `${plural(list.length, 'resultado', 'resultados')}` : `${plural(list.length, 'experiencia disponible', 'experiencias disponibles')}`)}</p>
      ${list.length ? `<div class="card-grid">${list.map((e) => expCard(e, { brand: app.brand.color })).join('')}</div>`
        : emptyState({ title: 'No encontramos experiencias con esos criterios', text: 'Prueba con otro nombre o restablece los filtros.', action: `<button type="button" class="btn btn--outline" data-action="reset">${icon('rotate-ccw')}<span>Restablecer filtros</span></button>` })}`;
  };

  root.innerHTML = `
  <section class="page">
    <div class="container">
      ${pageHeader({ eyebrow: 'Catálogo', title: 'Explora Santiago', text: 'Recorridos autoguiados en bicicleta con información escrita de cada punto.' })}
      <form class="filters-bar" data-form="filters" role="search" aria-label="Buscar y filtrar experiencias">
        <div class="field field--search"><label class="field-label" for="q">Nombre</label>
          <span class="search-wrap">${icon('search', 'search-ic')}<input id="q" name="q" type="search" value="${esc(state.q)}" placeholder="Ej.: Yungay" autocomplete="off"></span></div>
        ${select('category', 'Categoría', [['all', 'Todas'], ...Object.entries(CATEGORIES)])}
        ${select('type', 'Tipo', [['all', 'Todos'], ...Object.entries(TYPES)])}
        ${select('duration', 'Duración', [['all', 'Cualquiera'], ['short', `Hasta ${DURATION_LIMIT_MIN} min`], ['long', `Más de ${DURATION_LIMIT_MIN} min`]])}
        <button type="button" class="btn btn--ghost btn--sm" data-action="reset">${icon('x')}<span>Restablecer</span></button>
      </form>
      <div id="results">${results()}</div>
      <p class="muted small ref-note">${icon('info')}<span>Trazados, distancias y duraciones referenciales: no constituyen rutas verificadas para circular.</span></p>
    </div>
  </section>`;

  const update = () => {
    const box = root.querySelector('#results');
    box.innerHTML = results();
    refreshIcons(box);
  };
  const offs = [
    on(root, 'input', '#q', (ev) => { state.q = ev.target.value; update(); }),
    on(root, 'change', 'select', (ev) => { state[ev.target.name] = ev.target.value; update(); }),
    on(root, 'submit', '[data-form="filters"]', (ev) => { ev.preventDefault(); announce(root.querySelector('.results-count').textContent); }),
    on(root, 'click', '[data-action="reset"]', () => {
      Object.assign(state, EMPTY_FILTERS);
      const f = root.querySelector('[data-form="filters"]');
      f.q.value = ''; ['category', 'type', 'duration'].forEach((n) => { f[n].value = 'all'; });
      update();
      f.q.focus();
      announce('Filtros restablecidos.');
    })
  ];
  return () => offs.forEach((f) => f());
}
