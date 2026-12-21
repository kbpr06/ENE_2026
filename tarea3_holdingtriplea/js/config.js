// Configuración general del módulo Holding Triple A.

export const STORAGE_PREFIX = 'ht_';

// Claves LocalStorage definidas en el informe técnico (Persistencia y seguridad demostrativa).
export const KEYS = Object.freeze({
  companies: 'ht_companies',
  workers: 'ht_workers',
  attendance: 'ht_attendance',
  users: 'ht_users',
  session: 'ht_session',
  settings: 'ht_settings',
  seedVersion: 'ht_seed_version'
});

export const SEED_VERSION = 1;
export const PAGE_SIZE = 10;
export const REPORT_PAGE_SIZE = 15;
export const PORTAL_URL = '../index.html';
