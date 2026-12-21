// BO-07. Identidad comercial: nombre, logotipo y color principal con vista previa (RF-08, RN-12).
import { app } from '../../app.js';
import { esc, icon, on, toast, showErrors, formData, confirmDialog, refreshIcons } from '../../core/dom.js';
import { formatNumber } from '../../core/format.js';
import { isHexColor } from '../../core/validation.js';
import { pageHeader } from '../../components/cards.js';
import { logo, illustration } from '../../components/graphics.js';
import { LOGOS, getBrand, brandPalette, saveBrand, resetBrand, applyBrand } from '../../services/brand.js';
import { SLOGAN, DEFAULT_BRAND } from '../../config.js';

export default function brand(root) {
  const draw = () => {
    const b = getBrand();
    root.innerHTML = `
    <section class="admin-page">
      ${pageHeader({ title: 'Identidad comercial', text: 'Personaliza el nombre, el logotipo y el color principal. Los cambios se reflejan en la interfaz pública sin alterar su funcionamiento.' })}
      <div class="brand-grid">
        <form class="form panel" novalidate>
          <div class="field"><label class="field-label" for="b-name">Nombre de la plataforma</label><input id="b-name" name="name" value="${esc(b.name)}" maxlength="30"></div>
          <fieldset class="fieldset"><legend>Logotipo</legend>
            <div class="logo-options">${Object.entries(LOGOS).map(([k, l]) => `<label class="logo-option"><input type="radio" name="logo" value="${k}" ${b.logo === k ? 'checked' : ''}><span>${logo({ name: '', mark: k, size: 'sm' })}<span>${esc(l)}</span></span></label>`).join('')}</div>
          </fieldset>
          <div class="field"><label class="field-label" for="b-color">Color principal</label>
            <div class="color-row"><input type="color" id="b-color-pick" value="${esc(b.color)}" aria-label="Selector de color"><input id="b-color" name="color" value="${esc(b.color)}" maxlength="7" aria-describedby="contrast-report"></div></div>
          <div class="contrast-report" id="contrast-report" aria-live="polite"></div>
          <div class="form-actions">
            <button type="button" class="btn btn--ghost" data-action="reset">${icon('rotate-ccw')}<span>Restablecer predeterminados</span></button>
            <button type="submit" class="btn btn--primary">${icon('save')}<span>Guardar y aplicar</span></button>
          </div>
        </form>
        <section class="panel brand-preview" aria-labelledby="bp-title">
          <h2 id="bp-title" class="panel-title">Vista previa</h2>
          <div class="bp-frame" data-preview></div>
          <p class="muted small">Valores predeterminados: ${esc(DEFAULT_BRAND.name)}, logotipo de bicicleta y ${esc(DEFAULT_BRAND.color)}.</p>
        </section>
      </div>
    </section>`;
    refreshIcons(root);
    updatePreview();
  };

  function current() {
    const f = root.querySelector('form');
    return { name: f.name.value.trim() || '—', logo: f.querySelector('input[name=logo]:checked')?.value || 'bike', color: f.color.value.trim() };
  }
  function updatePreview() {
    const c = current();
    const valid = isHexColor(c.color);
    const p = brandPalette(valid ? c.color : DEFAULT_BRAND.color);
    const frame = root.querySelector('[data-preview]');
    ['primary', 'onPrimary', 'ink', 'soft'].forEach((k) => frame.style.setProperty({ primary: '--brand', onPrimary: '--brand-on', ink: '--brand-ink', soft: '--brand-soft' }[k], p[k]));
    frame.innerHTML = `<div class="bp-head">${logo({ name: c.name, mark: c.logo, size: 'sm' })}</div>
      <div class="bp-hero">${illustration('city', { brand: p.primary })}</div>
      <div class="bp-body"><p class="bp-slogan">${esc(SLOGAN)}</p><span class="btn btn--primary btn--sm" aria-hidden="true">Explorar experiencias</span> <span class="bp-link">Enlace de ejemplo</span></div>`;
    const ratio = (r) => (r >= 4.5 ? `<span class="ok-text">${icon('circle-check')}AA ${formatNumber(r)}:1</span>` : `<span class="warn-text">${icon('circle-x')}${formatNumber(r)}:1</span>`);
    const report = root.querySelector('#contrast-report');
    report.innerHTML = !valid
      ? `<p class="warn-text">${icon('circle-alert')}Ingresa un color hexadecimal, por ejemplo #DE2E03.</p>`
      : `<ul class="contrast-list"><li>Texto sobre botones: ${ratio(p.buttonRatio)}</li><li>Enlaces y textos destacados: ${ratio(p.inkRatio)} <code>${esc(p.ink)}</code></li></ul>
         ${p.legible ? '' : '<p class="warn-text">Este color no permite un texto legible sobre los botones. Elige un tono más oscuro o más claro.</p>'}`;
    refreshIcons(report);
  }

  draw();
  const offs = [
    on(root, 'input', 'form', (ev) => {
      if (ev.target.id === 'b-color-pick') root.querySelector('#b-color').value = ev.target.value.toUpperCase();
      if (ev.target.id === 'b-color' && isHexColor(ev.target.value)) root.querySelector('#b-color-pick').value = ev.target.value;
      updatePreview();
    }),
    on(root, 'change', 'input[name=logo]', updatePreview),
    on(root, 'submit', 'form', (ev, form) => {
      ev.preventDefault();
      const res = saveBrand({ ...formData(form), logo: current().logo });
      if (res.errors) { showErrors(form, res.errors); return; }
      applyBrand(getBrand());
      toast('Identidad comercial guardada y aplicada.', { type: 'success' });
      app.rerender();
    }),
    on(root, 'click', '[data-action="reset"]', async () => {
      if (!(await confirmDialog({ title: 'Restablecer identidad', message: `Se restaurarán el nombre «${DEFAULT_BRAND.name}», el logotipo de bicicleta y el color ${DEFAULT_BRAND.color}.`, confirmLabel: 'Restablecer', icon: 'rotate-ccw' }))) return;
      applyBrand(resetBrand());
      toast('Identidad comercial restablecida.', { type: 'success' });
      app.rerender();
    })
  ];
  return () => offs.forEach((f) => f());
}
