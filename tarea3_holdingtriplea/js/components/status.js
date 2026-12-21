// Etiquetas de estado: siempre con texto, el color solo refuerza (RNF-02).
import { escapeHtml } from '../core/format.js';
import { STATUS } from '../services/attendance.js';

const CLASS = {
  [STATUS.EN_JORNADA]: 'shift',
  [STATUS.FINALIZADA]: 'done',
  [STATUS.SIN_REGISTRO]: 'none',
  [STATUS.SIN_SALIDA]: 'warn',
  Activo: 'done',
  Inactivo: 'off'
};

export function badge(text, extra = '') {
  return `<span class="badge badge--${CLASS[text] ?? 'off'}"><span class="badge__dot" aria-hidden="true"></span>${escapeHtml(text)}${extra ? ` <span class="badge__extra">${escapeHtml(extra)}</span>` : ''}</span>`;
}
