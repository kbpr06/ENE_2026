// Resguardo demostrativo de claves: SHA-256 con sal aleatoria por cuenta.
// No constituye un mecanismo de seguridad real (la verificación ocurre en el navegador).

function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256(text) {
  return toHex(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

function randomSalt() {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return toHex(bytes);
}

/** Devuelve «sal$hash». */
export async function hashPassword(password, salt = randomSalt()) {
  return `${salt}$${await sha256(`${salt}:${password}`)}`;
}

export async function verifyPassword(password, stored) {
  const [salt] = String(stored ?? '').split('$');
  if (!salt) return false;
  return (await hashPassword(password, salt)) === stored;
}
