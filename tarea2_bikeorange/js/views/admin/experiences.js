// BO-16. Gestión de experiencias: crear, editar, previsualizar, publicar, despublicar, archivar y restaurar.
import { app } from '../../app.js';
import { t, loc, formatDate } from '../../core/i18n.js';
import { esc, icon, on, openModal, confirmDialog, toast, refreshIcons } from '../../core/dom.js';
import * as admin from '../../services/admin.js';
import { publicationIssues, pointsOf } from '../../services/catalog.js';
import { query } from '../common.js';

const STATUS_ICON = { draft: 'file-pen', published: 'globe', unpublished: 'eye-off', archived: 'archive' };
let filter = { q: '', status: 'all' };

export function statusBadge(s) {
  return `<span class="status status--${s}">${icon(STATUS_ICON[s])}${esc(t(`expStatus.${s}`))}</span>`;
}

export default function experiences(root, { admin: ctx }) {
  const opId = ctx.operatorId;
  const draw = (focusSel) => {
    const all = admin.experiencesOf(opId);
    const rows = all.filter((e) => (filter.status === 'all' || e.status === filter.status)
      && (!filter.q || loc(e.name).toLowerCase().includes(filter.q.toLowerCase())));
    root.innerHTML = `
    <section class="admin-page">
      <header class="page-head"><div><h1>${esc(t('admin.expTitle'))}</h1><p class="page-lead">${esc(t('admin.expLead'))}</p></div>
        <div class="page-head-actions"><button type="button" class="btn btn--primary" data-action="new">${icon('plus')}<span>${esc(t('admin.newExp'))}</span></button></div></header>
      <div class="toolbar">
        <label class="search-inline">${icon('search')}<span class="sr-only">${esc(t('admin.searchExp'))}</span><input type="search" data-filter="q" value="${esc(filter.q)}" placeholder="${esc(t('admin.searchExp'))}"></label>
        <label class="field field--inline"><span class="field-label">${esc(t('admin.statusFilter'))}</span>
          <select data-filter="status">${['all', 'draft', 'published', 'unpublished', 'archived'].map((s) => `<option value="${s}" ${filter.status === s ? 'selected' : ''}>${esc(s === 'all' ? t('explore.all') : t(`expStatus.${s}`))} (${s === 'all' ? all.length : all.filter((e) => e.status === s).length})</option>`).join('')}</select></label>
      </div>
      <div class="table-wrap">
        <table class="table table--admin">
          <caption class="sr-only">${esc(t('admin.expTitle'))}</caption>
          <thead><tr><th scope="col">${esc(t('admin.col.exp'))}</th><th scope="col">${esc(t('admin.col.status'))}</th><th scope="col">${esc(t('admin.col.type'))}</th><th scope="col">${esc(t('admin.col.updated'))}</th><th scope="col"><span class="sr-only">${esc(t('admin.col.actions'))}</span></th></tr></thead>
          <tbody>
          ${rows.length ? rows.map((e) => {
            const issues = publicationIssues(e);
            const name = loc(e.name);
            const act = (a, ic, label, variant = 'ghost') => `<button type="button" class="btn btn--sm btn--${variant}" data-status-action="${a}" data-id="${esc(e.id)}">${icon(ic)}<span>${esc(label)}</span><span class="sr-only"> ${esc(name)}</span></button>`;
            return `<tr>
              <th scope="row"><span class="cell-title">${esc(name)}</span><span class="cell-sub">${esc(t('admin.nPoints', { n: pointsOf(e.id).length }))}${issues.length && e.status !== 'published' ? ` · <span class="warn-text">${esc(t('admin.nIssues', { n: issues.length }))}</span>` : ''}</span></th>
              <td>${statusBadge(e.status)}</td>
              <td>${esc(t(e.mode === 'preview' ? 'exp.preview' : 'admin.full'))}</td>
              <td>${esc(formatDate(e.updatedAt || e.createdAt))}</td>
              <td class="cell-actions">
                ${e.status !== 'archived' ? `<a class="btn btn--sm btn--outline" href="#/admin/editor/${esc(e.id)}">${icon('pencil')}<span>${esc(t('admin.edit'))}</span><span class="sr-only"> ${esc(name)}</span></a>` : ''}
                ${e.status !== 'archived' ? `<a class="btn btn--sm btn--ghost" href="#/admin/editor/${esc(e.id)}?tab=publish">${icon('eye')}<span>${esc(t('admin.preview'))}</span><span class="sr-only"> ${esc(name)}</span></a>` : ''}
                ${['draft', 'unpublished'].includes(e.status) ? act('publish', 'globe', t('admin.publish'), 'primary') : ''}
                ${e.status === 'published' ? act('unpublish', 'eye-off', t('admin.unpublish')) : ''}
                ${e.status !== 'archived' ? act('archive', 'archive', t('admin.archive')) : act('restore', 'archive-restore', t('admin.restore'), 'outline')}
              </td></tr>`;
          }).join('') : `<tr><td colspan="5"><p class="muted center">${esc(t('admin.noExp'))}</p></td></tr>`}
          </tbody>
        </table>
      </div>
      <p class="muted small">${icon('info')}<span>${esc(t('admin.statesNote'))}</span></p>
    </section>`;
    refreshIcons(root);
    if (focusSel) root.querySelector(focusSel)?.focus();
  };
  draw();

  const createNew = async () => {
    const r = await openModal({
      title: t('admin.newExp'), labelledIcon: 'plus',
      body: `<form class="form" novalidate><div class="field"><label class="field-label" for="n-name">${esc(t('admin.f.name'))}</label><input id="n-name" name="name" maxlength="80" required autofocus></div><p class="muted small">${esc(t('admin.newHint'))}</p></form>`,
      actions: [{ label: t('common.cancel'), variant: 'ghost' }, { label: t('admin.create'), variant: 'primary', handler: (dlg) => {
        const input = dlg.querySelector('#n-name');
        try { return admin.createExperience(opId, { name: input.value }).id; } catch (err) {
          dlg.querySelector('.field-error')?.remove();
          input.insertAdjacentHTML('afterend', `<p class="field-error" role="alert">${esc(t(err.message))}</p>`);
          input.setAttribute('aria-invalid', 'true'); input.focus();
          return false;
        }
      } }]
    });
    if (r && r !== true) { toast(t('admin.created'), { type: 'success' }); app.navigate(`/admin/editor/${r}`); }
  };
  if (query().nueva) setTimeout(createNew, 50);

  const offs = [
    on(root, 'click', '[data-action="new"]', createNew),
    on(root, 'input', '[data-filter="q"]', (ev) => { filter.q = ev.target.value; draw('[data-filter="q"]'); }),
    on(root, 'change', '[data-filter="status"]', (ev) => { filter.status = ev.target.value; draw('[data-filter="status"]'); }),
    on(root, 'click', '[data-status-action]', async (ev, b) => {
      const action = b.dataset.statusAction;
      const exp = admin.ownExperience(b.dataset.id, opId);
      if (['unpublish', 'archive'].includes(action)) {
        const ok = await confirmDialog({ title: t(`admin.confirm.${action}`), message: t(`admin.confirm.${action}.text`, { name: loc(exp.name) }), danger: action === 'archive', icon: action === 'archive' ? 'archive' : 'eye-off' });
        if (!ok) return;
      }
      try {
        const res = admin.changeStatus(exp.id, opId, action);
        toast(t(`admin.done.${action}`, { name: loc(exp.name), status: t(`expStatus.${res.status}`) }), { type: 'success' });
        draw();
      } catch (err) {
        if (err.issues) {
          openModal({ title: t('admin.cannotPublish'), labelledIcon: 'circle-alert', body: `<p>${esc(t('admin.cannotPublishText'))}</p><ul class="issue-list">${err.issues.map((i) => `<li>${icon('circle-x')}<span>${esc(t(i))}</span></li>`).join('')}</ul>`, actions: [{ label: t('admin.goEdit'), variant: 'primary', value: 'edit' }] })
            .then((r) => { if (r === 'edit') app.navigate(`/admin/editor/${exp.id}?tab=publish`); });
        } else toast(t(err.message), { type: 'error' });
      }
    })
  ];
  return () => offs.forEach((f) => f());
}
