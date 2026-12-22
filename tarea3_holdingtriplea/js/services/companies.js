// Empresas del holding (RN-01).
import { KEYS } from '../config.js';
import { loadList } from '../core/storage.js';
import { onlyInScope } from './scope.js';

const allCompanies = () => loadList(KEYS.companies);

/** Empresas autorizadas para la sesión. */
export function listCompanies() { return onlyInScope(allCompanies()); }

export function companyName(id, companies = allCompanies()) {
  return companies.find((c) => c.id_empresa === Number(id))?.nombre ?? 'Sin empresa';
}

export function companyExists(id) { return allCompanies().some((c) => c.id_empresa === Number(id)); }
