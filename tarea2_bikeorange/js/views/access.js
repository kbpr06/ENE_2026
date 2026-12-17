// BO-02. Acceso y registro demostrativos, con acceso público como invitado (RN-01).
import { app } from '../app.js';
import { t } from '../core/i18n.js';
import { esc, icon, on, formData, showErrors, toast, confirmDialog, refreshIcons } from '../core/dom.js';
import { validate, required, isEmail } from '../core/validation.js';
import * as auth from '../services/auth.js';
import { transferGuestData, historyFor } from '../services/history.js';
import { ledger } from '../services/gamification.js';
import { favoritesOf } from '../services/library.js';
import { logo } from '../components/graphics.js';
import { avatarSVG } from '../components/avatar.js';
import { DEMO_ACCOUNTS } from '../../data/seed.js';
import { query } from './common.js';

export default function access(root) {
  const q = query();
  let tab = q.tab === 'registro' ? 'register' : 'login';
  const next = q.next || '/explorar';

  const draw = () => {
    root.innerHTML = `
    <section class="auth-page">
      <div class="auth-card">
        <div class="auth-head">
          ${logo({ name: app.operator.name })}
          <h1>${esc(t('auth.title'))}</h1>
          <p>${esc(t('auth.subtitle'))}</p>
        </div>
        <div class="tabs" role="tablist" aria-label="${esc(t('auth.tabs'))}">
          <button type="button" role="tab" id="tab-login" aria-controls="panel-login" aria-selected="${tab === 'login'}" tabindex="${tab === 'login' ? 0 : -1}" data-tab="login">${esc(t('auth.login'))}</button>
          <button type="button" role="tab" id="tab-register" aria-controls="panel-register" aria-selected="${tab === 'register'}" tabindex="${tab === 'register' ? 0 : -1}" data-tab="register">${esc(t('auth.register'))}</button>
        </div>

        <div role="tabpanel" id="panel-login" aria-labelledby="tab-login" ${tab === 'login' ? '' : 'hidden'}>
          <form class="form" data-form="login" novalidate>
            <div class="field"><label class="field-label" for="l-email">${esc(t('form.email'))}</label>
              <input id="l-email" name="email" type="email" autocomplete="username" inputmode="email" placeholder="explorador@ejemplo.cl" required></div>
            <div class="field"><label class="field-label" for="l-pass">${esc(t('form.password'))}</label>
              <input id="l-pass" name="password" type="password" autocomplete="current-password" required></div>
            <p class="form-error" data-login-error hidden role="alert"></p>
            <button type="submit" class="btn btn--primary btn--block">${icon('log-in')}<span>${esc(t('auth.login'))}</span></button>
          </form>
          <div class="demo-box">
            <p class="demo-box-title">${icon('flask-conical')}<span>${esc(t('auth.demoTitle'))}</span></p>
            <p class="muted">${esc(t('auth.demoText'))}</p>
            <dl class="demo-cred"><dt>${esc(t('form.email'))}</dt><dd><code>${esc(DEMO_ACCOUNTS.explorer.email)}</code></dd><dt>${esc(t('form.password'))}</dt><dd><code>${esc(DEMO_ACCOUNTS.explorer.password)}</code></dd></dl>
            <button type="button" class="btn btn--sm btn--outline" data-action="fill-demo">${icon('wand-sparkles')}<span>${esc(t('auth.useDemo'))}</span></button>
          </div>
        </div>

        <div role="tabpanel" id="panel-register" aria-labelledby="tab-register" ${tab === 'register' ? '' : 'hidden'}>
          <form class="form" data-form="register" novalidate>
            <div class="field"><label class="field-label" for="r-name">${esc(t('form.name'))}</label>
              <input id="r-name" name="name" type="text" autocomplete="name" maxlength="60" required></div>
            <div class="field"><label class="field-label" for="r-email">${esc(t('form.email'))}</label>
              <input id="r-email" name="email" type="email" autocomplete="email" inputmode="email" required></div>
            <div class="field"><label class="field-label" for="r-pass">${esc(t('form.passwordDemo'))}</label>
              <input id="r-pass" name="password" type="password" autocomplete="new-password" minlength="8" required aria-describedby="r-pass-hint">
              <p class="field-hint" id="r-pass-hint">${esc(t('form.passwordHint'))}</p></div>
            <div class="field"><label class="field-label" for="r-confirm">${esc(t('form.confirm'))}</label>
              <input id="r-confirm" name="confirm" type="password" autocomplete="new-password" required></div>
            <p class="notice notice--warn">${icon('shield-alert')}<span>${esc(t('auth.demoWarning'))}</span></p>
            <button type="submit" class="btn btn--primary btn--block">${icon('user-plus')}<span>${esc(t('auth.create'))}</span></button>
          </form>
        </div>

        <div class="auth-guest">
          <span class="divider"><span>${esc(t('common.or'))}</span></span>
          <button type="button" class="btn btn--ghost btn--block" data-action="guest">${icon('footprints')}<span>${esc(t('auth.guest'))}</span></button>
          <p class="muted center">${esc(t('auth.guestNote'))}</p>
        </div>
      </div>
      <aside class="auth-side" aria-hidden="true">${avatarSVG(3)}<p>${esc(t('auth.sideText'))}</p></aside>
    </section>`;
    refreshIcons(root);
  };
  draw();

  const switchTab = (name) => { tab = name; draw(); root.querySelector(`#tab-${name}`)?.focus(); };
  const offs = [
    on(root, 'click', '[data-tab]', (ev, b) => switchTab(b.dataset.tab)),
    on(root, 'keydown', '[role=tab]', (ev) => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); switchTab(tab === 'login' ? 'register' : 'login'); }
    }),
    on(root, 'click', '[data-action="fill-demo"]', () => {
      root.querySelector('#l-email').value = DEMO_ACCOUNTS.explorer.email;
      root.querySelector('#l-pass').value = DEMO_ACCOUNTS.explorer.password;
      root.querySelector('[data-form="login"] button[type=submit]').focus();
    }),
    on(root, 'click', '[data-action="guest"]', () => {
      auth.continueAsGuest();
      toast(t('auth.guestWelcome'), { type: 'info' });
      app.navigate(next);
    }),
    on(root, 'submit', 'form', async (ev, form) => {
      ev.preventDefault();
      const data = formData(form);
      const btn = form.querySelector('button[type=submit]');
      if (form.dataset.form === 'login') {
        const errors = validate(data, { email: [[required, 'form.required'], [isEmail, 'form.email']], password: [[required, 'form.required']] });
        if (!showErrors(form, translate(errors))) return;
        btn.disabled = true; btn.classList.add('is-loading');
        const guestId = auth.getSession().guestId;
        const user = await auth.login(data.email, data.password);
        btn.disabled = false; btn.classList.remove('is-loading');
        const errEl = form.querySelector('[data-login-error]');
        if (!user) { errEl.hidden = false; errEl.textContent = t('auth.invalid'); form.querySelector('#l-pass').focus(); return; }
        if (guestHasData(guestId)) {
          const ok = await confirmDialog({ title: t('auth.transferTitle'), message: t('auth.transferText'), confirmLabel: t('auth.transferYes'), cancelLabel: t('auth.transferNo'), icon: 'arrow-right-left' });
          if (ok) { transferGuestData(guestId, user.id); toast(t('auth.transferDone'), { type: 'success' }); }
        }
        toast(t('auth.welcomeBack', { name: user.name.split(' ')[0] }), { type: 'success' });
        app.navigate(next);
      } else {
        const errors = auth.registerErrors(data);
        if (!showErrors(form, translate(errors))) return;
        btn.disabled = true; btn.classList.add('is-loading');
        const guestId = auth.getSession().guestId;
        try {
          const user = await auth.register(data);
          const moved = guestHasData(guestId) ? transferGuestData(guestId, user.id) : null; // RN-09
          toast(t('auth.registered', { name: user.name.split(' ')[0] }) + (moved?.runs ? ` ${t('auth.transferredRuns', { n: moved.runs })}` : ''), { type: 'success', timeout: 6000 });
          app.navigate('/encuesta');
        } catch (err) {
          btn.disabled = false; btn.classList.remove('is-loading');
          showErrors(form, { email: t(err.name === 'DuplicateError' ? 'form.emailTaken' : 'error.save') });
        }
      }
    })
  ];
  return () => offs.forEach((f) => f());
}

function guestHasData(guestId) {
  return historyFor(guestId).length > 0 || ledger(guestId).length > 0 || favoritesOf(guestId).length > 0;
}
function translate(errors) { return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)])); }
