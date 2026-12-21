// HT-01 · Inicio de sesión.
import { PORTAL_URL } from '../config.js';
import { $, icon, refreshIcons, readForm, showErrors, clearErrors, setBusy } from '../core/dom.js';
import { escapeHtml } from '../core/format.js';
import { DEMO_ACCOUNTS, PERFILES } from '../data/catalogs.js';
import { login } from '../services/auth.js';
import { companyName } from '../services/companies.js';
import { ValidationError, RuleError } from '../services/errors.js';
import { isotype, loginIllustration } from '../components/brand.js';

export default function renderLogin(root, { onSuccess }) {
  document.title = 'Iniciar sesión · Holding Triple A';
  root.innerHTML = `
  <div class="login">
    <section class="login-art" aria-label="Holding Triple A">
      <div class="login-art__brand">${isotype(40, { light: true })}<span>TRIPLE A</span></div>
      <div class="login-art__body">
        ${loginIllustration()}
        <h2>Holding Triple A</h2>
        <p>Dotación y asistencia de Austral Corp, American Tur y Astral Trip en un solo lugar.</p>
      </div>
      <p class="login-art__foot">Prototipo académico · ENE 2026</p>
    </section>

    <main id="main" class="login-panel" tabindex="-1">
      <div class="login-card">
        <div class="login-card__mobile-brand">${isotype(34)}<span>Holding Triple A</span></div>
        <h1>Inicio de sesión</h1>
        <p class="muted">Ingrese con su cuenta administrativa.</p>
        <form id="login-form" novalidate>
          <div class="field">
            <label for="login-user">Usuario</label>
            <input id="login-user" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false"
              placeholder="Nombre de usuario" aria-describedby="err-username" required>
            <p class="field__error" id="err-username" data-error-for="username" hidden></p>
          </div>
          <div class="field">
            <label for="login-pass">Contraseña</label>
            <div class="input-group">
              <input id="login-pass" name="password" type="password" autocomplete="current-password" placeholder="Contraseña"
                aria-describedby="err-password" required>
              <button type="button" class="input-group__btn" data-action="toggle-pass" aria-controls="login-pass" aria-pressed="false">
                ${icon('eye')}<span>Mostrar</span></button>
            </div>
            <p class="field__error" id="err-password" data-error-for="password" hidden></p>
          </div>
          <p class="form-alert" role="alert" tabindex="-1" hidden></p>
          <button type="submit" class="btn btn--primary btn--block btn--lg">${icon('log-in')}<span>Ingresar</span></button>
        </form>

        <details class="demo">
          <summary>${icon('key-round')}<span>Accesos de demostración</span></summary>
          <p class="demo__note">Claves ficticias, válidas solo para evaluar este prototipo.</p>
          <ul class="demo__list">
            ${DEMO_ACCOUNTS.map((a) => `<li>
              <div><strong>${escapeHtml(a.username)}</strong> <code>${escapeHtml(a.clave)}</code>
              <span class="demo__meta">${escapeHtml(PERFILES[a.perfil])} · ${escapeHtml(a.id_empresa ? companyName(a.id_empresa) : 'Holding')}${a.activo ? '' : ' · inactiva'}</span></div>
              <button type="button" class="btn btn--ghost btn--sm" data-fill="${escapeHtml(a.username)}"
                aria-label="Usar la cuenta ${escapeHtml(a.username)}">Usar</button>
            </li>`).join('')}
          </ul>
        </details>

        <a class="back-link" href="${PORTAL_URL}">${icon('arrow-left')}<span>Volver al portal ENE</span></a>
      </div>
    </main>
  </div>`;
  refreshIcons();

  const form = $('#login-form', root);
  const pass = $('#login-pass', root);
  const toggle = $('[data-action="toggle-pass"]', root);

  toggle.addEventListener('click', () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.innerHTML = `${icon(show ? 'eye-off' : 'eye')}<span>${show ? 'Ocultar' : 'Mostrar'}</span>`;
    refreshIcons();
  });

  root.querySelectorAll('[data-fill]').forEach((btn) => btn.addEventListener('click', () => {
    const acc = DEMO_ACCOUNTS.find((a) => a.username === btn.dataset.fill);
    form.elements.username.value = acc.username;
    pass.value = acc.clave;
    clearErrors(form);
    form.querySelector('[type="submit"]').focus();
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const { username, password } = readForm(form);
    setBusy(submit, true, 'Verificando…');
    try {
      const user = await login(username, password);
      onSuccess(user);
    } catch (err) {
      setBusy(submit, false);
      if (err instanceof ValidationError) showErrors(form, err.fields);
      else if (err instanceof RuleError) { showErrors(form, {}, err.message); pass.select(); }
      else throw err;
    }
  });

  form.elements.username.focus();
}
