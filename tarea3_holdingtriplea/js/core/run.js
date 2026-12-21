// Validación y normalización del RUN chileno (dígito verificador módulo 11).

/** Elimina puntos, guiones y espacios; deja la K en mayúscula. */
export function cleanRun(value) {
  return String(value ?? '').replace(/[.\s-]/g, '').toUpperCase();
}

export function computeDv(body) {
  let sum = 0;
  let factor = 2;
  for (let i = String(body).length - 1; i >= 0; i--) {
    sum += Number(String(body)[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const r = 11 - (sum % 11);
  return r === 11 ? '0' : r === 10 ? 'K' : String(r);
}

export function isValidRun(value) {
  const c = cleanRun(value);
  if (!/^\d{7,8}[0-9K]$/.test(c)) return false;
  return computeDv(c.slice(0, -1)) === c.slice(-1);
}

/** Forma almacenada: cuerpo sin puntos, guion y dígito verificador (12345678-5). */
export function normalizeRun(value) {
  const c = cleanRun(value);
  return `${c.slice(0, -1)}-${c.slice(-1)}`;
}

/** Forma visible: 12.345.678-5 */
export function formatRun(value) {
  const c = cleanRun(value);
  if (c.length < 2) return value ?? '';
  const body = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${body}-${c.slice(-1)}`;
}
