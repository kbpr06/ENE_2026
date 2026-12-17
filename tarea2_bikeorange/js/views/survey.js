// BO-03. Encuesta de preferencias por pasos. Cada paso corresponde a un criterio del algoritmo.
import { app } from '../app.js';
import { t } from '../core/i18n.js';
import { esc, icon, on, toast, announce, refreshIcons } from '../core/dom.js';
import { getPreferences, savePreferences } from '../services/preferences.js';
import { CATEGORIES } from '../config.js';

const CAT_ICONS = { historia: 'landmark', cultura: 'palette', naturaleza: 'trees', gastronomia: 'utensils', arte: 'brush', arquitectura: 'building-2', descubrimiento: 'compass' };

const STEPS = [
  { key: 'profile', type: 'radio', options: [['tourist', 'luggage'], ['local', 'house']] },
  { key: 'interests', type: 'checkbox', options: CATEGORIES.map((c) => [c, CAT_ICONS[c]]) },
  { key: 'time', type: 'radio', options: [['60', 'timer'], ['90', 'clock-3'], ['120', 'clock-6'], ['180', 'sunrise'], ['any', 'infinity']] },
  { key: 'difficulty', type: 'radio', options: [['easy', 'feather'], ['moderate', 'mountain'], ['hard', 'flame'], ['any', 'shuffle']] },
  { key: 'discovery', type: 'radio', options: [['iconic', 'landmark'], ['hidden', 'gem'], ['mixed', 'git-merge'], ['any', 'shuffle']] }
];

export default function survey(root) {
  const prev = getPreferences(app.owner);
  const answers = {
    profile: prev?.profile || null, interests: [...(prev?.interests || [])],
    time: prev?.time || null, difficulty: prev?.difficulty || null, discovery: prev?.discovery || null
  };
  let step = 0;

  const label = (key, value) => {
    if (key === 'interests') return t(`cat.${value}`);
    return t(`survey.${key}.${value}`);
  };

  const draw = (focus = false) => {
    const s = STEPS[step];
    const pct = Math.round(((step + 1) / STEPS.length) * 100);
    root.innerHTML = `
    <section class="survey">
      <div class="survey-card">
        <div class="survey-top">
          <p class="eyebrow">${esc(t('survey.eyebrow'))}</p>
          <p class="survey-step" id="survey-step">${esc(t('survey.stepOf', { n: step + 1, total: STEPS.length }))}</p>
        </div>
        <div class="progress" role="progressbar" aria-labelledby="survey-step" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${step + 1}"><span style="width:${pct}%"></span></div>
        <form class="survey-form" novalidate>
          <fieldset class="choice-set">
            <legend><span class="survey-q" tabindex="-1">${esc(t(`survey.${s.key}.q`))}</span><span class="survey-hint">${esc(t(`survey.${s.key}.hint`))}</span></legend>
            <div class="choice-grid choice-grid--${s.options.length > 4 ? 'many' : 'few'}">
              ${s.options.map(([value, ic]) => {
                const checked = s.type === 'checkbox' ? answers[s.key].includes(value) : answers[s.key] === value;
                return `<label class="choice"><input type="${s.type}" name="${s.key}" value="${esc(value)}" ${checked ? 'checked' : ''}>
                  <span class="choice-box">${icon(ic, 'choice-ic')}<span class="choice-label">${esc(label(s.key, value))}</span>${s.key !== 'interests' ? `<span class="choice-desc">${esc(t(`survey.${s.key}.${value}.d`))}</span>` : ''}<span class="choice-check" aria-hidden="true">${icon('check')}</span></span></label>`;
              }).join('')}
            </div>
          </fieldset>
          <p class="form-error" data-error hidden role="alert"></p>
          <div class="survey-actions">
            <button type="button" class="btn btn--ghost" data-action="back" ${step === 0 ? 'disabled' : ''}>${icon('arrow-left')}<span>${esc(t('common.back'))}</span></button>
            <button type="button" class="btn btn--link" data-action="skip">${esc(t('survey.skip'))}</button>
            <button type="submit" class="btn btn--primary">${esc(t(step === STEPS.length - 1 ? 'survey.finish' : 'common.continue'))}${icon(step === STEPS.length - 1 ? 'check' : 'arrow-right')}</button>
          </div>
        </form>
        <p class="muted survey-foot">${icon('info')}<span>${esc(t('survey.editable'))}</span></p>
      </div>
    </section>`;
    refreshIcons(root);
    if (focus) root.querySelector('.survey-q')?.focus();
  };
  draw();

  const collect = () => {
    const s = STEPS[step];
    const inputs = [...root.querySelectorAll(`input[name="${s.key}"]`)];
    if (s.type === 'checkbox') answers[s.key] = inputs.filter((i) => i.checked).map((i) => i.value);
    else answers[s.key] = inputs.find((i) => i.checked)?.value || null;
  };

  const offs = [
    on(root, 'click', '[data-action="back"]', () => { collect(); step = Math.max(0, step - 1); draw(true); }),
    on(root, 'click', '[data-action="skip"]', () => {
      // RN-04: la encuesta puede omitirse y completarse después.
      toast(t('survey.skipped'), { type: 'info' });
      app.navigate('/explorar');
    }),
    on(root, 'submit', 'form', (ev) => {
      ev.preventDefault();
      collect();
      const s = STEPS[step];
      if (s.key === 'profile' && !answers.profile) {
        const err = root.querySelector('[data-error]');
        err.hidden = false; err.textContent = t('survey.profileRequired');
        root.querySelector('input[name="profile"]')?.focus();
        return;
      }
      if (step < STEPS.length - 1) { step++; draw(true); announce(t('survey.stepOf', { n: step + 1, total: STEPS.length })); return; }
      savePreferences(app.owner, { ...answers, completed: true });
      toast(t('survey.saved'), { type: 'success' });
      app.navigate('/explorar');
    })
  ];
  return () => offs.forEach((f) => f());
}
