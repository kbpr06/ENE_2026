// Instancia única de la audioguía para toda la aplicación (evita narraciones simultáneas entre vistas).
import { AudioGuide } from './audioguide.js';
export const guide = new AudioGuide();
