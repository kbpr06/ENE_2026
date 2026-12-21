// Capa de persistencia centralizada. Es el único módulo que accede a LocalStorage.
// Solo opera sobre claves ht_*; nunca utiliza clear() sobre el almacenamiento del portal.

import { STORAGE_PREFIX } from '../config.js';

const memory = new Map();
let available = null;

function backend() {
  if (available === null) {
    try {
      const probe = `${STORAGE_PREFIX}__probe`;
      globalThis.localStorage.setItem(probe, '1');
      globalThis.localStorage.removeItem(probe);
      available = true;
    } catch {
      available = false; // Navegación privada o almacenamiento bloqueado: se usa memoria.
    }
  }
  return available ? globalThis.localStorage : {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: (k) => memory.delete(k)
  };
}

export class StorageError extends Error {
  constructor(message, cause) { super(message); this.name = 'StorageError'; this.cause = cause; }
}

function assertKey(key) {
  if (!key.startsWith(STORAGE_PREFIX)) throw new StorageError(`Clave fuera del espacio de Holding Triple A: ${key}`);
}

export function isPersistent() { backend(); return available === true; }

export function has(key) { assertKey(key); return backend().getItem(key) !== null; }

/** Lee y decodifica una clave. Ante datos dañados informa el error: no reinicia silenciosamente. */
export function load(key, fallback = null) {
  assertKey(key);
  const raw = backend().getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new StorageError(`Los datos almacenados en «${key}» no son válidos.`, err);
  }
}

export function save(key, value) {
  assertKey(key);
  try {
    backend().setItem(key, JSON.stringify(value));
  } catch (err) {
    throw new StorageError('No fue posible guardar la información en este navegador.', err);
  }
  listeners.forEach((fn) => { try { fn(key); } catch { /* ignorar */ } });
}

export function remove(key) { assertKey(key); backend().removeItem(key); }

/** Colección: arreglo de objetos. Si la clave contiene otro tipo de dato se informa el error. */
export function loadList(key) {
  const rows = load(key, []);
  if (!Array.isArray(rows)) throw new StorageError(`La colección «${key}» tiene un formato inesperado.`);
  return rows;
}

/** Identificador entero estable: máximo existente + 1. */
export function nextId(rows, field) {
  return rows.reduce((max, r) => Math.max(max, Number(r[field]) || 0), 0) + 1;
}

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Solo para pruebas automatizadas. */
export function __resetForTests() { available = null; memory.clear(); }
