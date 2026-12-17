// BO-10. Mi perfil: información, tipo de explorador, preferencias, estadísticas, configuración y sesión.
import { app } from '../app.js';
import { t, formatNumber } from '../core/i18n.js';
import { esc, icon, on, toast, showErrors, confirmDialog, refreshIcons } from '../core/dom.js';
import { avatarSVG } from '../components/avatar.js';
import { catLabel } from '../components/cards.js';
import * as auth from '../services/auth.js';
import { getPreferences, setProfileType } from '../services/preferences.js';
import { historyFor } from '../services/history.js';
import { userStats, levelFor } from '../services/gamification.js';
import { openAccessibilityPanel } from '../components/layout.js';
import { pageHeader } from './common.js';
import { LANG_NAMES } from '../config.js';

export default function profile(root) {
  const draw = () => {
    const user = app.user;
    const pref = getPreferences(user.id);
    const stats = userStats(user.id, historyFor(user.id));
    const lvl = levelFor(stats.points);
    const s = app.settings;
    const prefRow = (label, value) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
    root.innerHTML = `
    <section class="page">
      <div class="container">
        ${pageHeader({ eyebrow: esc(t('profile.eyebrow')), title: esc(t('profile.title')) })}
        <div class="profile-grid">
          <section class="panel profile-card" aria-labelledby="pi-title">
            <div class="profile-avatar">${avatarSVG(lvl.level, { title: t(lvl.key) })}</div>
            <h2 id="pi-title" class="sr-only">${esc(t('profile.personal'))}</h2>
            <form class="form" data-form="name" novalidate>
              <div class="field"><label class="field-label" for="p-name">${esc(t('form.name'))}</label><input id="p-name" name="name" value="${esc(user.name)}" maxlength="60" autocomplete="name"></div>
              <div class="field"><span class="field-label">${esc(t('form.email'))}</span><p class="readonly">${esc(user.email)}</p></div>
              <button type="submit" class="btn btn--outline btn--sm">${icon('save')}<span>${esc(t('common.save'))}</span></button>
            </form>
            <p class="level-line"><strong>${esc(t('evo.levelOf', { n: lvl.level }))}</strong> · ${esc(t(lvl.key))} · ${stats.points} ${esc(t('common.pts'))}</p>
            <a class="link-more" href="#/evolucion">${esc(t('nav.evolution'))}${icon('arrow-right')}</a>
          </section>

          <section class="panel" aria-labelledby="type-title">
            <h2 id="type-title" class="panel-title">${icon('user-round')}${esc(t('profile.type'))}</h2>
            <div class="segmented" role="radiogroup" aria-labelledby="type-title">
              ${['tourist', 'local'].map((p) => `<label class="seg-option"><input type="radio" name="ptype" value="${p}" ${pref?.profile === p ? 'checked' : ''}><span>${icon(p === 'tourist' ? 'luggage' : 'house')}${esc(t(`survey.profile.${p}`))}</span></label>`).join('')}
            </div>
            <h2 class="panel-title">${icon('sliders-horizontal')}${esc(t('profile.prefs'))}</h2>
            ${pref?.completed ? `<dl class="info-list compact">
              ${prefRow(t('criteria.interests'), pref.interests.length ? pref.interests.map(catLabel).join(', ') : t('profile.noPref'))}
              ${prefRow(t('criteria.time'), t(`survey.time.${pref.time}`))}
              ${prefRow(t('criteria.difficulty'), t(`survey.difficulty.${pref.difficulty}`))}
              ${prefRow(t('criteria.discovery'), t(`survey.discovery.${pref.discovery}`))}
            </dl>` : `<p class="muted">${esc(t('profile.noSurvey'))}</p>`}
            <a class="btn btn--outline btn--sm" href="#/encuesta">${icon('pencil')}<span>${esc(t(pref?.completed ? 'profile.editPrefs' : 'home.ctaPersonalize'))}</span></a>
          </section>

          <section class="panel" aria-labelledby="st-title">
            <h2 id="st-title" class="panel-title">${icon('chart-no-axes-column')}${esc(t('profile.stats'))}</h2>
            <dl class="stat-grid stat-grid--small">
              <div><dt>${esc(t('profile.routes'))}</dt><dd>${stats.totalRuns}</dd></div>
              <div><dt>${esc(t('profile.completed'))}</dt><dd>${stats.completedRoutes}</dd></div>
              <div><dt>${esc(t('profile.km'))}</dt><dd>${esc(formatNumber(stats.totalKm, 2))}</dd></div>
              <div><dt>${esc(t('profile.places'))}</dt><dd>${stats.placesDiscovered}</dd></div>
            </dl>
          </section>

          <section class="panel" aria-labelledby="cfg-title">
            <h2 id="cfg-title" class="panel-title">${icon('settings')}${esc(t('profile.config'))}</h2>
            <p>${esc(t('settings.language'))}: <strong>${esc(LANG_NAMES[s.lang])}</strong></p>
            <p class="muted small">${esc(t('profile.configText'))}</p>
            <button type="button" class="btn btn--outline btn--sm" data-action="a11y-open">${icon('accessibility')}<span>${esc(t('a11y.title'))}</span></button>
            <h2 class="panel-title">${icon('log-out')}${esc(t('profile.session'))}</h2>
            <p class="muted small">${esc(t('profile.sessionText'))}</p>
            <button type="button" class="btn btn--danger btn--sm" data-action="logout">${icon('log-out')}<span>${esc(t('profile.logout'))}</span></button>
          </section>
        </div>
      </div>
    </section>`;
    refreshIcons(root);
  };
  draw();

  const offs = [
    on(root, 'submit', '[data-form="name"]', (ev, form) => {
      ev.preventDefault();
      const name = form.name.value.trim();
      if (name.length < 2 || name.length > 60) { showErrors(form, { name: t('form.nameLength') }); return; }
      auth.updateProfile(app.user.id, { name });
      toast(t('profile.saved'), { type: 'success' });
      app.rerender();
    }),
    on(root, 'change', 'input[name="ptype"]', (ev) => {
      setProfileType(app.user.id, ev.target.value);
      toast(t('explore.profileChanged', { p: t(`survey.profile.${ev.target.value}`) }), { type: 'success' });
    }),
    on(root, 'click', '[data-action="a11y-open"]', () => openAccessibilityPanel()),
    on(root, 'click', '[data-action="logout"]', async () => {
      const ok = await confirmDialog({ title: t('profile.logout'), message: t('profile.logoutConfirm'), icon: 'log-out' });
      if (!ok) return;
      auth.logout();
      toast(t('profile.loggedOut'), { type: 'info' });
      app.navigate('/');
    })
  ];
  return () => offs.forEach((f) => f());
}
