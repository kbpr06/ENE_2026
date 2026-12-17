// Capa de persistencia de Bike Orange.
// Única puerta de acceso a LocalStorage: una futura migración a Supabase debería reemplazar
// este módulo manteniendo la misma interfaz (list, get, insert, update, remove, getObject, setObject).

import { STORAGE_PREFIX } from '../config.js';

const memoryFallback = new Map();
let available = null;

function backend() {
  if (available === null) {
    try {
      const k = `${STORAGE_PREFIX}__probe`;
      globalThis.localStorage.setItem(k, '1');
      globalThis.localStorage.removeItem(k);
      available = true;
    } catch {
      available = false; // Modo privado o almacenamiento bloqueado: se usa memoria.
    }
  }
  return available ? globalThis.localStorage : {
    getItem: (k) => (memoryFallback.has(k) ? memoryFallback.get(k) : null),
    setItem: (k, v) => memoryFallback.set(k, String(v)),
    removeItem: (k) => memoryFallback.delete(k),
    key: (i) => [...memoryFallback.keys()][i] ?? null,
    get length() { return memoryFallback.size; }
  };
}

function assertKey(key) {
  if (!key.startsWith(STORAGE_PREFIX)) throw new Error(`Clave fuera del espacio de Bike Orange: ${key}`);
}

function read(key, fallback) {
  assertKey(key);
  const raw = backend().getItem(key);
  if (raw === null) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

function write(key, value) {
  assertKey(key);
  try {
    backend().setItem(key, JSON.stringify(value));
  } catch (err) {
    throw new StorageError('No fue posible guardar la información en este dispositivo.', err);
  }
  notify(key);
}

export class StorageError extends Error {
  constructor(message, cause) { super(message); this.name = 'StorageError'; this.cause = cause; }
}

export function isPersistent() { backend(); return available === true; }

export function uid(prefix = 'id') {
  const rnd = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rnd.replace(/-/g, '').slice(0, 16)}`;
}

/* ---------- Colecciones (arreglos de registros con id) ---------- */

export function list(key, predicate) {
  const rows = read(key, []);
  const arr = Array.isArray(rows) ? rows : [];
  return predicate ? arr.filter(predicate) : arr;
}

export function get(key, id) { return list(key).find((r) => r.id === id) ?? null; }

export function findOne(key, predicate) { return list(key).find(predicate) ?? null; }

/**
 * Inserta un registro. `unique` es una función que identifica duplicados;
 * si existe uno, se lanza un error y no se escribe nada.
 */
export function insert(key, record, { prefix = 'id', unique } = {}) {
  const rows = list(key);
  if (unique && rows.some((r) => unique(r))) throw new DuplicateError();
  const now = new Date().toISOString();
  const row = { id: record.id ?? uid(prefix), createdAt: now, ...record };
  rows.push(row);
  write(key, rows);
  return row;
}

export function update(key, id, patch) {
  const rows = list(key);
  const idx = rows.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const next = typeof patch === 'function' ? patch(structuredClone(rows[idx])) : { ...rows[idx], ...patch };
  rows[idx] = { ...next, id, updatedAt: new Date().toISOString() };
  write(key, rows);
  return rows[idx];
}

export function remove(key, predicateOrId) {
  const rows = list(key);
  const keep = rows.filter((r) => (typeof predicateOrId === 'function' ? !predicateOrId(r) : r.id !== predicateOrId));
  if (keep.length !== rows.length) write(key, keep);
  return rows.length - keep.length;
}

export function replaceAll(key, rows) { write(key, rows); }

/* ---------- Objetos simples (sesión, configuración, metadatos) ---------- */

export function getObject(key, fallback = null) {
  const v = read(key, fallback);
  return v && typeof v === 'object' && !Array.isArray(v) ? v : fallback;
}

export function setObject(key, value) { write(key, value); return value; }

export function clearKey(key) { assertKey(key); backend().removeItem(key); notify(key); }

/** Elimina todas las claves bo_* (restablecer datos demostrativos). */
export function clearAll() {
  const b = backend();
  const keys = [];
  for (let i = 0; i < b.length; i++) { const k = b.key(i); if (k && k.startsWith(STORAGE_PREFIX)) keys.push(k); }
  keys.forEach((k) => b.removeItem(k));
}

export class DuplicateError extends Error {
  constructor(message = 'El registro ya existe.') { super(message); this.name = 'DuplicateError'; }
}

/* ---------- Suscripción a cambios ---------- */
const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function notify(key) { listeners.forEach((fn) => { try { fn(key); } catch { /* ignorar */ } }); }

/** Solo para pruebas automatizadas. */
export function __resetForTests() { available = null; memoryFallback.clear(); }
