// BO-14. Acceso administrativo separado del registro de exploradores (RN-61). Mecanismo DEMOSTRATIVO.
import { app } from '../../app.js';
import { t } from '../../core/i18n.js';
import { esc, icon, on, formData, showErrors, toast, refreshIcons } from '../../core/dom.js';
import { validate, required, isEmail } from '../../core/validation.js';
import * as auth from '../../services/auth.js';
import { operators } from '../../services/catalog.js';
import { logo } from '../../components/graphics.js';
import { DEMO_ACCOUNTS } from '../../../data/seed.js';

export default function adminLogin(root) {
  root.innerHTML = `
  <section class="auth-page auth-page--admin">
    <div class="auth-card">
      <div class="auth-head">
        ${logo({ name: app.operator.name })}
        <p class="eyebrow">${esc(t('admin.tag'))}</p>
        <h1>${esc(t('admin.loginTitle'))}</h1>
        <p>${esc(t('admin.loginText'))}</p>
      </div>
      <form class="form" novalidate>
        <div class="field"><label class="field-label" for="a-op">${esc(t('admin.operator'))}</label>
          <select id="a-op" name="operatorId">${operators().map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select></div>
        <div class="field"><label class="field-label" for="a-email">${esc(t('form.email'))}</label><input id="a-email" name="email" type="email" autocomplete="username" required></div>
        <div class="field"><label class="field-label" for="a-pass">${esc(t('form.password'))}</label><input id="a-pass" name="password" type="password" autocomplete="current-password" required></div>
        <p class="form-error" data-error hidden role="alert"></p>
        <button type="submit" class="btn btn--primary btn--block">${icon('log-in')}<span>${esc(t('admin.enter'))}</span></button>
      </form>
      <div class="demo-box">
        <p class="demo-box-title">${icon('flask-conical')}<span>${esc(t('admin.demoAccounts'))}</span></p>
        <ul class="demo-list">
          ${DEMO_ACCOUNTS.operators.map((o, i) => `<li><span><strong>${esc(o.name)}</strong><br><code>${esc(o.email)}</code> · <code>${esc(o.password)}</code></span>
            <button type="button" class="btn btn--sm btn--outline" data-fill="${i}">${esc(t('auth.useDemo'))}</button></li>`).join('')}
        </ul>
        <p class="muted small">${esc(t('admin.noRegister'))}</p>
      </div>
      <p class="center"><a href="#/">${icon('arrow-left')}${esc(t('admin.toPublic'))}</a></p>
    </div>
  </section>`;
  refreshIcons(root);

  const offs = [
    on(root, 'click', '[data-fill]', (ev, b) => {
      const acc = DEMO_ACCOUNTS.operators[Number(b.dataset.fill)];
      root.querySelector('#a-op').value = acc.operatorId;
      root.querySelector('#a-email').value = acc.email;
      root.querySelector('#a-pass').value = acc.password;
      root.querySelector('button[type=submit]').focus();
    }),
    on(root, 'submit', 'form', async (ev, form) => {
      ev.preventDefault();
      const data = formData(form);
      const errors = validate(data, { email: [[required, 'form.required'], [isEmail, 'form.email']], password: [[required, 'form.required']] });
      if (!showErrors(form, Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)])))) return;
      const errEl = form.querySelector('[data-error]');
      const user = await auth.login(data.email, data.password, 'operator');
      if (!user || user.operatorId !== data.operatorId) {
        if (user) auth.adminLogout(); // Credenciales válidas pero de otro operador: separación lógica.
        errEl.hidden = false; errEl.textContent = t(user ? 'admin.wrongOperator' : 'auth.invalid');
        return;
      }
      toast(t('admin.welcome', { name: user.name }), { type: 'success' });
      app.navigate('/admin/panel');
    })
  ];
  return () => offs.forEach((f) => f());
}
