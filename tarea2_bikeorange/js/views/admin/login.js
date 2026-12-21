// BO-07. Acceso administrativo restringido (RN-11). Cuenta demostrativa, sin registro público de administradores.
import { app } from '../../app.js';
import { esc, icon, on, formData, showErrors, toast } from '../../core/dom.js';
import { validate, required, isEmail } from '../../core/validation.js';
import * as auth from '../../services/auth.js';
import { logo } from '../../components/graphics.js';
import { DEMO_ACCOUNTS } from '../../../data/seed.js';

export default function adminLogin(root) {
  const brand = app.brand;
  const demo = DEMO_ACCOUNTS.admin;
  root.innerHTML = `
  <section class="auth-page auth-page--admin">
    <div class="auth-card">
      <div class="auth-head">
        ${logo({ name: brand.name, mark: brand.logo })}
        <p class="eyebrow">Administración</p>
        <h1>Acceso administrativo</h1>
        <p>Gestión de experiencias e identidad comercial. Acceso separado del registro de exploradores.</p>
      </div>
      <form class="form" novalidate>
        <div class="field"><label class="field-label" for="a-email">Correo</label><input id="a-email" name="email" type="email" autocomplete="username" required></div>
        <div class="field"><label class="field-label" for="a-pass">Contraseña</label><input id="a-pass" name="password" type="password" autocomplete="current-password" required></div>
        <p class="form-error" data-error hidden role="alert"></p>
        <button type="submit" class="btn btn--primary btn--block">${icon('log-in')}<span>Ingresar</span></button>
      </form>
      <div class="demo-box">
        <p class="demo-box-title">${icon('flask-conical')}<span>Cuenta demostrativa</span></p>
        <dl class="demo-cred"><dt>Correo</dt><dd><code>${esc(demo.email)}</code></dd><dt>Contraseña</dt><dd><code>${esc(demo.password)}</code></dd></dl>
        <button type="button" class="btn btn--sm btn--outline" data-action="fill">${icon('wand-sparkles')}<span>Usar cuenta demostrativa</span></button>
        <p class="muted small">Acceso demostrativo: no constituye seguridad productiva.</p>
      </div>
      <p class="center"><a href="#/">${icon('arrow-left')}Volver al sitio público</a></p>
    </div>
  </section>`;

  const offs = [
    on(root, 'click', '[data-action="fill"]', () => {
      root.querySelector('#a-email').value = demo.email;
      root.querySelector('#a-pass').value = demo.password;
      root.querySelector('button[type=submit]').focus();
    }),
    on(root, 'submit', 'form', async (ev, form) => {
      ev.preventDefault();
      const data = formData(form);
      const errors = validate(data, { email: [[required, 'Ingresa el correo.'], [isEmail, 'Ingresa un correo válido.']], password: [[required, 'Ingresa la contraseña.']] });
      if (!showErrors(form, errors)) return;
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      const user = await auth.login(data.email, data.password, 'admin'); // Las cuentas de explorador no acceden.
      btn.disabled = false;
      if (!user) {
        const err = form.querySelector('[data-error]');
        err.hidden = false; err.textContent = 'Credenciales administrativas incorrectas.';
        form.querySelector('#a-pass').focus();
        return;
      }
      toast(`Bienvenida o bienvenido, ${user.name}.`, { type: 'success' });
      app.navigate('/admin/experiencias');
    })
  ];
  return () => offs.forEach((f) => f());
}
