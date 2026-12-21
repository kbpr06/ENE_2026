// BO-07. Listado de experiencias: crear, editar, publicar y despublicar (RF-07).
import { app } from '../../app.js';
import { esc, icon, on, openModal, confirmDialog, toast, showErrors, refreshIcons } from '../../core/dom.js';
import { formatDate } from '../../core/format.js';
import { pageHeader, catLabel } from '../../components/cards.js';
import * as admin from '../../services/admin.js';
import { publicationIssues, PUBLICATION_CHECKS } from '../../services/catalog.js';
import { STATUSES } from '../../config.js';

const STATUS_ICON = { draft: 'file-pen', published: 'globe', unpublished: 'eye-off' };
export const statusBadge = (s) => `<span class="status status--${s}">${icon(STATUS_ICON[s])}${esc(STATUSES[s])}</span>`;

/** Ventana con los requisitos pendientes de publicación. */
export function showIssues(issues) {
  return openModal({
    title: 'No es posible publicar', labelledIcon: 'circle-alert', size: 'sm',
    body: `<p>Completa estos requisitos antes de publicar:</p><ul class="issue-list">${PUBLICATION_CHECKS.filter(([k]) => issues.includes(k)).map(([, l]) => `<li>${icon('circle-x')}<span>${esc(l)}</span></li>`).join('')}</ul>`,
    actions: [{ label: 'Entendido', variant: 'primary' }]
  });
}

/** Publica o despublica con confirmación; devuelve true si el estado cambió. */
export async function changeStatus(exp, action) {
  if (action === 'unpublish' && !(await confirmDialog({ title: 'Despublicar experiencia', message: `«${exp.name}» dejará de mostrarse en el catálogo público.`, confirmLabel: 'Despublicar', icon: 'eye-off' }))) return false;
  try {
    admin.setStatus(exp.id, action);
    toast(action === 'publish' ? `«${exp.name}» está publicada en el catálogo.` : `«${exp.name}» se retiró del catálogo.`, { type: 'success' });
    return true;
  } catch (err) {
    if (err.issues) showIssues(err.issues); else toast(err.message, { type: 'error' });
    return false;
  }
}

export default function experiences(root) {
  const draw = (focusSel) => {
    const rows = admin.listExperiences();
    root.innerHTML = `
    <section class="admin-page">
      ${pageHeader({ title: 'Experiencias', text: 'Crea y edita experiencias, sus puntos y desafíos. Solo las publicadas aparecen en el catálogo.', actions: `<button type="button" class="btn btn--primary" data-action="new">${icon('plus')}<span>Nueva experiencia</span></button>` })}
      <div class="table-wrap">
        <table class="table table--admin">
          <caption class="sr-only">Experiencias registradas</caption>
          <thead><tr><th scope="col">Experiencia</th><th scope="col">Estado</th><th scope="col">Actualización</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
          <tbody>
          ${rows.length ? rows.map((e) => {
            const issues = publicationIssues(e);
            const name = esc(e.name);
            return `<tr>
              <th scope="row"><span class="cell-title">${name}</span><span class="cell-sub">${esc(e.category ? catLabel(e.category) : 'Sin categoría')} · ${e.points.length} puntos · ${e.challenges.length} desafíos${issues.length && e.status !== 'published' ? ` · <span class="warn-text">${issues.length} pendientes</span>` : ''}</span></th>
              <td>${statusBadge(e.status)}</td>
              <td>${esc(formatDate(e.updatedAt || e.createdAt))}</td>
              <td class="cell-actions">
                <a class="btn btn--sm btn--outline" href="#/admin/editor/${esc(e.id)}">${icon('pencil')}<span>Editar</span><span class="sr-only"> ${name}</span></a>
                ${e.status === 'published'
                  ? `<button type="button" class="btn btn--sm btn--ghost" data-status="unpublish" data-id="${esc(e.id)}">${icon('eye-off')}<span>Despublicar</span><span class="sr-only"> ${name}</span></button>`
                  : `<button type="button" class="btn btn--sm btn--primary" data-status="publish" data-id="${esc(e.id)}">${icon('globe')}<span>Publicar</span><span class="sr-only"> ${name}</span></button>`}
              </td></tr>`;
          }).join('') : '<tr><td colspan="4"><p class="muted center">No hay experiencias registradas.</p></td></tr>'}
          </tbody>
        </table>
      </div>
      <p class="muted small">${icon('info')}<span>Estados: borrador (en preparación), publicada (visible en el catálogo) y despublicada (retirada del catálogo).</span></p>
    </section>`;
    if (focusSel) root.querySelector(focusSel)?.focus();
    refreshIcons(root);
  };
  draw();

  const createNew = async () => {
    const id = await openModal({
      title: 'Nueva experiencia', labelledIcon: 'plus', size: 'sm',
      body: `<form class="form" novalidate><div class="field"><label class="field-label" for="n-name">Nombre</label><input id="n-name" name="name" maxlength="80" required autofocus></div><p class="muted small">Se creará como borrador. Luego completa su información, puntos y trazado.</p></form>`,
      actions: [{ label: 'Cancelar', variant: 'ghost' }, { label: 'Crear', variant: 'primary', handler: (dlg) => {
        const form = dlg.querySelector('form');
        try { return admin.createExperience({ name: form.name.value }).id; } catch (err) { showErrors(form, { name: err.message }); return false; }
      } }]
    });
    if (typeof id === 'string') { toast('Experiencia creada como borrador.', { type: 'success' }); app.navigate(`/admin/editor/${id}`); }
  };

  const offs = [
    on(root, 'click', '[data-action="new"]', createNew),
    on(root, 'click', '[data-status]', async (ev, b) => {
      const exp = admin.experience(b.dataset.id);
      if (await changeStatus(exp, b.dataset.status)) draw(`[data-id="${exp.id}"]`);
    })
  ];
  return () => offs.forEach((f) => f());
}
