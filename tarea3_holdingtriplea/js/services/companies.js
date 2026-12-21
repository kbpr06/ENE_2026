// Empresas del holding (RN-01).
import { KEYS } from '../config.js';
import { loadList } from '../core/storage.js';

export function listCompanies() { return loadList(KEYS.companies); }

export function companyName(id, companies = listCompanies()) {
  return companies.find((c) => c.id_empresa === Number(id))?.nombre ?? 'Sin empresa';
}

export function companyExists(id) { return listCompanies().some((c) => c.id_empresa === Number(id)); }
