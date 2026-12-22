// HT-05 · Usuarios: cuentas de acceso, perfiles y estado (RF-02).
import { PAGE_SIZE } from '../config.js';
import { $, icon, refreshIcons, options, readForm, showErrors, toast, announce, debounce, setBusy } from '../core/dom.js';
import { escapeHtml, formatNumber } from '../core/format.js';
import { PERFILES } from '../data/catalogs.js';
import { listCompanies, companyName } from '../services/companies.js';
import { filterUsers, countUsers, getUser, createUser, updateUser } from '../services/users.js';
import { scopeCompanyId, sessionKey } from '../services/scope.js';
import { currentUser } from '../services/auth.js';
import { ValidationError, RuleError } from '../services/errors.js';
import { openModal } from '../components/modal.js';
import { paginationHtml, pageSlice } from '../components/pagination.js';
import { badge } from '../components/status.js';

const initialState = () => ({ q: '', perfil: '', estado: 'todos', page: 1 });
let state = initialState();
let stateFor = ''; // Sesión a la que pertenecen los filtros: al cambiar de cuenta se reinician.
const isAdmin = () => scopeCompanyId() === null;
/** El encargado solo consulta y asigna su mismo perfil. */
const perfilOpts = () => Object.entries(PERFILES).filter(([value]) => isAdmin() || value === 'encargado').map(([value, label]) => ({ value, label }));

export default function renderUsers(main, { onSelfUpdated }) {
  document.title = 'Usuarios · Holding Triple A';
  if (stateFor !== sessionKey()) { state = initialState(); stateFor = sessionKey(); }

  main.innerHTML = `
    <header class="page-header">
      <div><h1>Usuarios</h1><p class="page-sub">Cuentas de acceso al sistema. Son independientes de las fichas de trabajadores.</p></div>
      <button type="button" class="btn btn--primary" data-action="new">${icon('user-plus')}<span>Nuevo usuario</span></button>
    </header>
    <section class="kpis kpis--two" id="u-kpis" aria-label="Resumen de cuentas"></section>
    <section class="card filters" aria-label="Búsqueda y filtros">
      <div class="filters__grid filters__grid--users">
        <div class="field field--search"><label for="u-q">Buscar</label>
          <div class="input-icon">${icon('search')}<input id="u-q" type="search" placeholder="Nombre o usuario" value="${escapeHtml(state.q)}" autocomplete="off"></div></div>
        <div class="field"><label for="u-perfil">Perfil</label>
          <select id="u-perfil" data-filter="perfil">${options([{ value: '', label: 'Todos' }, ...perfilOpts()], state.perfil)}</select></div>
        <div class="field"><label for="u-estado">Estado</label>
          <select id="u-estado" data-filter="estado">${options([{ value: 'todos', label: 'Todos' }, { value: 'activos', label: 'Activos' }, { value: 'inactivos', label: 'Inactivos' }], state.estado)}</select></div>
      </div>
    </section>
    <section class="card card--flush" aria-labelledby="u-title"><h2 id="u-title" class="sr-only">Listado de usuarios</h2><div id="u-results"></div></section>`;

  const results = $('#u-results', main);
  const me = currentUser();

  const draw = () => {
    const c = countUsers();
    $('#u-kpis', main).innerHTML = `
      <article class="kpi kpi--done"><span class="kpi__icon">${icon('user-check')}</span><div><p class="kpi__label">Usuarios activos</p><p class="kpi__value">${formatNumber(c.activos)}</p><p class="kpi__hint">Pueden iniciar sesión</p></div></article>
      <article class="kpi kpi--off"><span class="kpi__icon">${icon('user-x')}</span><div><p class="kpi__label">Usuarios inactivos</p><p class="kpi__value">${formatNumber(c.inactivos)}</p><p class="kpi__hint">Acceso bloqueado; cuenta conservada</p></div></article>`;
    const rows = filterUsers(state);
    const { items, current } = pageSlice(rows, state.page, PAGE_SIZE);
    state.page = current;
    results.innerHTML = rows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Tabla de usuarios">
        <table class="table">
          <thead><tr><th scope="col">Usuario</th><th scope="col">Perfil</th><th scope="col">Empresa</th><th scope="col">Estado</th><th scope="col" class="col-actions">Acciones</th></tr></thead>
          <tbody>${items.map((u) => `<tr${u.activo ? '' : ' class="is-inactive"'}>
            <td><span class="cell-main">${escapeHtml(u.nombre)}${me?.id_usuario === u.id_usuario ? ' <span class="tag">Sesión actual</span>' : ''}</span>
              <span class="cell-sub mono">${escapeHtml(u.username)}</span></td>
            <td>${escapeHtml(PERFILES[u.perfil] ?? u.perfil)}</td>
            <td>${u.perfil === 'encargado' ? escapeHtml(companyName(u.id_empresa)) : '<span class="muted">Holding</span>'}</td>
            <td>${badge(u.activo ? 'Activo' : 'Inactivo')}</td>
            <td class="col-actions"><button type="button" class="btn btn--ghost btn--sm" data-action="edit" data-id="${u.id_usuario}"
              aria-label="Editar la cuenta ${escapeHtml(u.username)}">${icon('pencil')}<span>Editar</span></button></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>
      ${paginationHtml({ total: rows.length, page: current, size: PAGE_SIZE, label: 'cuentas' })}`
      : `<div class="empty">${icon('search-x')}<p><strong>Sin coincidencias.</strong> Ajuste la búsqueda o los filtros.</p></div>`;
    refreshIcons();
  };

  const apply = () => { state.page = 1; draw(); announce(`${filterUsers(state).length} cuentas encontradas.`); };
  $('#u-q', main).addEventListener('input', debounce((e) => { state.q = e.target.value; apply(); }, 200));
  main.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', (e) => { state[e.target.dataset.filter] = e.target.value; apply(); }));

  main.addEventListener('click', (e) => {
    const p = e.target.closest('[data-page]');
    if (p) { state.page = Number(p.dataset.page); draw(); return; }
    const b = e.target.closest('[data-action]');
    if (!b) return;
    if (b.dataset.action === 'new') openUserForm(null, draw, onSelfUpdated);
    if (b.dataset.action === 'edit') openUserForm(getUser(b.dataset.id), draw, onSelfUpdated);
  });

  draw();
}

function field(name, label, control, hint = '') {
  return `<div class="field">
    <label for="uf-${name}">${label}</label>${control}
    ${hint ? `<p class="field__hint" id="uhint-${name}">${hint}</p>` : ''}
    <p class="field__error" id="uerr-${name}" data-error-for="${name}" hidden></p></div>`;
}

function openUserForm(user, onSaved, onSelfUpdated) {
  const editing = Boolean(user);
  const admin = isAdmin();
  const u = user ?? { nombre: '', username: '', perfil: '', id_empresa: null, activo: true };
  const me = currentUser();
  const isSelf = editing && me?.id_usuario === u.id_usuario;
  const companies = listCompanies().map((c) => ({ value: c.id_empresa, label: c.nombre }));
  const d = (n, hint = false) => `aria-describedby="${hint ? `uhint-${n} ` : ''}uerr-${n}"`;
  const { el, close } = openModal({
    title: editing ? 'Editar usuario' : 'Nuevo usuario',
    subtitle: editing ? `Cuenta ${u.username}` : 'Complete los datos de la cuenta de acceso.',
    content: `
      <form id="user-form" class="form" novalidate>
        <div class="form-grid">
          ${field('nombre', 'Nombre completo', `<input id="uf-nombre" name="nombre" type="text" maxlength="60" value="${escapeHtml(u.nombre)}" ${d('nombre')} required>`)}
          ${field('username', 'Nombre de usuario', `<input id="uf-username" name="username" type="text" maxlength="20" autocapitalize="none" spellcheck="false" autocomplete="off" value="${escapeHtml(u.username)}" ${d('username', true)} required>`, 'Único. Sin distinguir mayúsculas y minúsculas.')}
          ${field('clave', 'Contraseña demostrativa', `<div class="input-group"><input id="uf-clave" name="clave" type="password" maxlength="40" autocomplete="new-password" ${d('clave', true)} ${editing ? '' : 'required'}>
            <button type="button" class="input-group__btn" data-action="toggle-pass" aria-controls="uf-clave" aria-pressed="false">${icon('eye')}<span>Mostrar</span></button></div>`,
            editing ? 'Déjela en blanco para conservar la contraseña actual.' : 'Entre 8 y 40 caracteres. Use una clave ficticia.')}
          ${field('perfil', 'Perfil', `<select id="uf-perfil" name="perfil" ${d('perfil')} ${admin ? 'required' : 'disabled'}>${options(admin ? [{ value: '', label: 'Seleccione…' }, ...perfilOpts()] : perfilOpts(), u.perfil)}</select>`)}
          ${field('id_empresa', 'Empresa', `<select id="uf-id_empresa" name="id_empresa" ${d('id_empresa', true)} ${admin ? '' : 'disabled'}>${options(admin ? [{ value: '', label: 'Holding (sin empresa)' }, ...companies] : companies, u.id_empresa ?? '')}</select>`,
            !admin ? 'Asignada automáticamente según su cuenta.' : 'Obligatoria para el encargado de empresa; opcional para el administrador.')}
        </div>
        <label class="switch">
          <input type="checkbox" name="activo" ${u.activo ? 'checked' : ''} ${isSelf ? 'disabled' : ''}>
          <span class="switch__track" aria-hidden="true"></span>
          <span><strong>Cuenta activa</strong><small>${isSelf ? 'No es posible desactivar la cuenta de la sesión actual.' : 'Una cuenta inactiva se conserva, pero no puede iniciar sesión.'}</small></span>
        </label>
        <p class="notice notice--info">${icon('info')}<span>${admin ? 'El administrador accede a las tres empresas. El encargado solo accede a la información de su empresa.' : 'Solo puede gestionar cuentas de encargados de su empresa.'}</span></p>
        <p class="form-alert" role="alert" tabindex="-1" hidden></p>
        <div class="form-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
          <button type="submit" class="btn btn--primary">${icon('save')}<span>${editing ? 'Guardar cambios' : 'Crear usuario'}</span></button>
        </div>
      </form>`
  });
  refreshIcons();
  const form = $('#user-form', el);
  const pass = form.elements.clave;
  const toggle = $('[data-action="toggle-pass"]', form);
  toggle.addEventListener('click', () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.innerHTML = `${icon(show ? 'eye-off' : 'eye')}<span>${show ? 'Ocultar' : 'Mostrar'}</span>`;
    refreshIcons();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const data = readForm(form);
    if (isSelf) data.activo = true; // La casilla deshabilitada no se envía.
    setBusy(submit, true, 'Guardando…');
    try {
      const saved = editing ? await updateUser(u.id_usuario, data) : await createUser(data);
      close();
      toast(editing ? `Cuenta ${saved.username} actualizada.` : `Cuenta ${saved.username} creada.`);
      onSaved();
      if (isSelf) onSelfUpdated();
    } catch (err) {
      setBusy(submit, false);
      if (err instanceof ValidationError) showErrors(form, err.fields);
      else if (err instanceof RuleError) showErrors(form, {}, err.message);
      else throw err;
    }
  });
}
