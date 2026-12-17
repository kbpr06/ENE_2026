// Configuración del operador: distancias de activación y velocidad de simulación; restablecimiento de la demostración.
import { app } from '../../app.js';
import { t } from '../../core/i18n.js';
import { esc, icon, on, toast, showErrors, formData, confirmDialog, refreshIcons } from '../../core/dom.js';
import * as admin from '../../services/admin.js';
import { getOperator } from '../../services/catalog.js';
import { ensureSeed } from '../../services/seeder.js';
import { DEFAULT_OPERATOR_SETTINGS } from '../../config.js';

export default function adminSettings(root, { admin: ctx }) {
  const op = getOperator(ctx.operatorId);
  const s = { ...DEFAULT_OPERATOR_SETTINGS, ...(op.settings || {}) };
  root.innerHTML = `
  <section class="admin-page">
    <header class="page-head"><div><h1>${esc(t('admin.settingsTitle'))}</h1><p class="page-lead">${esc(t('admin.settingsLead'))}</p></div></header>
    <div class="admin-cols">
      <form class="form panel" novalidate>
        <h2 class="panel-title">${icon('radar')}${esc(t('admin.activation'))}</h2>
        <div class="field"><label class="field-label" for="s-ap">${esc(t('admin.s.approach'))}</label><input id="s-ap" name="approachRadius" type="number" min="50" max="500" value="${s.approachRadius}"><p class="field-hint">${esc(t('admin.s.approachHint'))}</p></div>
        <div class="field"><label class="field-label" for="s-ar">${esc(t('admin.s.arrival'))}</label><input id="s-ar" name="arrivalRadius" type="number" min="10" max="100" value="${s.arrivalRadius}"><p class="field-hint">${esc(t('admin.s.arrivalHint'))}</p></div>
        <div class="field"><label class="field-label" for="s-sp">${esc(t('admin.s.speed'))}</label><input id="s-sp" name="simSpeedKmh" type="number" min="5" max="25" value="${s.simSpeedKmh}"><p class="field-hint">${esc(t('admin.s.speedHint'))}</p></div>
        <div class="form-actions"><button type="submit" class="btn btn--primary">${icon('save')}<span>${esc(t('common.save'))}</span></button></div>
      </form>
      <section class="panel" aria-labelledby="demo-title">
        <h2 id="demo-title" class="panel-title">${icon('database')}${esc(t('admin.demoData'))}</h2>
        <p>${esc(t('admin.demoDataText'))}</p>
        <button type="button" class="btn btn--danger" data-action="reseed">${icon('rotate-ccw')}<span>${esc(t('admin.reseed'))}</span></button>
        <h2 class="panel-title">${icon('shield-alert')}${esc(t('admin.securityTitle'))}</h2>
        <p class="muted">${esc(t('admin.securityText'))}</p>
      </section>
    </div>
  </section>`;
  refreshIcons(root);

  const offs = [
    on(root, 'submit', 'form', (ev, form) => {
      ev.preventDefault();
      const res = admin.updateOperatorSettings(ctx.operatorId, formData(form));
      if (res.errors) { showErrors(form, Object.fromEntries(Object.entries(res.errors).map(([k, v]) => [k, t(v)]))); return; }
      toast(t('admin.saved'), { type: 'success' });
    }),
    on(root, 'click', '[data-action="reseed"]', async () => {
      const ok = await confirmDialog({ title: t('admin.reseed'), message: t('admin.reseedConfirm'), danger: true, confirmLabel: t('admin.reseed'), icon: 'triangle-alert' });
      if (!ok) return;
      await ensureSeed({ force: true });
      toast(t('admin.reseedDone'), { type: 'success' });
      app.navigate('/admin');
    })
  ];
  return () => offs.forEach((f) => f());
}
