// BO-18. Identidad comercial: personalización sin modificar la lógica (RN-63) y control de legibilidad.
import { app } from '../../app.js';
import { t, loc, formatNumber } from '../../core/i18n.js';
import { esc, icon, on, toast, showErrors, formData, confirmDialog, refreshIcons } from '../../core/dom.js';
import { isHexColor } from '../../core/validation.js';
import * as admin from '../../services/admin.js';
import { getOperator } from '../../services/catalog.js';
import { brandPalette, applyBrand } from '../../services/settings.js';
import { logo, illustration } from '../../components/graphics.js';

const HEROES = ['city', 'park', 'historia', 'naturaleza', 'cultura', 'arte'];

export default function brand(root, { admin: ctx }) {
  const opId = ctx.operatorId;
  const draw = () => {
    const op = getOperator(opId);
    root.innerHTML = `
    <section class="admin-page">
      <header class="page-head"><div><h1>${esc(t('admin.brandTitle'))}</h1><p class="page-lead">${esc(t('admin.brandLead'))}</p></div></header>
      <div class="brand-grid">
        <form class="form panel" novalidate>
          <div class="field"><label class="field-label" for="b-name">${esc(t('admin.b.name'))}</label><input id="b-name" name="name" value="${esc(op.name)}" maxlength="30"></div>
          <div class="field"><label class="field-label" for="b-slogan">${esc(t('admin.b.slogan'))}</label><input id="b-slogan" name="slogan" value="${esc(op.slogan.es)}" maxlength="60"></div>
          <div class="field"><label class="field-label" for="b-color">${esc(t('admin.b.color'))}</label>
            <div class="color-row"><input type="color" id="b-color-pick" value="${esc(op.primaryColor)}" aria-label="${esc(t('admin.b.colorPick'))}"><input id="b-color" name="primaryColor" value="${esc(op.primaryColor)}" maxlength="7" pattern="#[0-9A-Fa-f]{6}" aria-describedby="contrast-report"></div></div>
          <div class="contrast-report" id="contrast-report" aria-live="polite"></div>
          <div class="field"><label class="field-label" for="b-hero">${esc(t('admin.b.hero'))}</label><select id="b-hero" name="hero">${HEROES.map((h) => `<option value="${h}" ${op.hero === h ? 'selected' : ''}>${esc(t(`cover.${h}`))}</option>`).join('')}</select></div>
          <div class="field"><label class="field-label" for="b-desc">${esc(t('admin.b.description'))}</label><textarea id="b-desc" name="description" rows="2" maxlength="200">${esc(op.description.es)}</textarea></div>
          <fieldset class="fieldset"><legend>${esc(t('admin.b.contact'))}</legend>
            <div class="field"><label class="field-label" for="b-email">${esc(t('form.email'))}</label><input id="b-email" name="email" type="email" value="${esc(op.contact?.email || '')}"></div>
            <div class="field"><label class="field-label" for="b-phone">${esc(t('admin.b.phone'))}</label><input id="b-phone" name="phone" value="${esc(op.contact?.phone || '')}"></div>
            <div class="field"><label class="field-label" for="b-web">${esc(t('admin.b.web'))}</label><input id="b-web" name="web" value="${esc(op.contact?.web || '')}"></div>
          </fieldset>
          <div class="form-actions">
            <button type="button" class="btn btn--ghost" data-action="reset">${icon('rotate-ccw')}<span>${esc(t('admin.b.reset'))}</span></button>
            <button type="submit" class="btn btn--primary">${icon('save')}<span>${esc(t('common.save'))}</span></button>
          </div>
        </form>
        <section class="panel brand-preview" aria-labelledby="bp-title">
          <h2 id="bp-title" class="panel-title">${esc(t('admin.b.preview'))}</h2>
          <div class="bp-frame" data-preview></div>
          <p class="muted small">${esc(t('admin.b.previewNote'))}</p>
        </section>
      </div>
    </section>`;
    refreshIcons(root);
    updatePreview();
  };

  function current() {
    const f = root.querySelector('form');
    return { name: f.name.value.trim() || '—', slogan: f.slogan.value.trim(), color: f.primaryColor.value.trim(), hero: f.hero.value };
  }
  function updatePreview() {
    const c = current();
    const valid = isHexColor(c.color);
    const p = brandPalette(valid ? c.color : '#DE2E03');
    const frame = root.querySelector('[data-preview]');
    frame.style.setProperty('--brand', p.primary); frame.style.setProperty('--brand-on', p.onPrimary);
    frame.style.setProperty('--brand-ink', p.ink); frame.style.setProperty('--brand-soft', p.soft);
    frame.innerHTML = `<div class="bp-head">${logo({ name: c.name, size: 'sm' })}</div>
      <div class="bp-hero">${illustration(c.hero, { brand: p.primary })}</div>
      <div class="bp-body"><p class="bp-slogan">${esc(c.slogan)}</p><span class="btn btn--primary btn--sm" aria-hidden="true">${esc(t('home.ctaExplore'))}</span> <a class="bp-link" tabindex="-1">${esc(t('admin.b.sampleLink'))}</a></div>`;
    const ok = (r) => (r >= 4.5 ? `<span class="ok-text">${icon('circle-check')}AA ${formatNumber(r)}:1</span>` : `<span class="warn-text">${icon('circle-x')}${formatNumber(r)}:1</span>`);
    root.querySelector('#contrast-report').innerHTML = !valid
      ? `<p class="warn-text">${icon('circle-alert')}${esc(t('admin.err.color'))}</p>`
      : `<ul class="contrast-list"><li>${esc(t('admin.b.btnText'))}: ${ok(p.buttonRatio)}</li><li>${esc(t('admin.b.linkText'))}: ${ok(p.inkRatio)} <code>${esc(p.ink)}</code></li></ul>
         ${p.legible ? '' : `<p class="warn-text">${esc(t('admin.err.contrast'))}</p>`}`;
    refreshIcons(root.querySelector('#contrast-report'));
  }

  draw();
  const offs = [
    on(root, 'input', 'form', (ev) => {
      if (ev.target.id === 'b-color-pick') root.querySelector('#b-color').value = ev.target.value.toUpperCase();
      if (ev.target.id === 'b-color' && isHexColor(ev.target.value)) root.querySelector('#b-color-pick').value = ev.target.value;
      updatePreview();
    }),
    on(root, 'change', '#b-hero', updatePreview),
    on(root, 'submit', 'form', (ev, form) => {
      ev.preventDefault();
      const res = admin.updateBrand(opId, formData(form));
      if (res.errors) { showErrors(form, Object.fromEntries(Object.entries(res.errors).map(([k, v]) => [k, t(v)]))); return; }
      applyBrand(res.operator);
      toast(t('admin.b.saved'), { type: 'success' });
      app.rerender();
    }),
    on(root, 'click', '[data-action="reset"]', async () => {
      if (!(await confirmDialog({ title: t('admin.b.reset'), message: t('admin.b.resetText'), icon: 'rotate-ccw' }))) return;
      applyBrand(admin.resetBrand(opId));
      toast(t('admin.b.resetDone'), { type: 'success' });
      app.rerender();
    })
  ];
  return () => offs.forEach((f) => f());
}
