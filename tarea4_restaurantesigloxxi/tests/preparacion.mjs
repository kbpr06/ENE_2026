// Almacenamiento en memoria para ejecutar la lógica en Node.js.
class Memoria {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
Object.defineProperty(globalThis, 'localStorage', { value: new Memoria(), configurable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: new Memoria(), configurable: true });
