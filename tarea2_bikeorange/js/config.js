// Configuración central de Bike Orange: claves de almacenamiento, catálogos y reglas del informe técnico.

export const STORAGE_PREFIX = 'bo_';
/** Versión del esquema de datos. Si cambia, los datos demostrativos se regeneran. */
export const SCHEMA_VERSION = 4;

/** Claves de LocalStorage (informe técnico, «Persistencia y seguridad demostrativa»). */
export const KEYS = Object.freeze({
  users: 'bo_users',
  session: 'bo_session',
  experiences: 'bo_experiences',
  history: 'bo_history',
  rewards: 'bo_rewards',
  settings: 'bo_settings',
  brand: 'bo_brand'
});

export const CATEGORIES = Object.freeze({ historia: 'Historia', naturaleza: 'Naturaleza', cultura: 'Cultura' });
export const TYPES = Object.freeze({ emblematicos: 'Emblemáticos', rincones: 'Rincones por descubrir' });
export const EXPLORER_TYPES = Object.freeze({ tourist: 'Turista', local: 'Ciudadano local' });
export const STATUSES = Object.freeze({ draft: 'Borrador', published: 'Publicada', unpublished: 'Despublicada' });

/** Filtro de duración del catálogo: hasta 60 minutos o más de 60 minutos. */
export const DURATION_LIMIT_MIN = 60;

/** Distancia máxima (m) entre el marcador y un punto para registrar la visita. */
export const ARRIVAL_RADIUS_M = 30;
/** Paso del control alternativo de desplazamiento (m). */
export const STEP_M = 50;

/** Recompensas (informe técnico, «Gamificación»). */
export const REWARDS = Object.freeze({ visit: 10, challenge: 20, complete: 50 });

/** Ocho niveles del avatar. */
export const LEVELS = Object.freeze([
  { level: 1, min: 0, name: 'Primer pedaleo', look: 'Ropa casual y bicicleta sencilla' },
  { level: 2, min: 100, name: 'Ciclista novato', look: 'Casco y accesorios básicos' },
  { level: 3, min: 250, name: 'Explorador urbano', look: 'Mochila y ropa deportiva' },
  { level: 4, min: 450, name: 'Descubridor', look: 'Bicicleta mejorada' },
  { level: 5, min: 700, name: 'Aventurero', look: 'Equipo avanzado' },
  { level: 6, min: 1000, name: 'Ciclista experto', look: 'Vestimenta profesional' },
  { level: 7, min: 1400, name: 'Explorador Pro', look: 'Equipamiento exclusivo' },
  { level: 8, min: 1900, name: 'Leyenda urbana', look: 'Insignias y equipo máximo' }
]);

/** Cuatro logros. Se desbloquean una vez por cuenta y no entregan puntos. */
export const ACHIEVEMENTS = Object.freeze([
  { id: 'primer-pedaleo', name: 'Primer pedaleo', text: 'Completar el primer recorrido.', icon: 'flag', metric: 'completed', target: 1 },
  { id: 'explorador', name: 'Explorador', text: 'Visitar 10 lugares distintos.', icon: 'map-pin', metric: 'places', target: 10 },
  { id: 'curioso', name: 'Curioso', text: 'Resolver correctamente 5 desafíos distintos.', icon: 'lightbulb', metric: 'challenges', target: 5 },
  { id: 'leyenda-urbana', name: 'Leyenda urbana', text: 'Alcanzar el nivel 8.', icon: 'crown', metric: 'level', target: 8 }
]);

/** Preferencias de accesibilidad (bo_settings): tamaño de texto y contraste. */
export const DEFAULT_SETTINGS = Object.freeze({ textSize: 'normal', highContrast: false });
export const TEXT_SIZES = Object.freeze({ normal: 'Normal', large: 'Grande', xlarge: 'Muy grande' });

/** Identidad comercial predeterminada (bo_brand). */
export const DEFAULT_BRAND = Object.freeze({ name: 'Bike Orange', logo: 'bike', color: '#DE2E03' });
export const SLOGAN = 'Descubre. Pedalea. Evoluciona.';
