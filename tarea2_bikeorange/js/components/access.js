// Acceso del explorador en ventana modal (BO-01, RF-01): iniciar sesión, crear cuenta o continuar como invitado.
// Mecanismo DEMOSTRATIVO: no constituye autenticación real.
import { app } from '../app.js';
import { esc, icon, openModal, showErrors, formData, toast, refreshIcons } from '../core/dom.js';
import { validate, required, isEmail } from '../core/validation.js';
import * as auth from '../services/auth.js';
import { resetGuestRewards } from '../services/gamification.js';
import { EXPLORER_TYPES } from '../config.js';
import { DEMO_ACCOUNTS } from '../../data/seed.js';

const TABS = [['login', 'Iniciar sesión'], ['register', 'Crear cuenta'], ['guest', 'Invitado']];

function typeChoice(name, selected = '') {
  return `<fieldset class="fieldset"><legend>¿Cómo exploras Santiago?</legend>
    <div class="segmented">${Object.entries(EXPLORER_TYPES).map(([v, l]) => `<label class="seg-option"><input type="radio" name="${name}" value="${v}" ${selected === v ? 'checked' : ''}><span>${icon(v === 'tourist' ? 'luggage' : 'house')}${esc(l)}</span></label>`).join('')}</div>
  </fieldset>`;
}

function panels(tab) {
  const demo = DEMO_ACCOUNTS.explorer;
  return `
  <div class="tabs" role="tablist" aria-label="Opciones de acceso">
    ${TABS.map(([k, l]) => `<button type="button" role="tab" id="acc-tab-${k}" aria-controls="acc-panel-${k}" aria-selected="${tab === k}" tabindex="${tab === k ? 0 : -1}" data-tab="${k}">${esc(l)}</button>`).join('')}
  </div>
  <div role="tabpanel" id="acc-panel-login" aria-labelledby="acc-tab-login" ${tab === 'login' ? '' : 'hidden'}>
    <form class="form" data-form="login" novalidate>
      <div class="field"><label class="field-label" for="l-email">Correo</label><input id="l-email" name="email" type="email" autocomplete="username" inputmode="email" required></div>
      <div class="field"><label class="field-label" for="l-pass">Contraseña</label><input id="l-pass" name="password" type="password" autocomplete="current-password" required></div>
      <p class="form-error" data-error hidden role="alert"></p>
      <button type="submit" class="btn btn--primary btn--block">${icon('log-in')}<span>Iniciar sesión</span></button>
    </form>
    <div class="demo-box">
      <p class="demo-box-title">${icon('flask-conical')}<span>Cuenta demostrativa</span></p>
      <dl class="demo-cred"><dt>Correo</dt><dd><code>${esc(demo.email)}</code></dd><dt>Contraseña</dt><dd><code>${esc(demo.password)}</code></dd></dl>
      <button type="button" class="btn btn--sm btn--outline" data-action="fill-demo">${icon('wand-sparkles')}<span>Usar cuenta demostrativa</span></button>
    </div>
  </div>
  <div role="tabpanel" id="acc-panel-register" aria-labelledby="acc-tab-register" ${tab === 'register' ? '' : 'hidden'}>
    <form class="form" data-form="register" novalidate>
      <div class="field"><label class="field-label" for="r-name">Nombre</label><input id="r-name" name="name" autocomplete="name" maxlength="60" required></div>
      <div class="field"><label class="field-label" for="r-email">Correo</label><input id="r-email" name="email" type="email" autocomplete="email" inputmode="email" required></div>
      <div class="field"><label class="field-label" for="r-pass">Contraseña de prueba</label><input id="r-pass" name="password" type="password" autocomplete="new-password" minlength="8" required aria-describedby="r-pass-hint"><p class="field-hint" id="r-pass-hint">Mínimo 8 caracteres. No uses una contraseña real.</p></div>
      ${typeChoice('explorerType')}
      <p class="notice notice--warn">${icon('shield-alert')}<span>Registro demostrativo: los datos se guardan solo en este navegador.</span></p>
      <button type="submit" class="btn btn--primary btn--block">${icon('user-plus')}<span>Crear cuenta</span></button>
    </form>
  </div>
  <div role="tabpanel" id="acc-panel-guest" aria-labelledby="acc-tab-guest" ${tab === 'guest' ? '' : 'hidden'}>
    <form class="form" data-form="guest" novalidate>
      <p>Recorre sin crear una cuenta. Verás los resultados de esta sesión, pero no se guardará historial permanente.</p>
      ${typeChoice('guestType', app.guest?.explorerType || '')}
      <button type="submit" class="btn btn--primary btn--block">${icon('footprints')}<span>Continuar como invitado</span></button>
    </form>
  </div>`;
}

/** Abre el acceso. Resuelve `true` si el explorador quedó identificado (cuenta o invitado). */
export function openAccess({ tab = 'login', reason = '' } = {}) {
  let current = TABS.some(([k]) => k === tab) ? tab : 'login';
  return openModal({
    title: 'Acceso de exploradores', labelledIcon: 'user-round', size: 'md',
    body: `${reason ? `<p class="notice">${icon('info')}<span>${esc(reason)}</span></p>` : ''}<div data-access>${panels(current)}</div>`,
    onMount: (dlg, finish) => {
      const host = dlg.querySelector('[data-access]');
      const show = (k, focus = true) => {
        current = k; host.innerHTML = panels(k); refreshIcons(host);
        if (focus) host.querySelector(`#acc-tab-${k}`)?.focus();
      };
      host.addEventListener('click', (ev) => {
        const tabBtn = ev.target.closest('[data-tab]');
        if (tabBtn) show(tabBtn.dataset.tab);
        if (ev.target.closest('[data-action="fill-demo"]')) {
          host.querySelector('#l-email').value = DEMO_ACCOUNTS.explorer.email;
          host.querySelector('#l-pass').value = DEMO_ACCOUNTS.explorer.password;
          host.querySelector('[data-form="login"] button[type=submit]').focus();
        }
      });
      host.addEventListener('keydown', (ev) => {
        if (!ev.target.matches('[role=tab]') || !['ArrowRight', 'ArrowLeft'].includes(ev.key)) return;
        ev.preventDefault();
        const i = TABS.findIndex(([k]) => k === current);
        show(TABS[(i + (ev.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0]);
      });
      host.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const form = ev.target;
        const data = formData(form);
        const btn = form.querySelector('button[type=submit]');
        if (form.dataset.form === 'login') {
          const errors = validate(data, { email: [[required, 'Ingresa tu correo.'], [isEmail, 'Ingresa un correo válido.']], password: [[required, 'Ingresa tu contraseña.']] });
          if (!showErrors(form, errors)) return;
          btn.disabled = true;
          const user = await auth.login(data.email, data.password, 'explorer');
          btn.disabled = false;
          if (!user) {
            const err = form.querySelector('[data-error]');
            err.hidden = false; err.textContent = 'Correo o contraseña incorrectos.';
            form.querySelector('#l-pass').focus();
            return;
          }
          auth.endGuest(); resetGuestRewards();
          toast(`Hola de nuevo, ${user.name.split(' ')[0]}.`, { type: 'success' });
          finish(true);
        } else if (form.dataset.form === 'register') {
          const errors = auth.registerErrors(data);
          if (!showErrors(form, errors)) return;
          btn.disabled = true;
          try {
            const user = await auth.register(data);
            auth.endGuest(); resetGuestRewards();
            toast(`Cuenta creada. ¡Bienvenida o bienvenido, ${user.name.split(' ')[0]}!`, { type: 'success' });
            finish(true);
          } catch (err) {
            btn.disabled = false;
            showErrors(form, err.errors || { email: 'No fue posible crear la cuenta.' });
          }
        } else {
          if (!data.guestType) { showErrors(form, { guestType: 'Selecciona si eres turista o ciudadano local.' }); return; }
          auth.logout(); // Una sesión registrada o administrativa se cierra al continuar como invitado.
          auth.startGuest(data.guestType);
          toast('Modo invitado activo. Tus resultados se conservan solo durante esta sesión.', { type: 'info' });
          finish(true);
        }
      });
    }
  }).then((r) => {
    if (r === true) app.rerender();
    return r === true;
  });
}
