// Configuración central de Bike Orange: claves, reglas y tablas del documento técnico.

export const STORAGE_PREFIX = 'bo_';
export const SEED_VERSION = 3;

/** Colecciones de LocalStorage (documento técnico, sección 8). bo_meta es complementaria: versión de datos. */
export const KEYS = Object.freeze({
  operators: 'bo_operators',
  users: 'bo_users',
  session: 'bo_session',
  preferences: 'bo_preferences',
  experiences: 'bo_experiences',
  points: 'bo_points',
  narrations: 'bo_narrations',
  challenges: 'bo_challenges',
  favorites: 'bo_favorites',
  activeRoute: 'bo_active_route',
  history: 'bo_history',
  guestHistory: 'bo_guest_history',
  rewards: 'bo_rewards',
  achievements: 'bo_achievements',
  reviews: 'bo_reviews',
  settings: 'bo_settings',
  meta: 'bo_meta'
});

export const LANGS = ['es', 'en', 'pt'];
export const LANG_NAMES = { es: 'Español', en: 'English', pt: 'Português' };
export const SPEECH_LANG = { es: 'es-CL', en: 'en-US', pt: 'pt-BR' };

export const CATEGORIES = ['historia', 'cultura', 'naturaleza', 'gastronomia', 'arte', 'arquitectura', 'descubrimiento'];
export const DIFFICULTIES = ['easy', 'moderate', 'hard'];
export const AUDIENCES = ['tourist', 'local', 'both'];
export const DISCOVERY = ['iconic', 'hidden', 'mixed'];

/** Ponderaciones del algoritmo de recomendaciones (sección 2.1). */
export const WEIGHTS = Object.freeze({ interests: 0.40, profile: 0.20, time: 0.15, difficulty: 0.15, discovery: 0.10 });

/** Clasificación de coincidencia (sección 2.2). */
export const MATCH_LEVELS = [
  { min: 80, key: 'match.high' },
  { min: 60, key: 'match.recommended' },
  { min: 40, key: 'match.moderate' },
  { min: 0, key: 'match.alternative' }
];

/** Distancias de activación por defecto (sección 4.2). Configurables por operador. */
export const DEFAULT_OPERATOR_SETTINGS = Object.freeze({ approachRadius: 150, arrivalRadius: 30, simSpeedKmh: 12 });

/** Recompensas (sección 6.1). */
export const REWARDS = Object.freeze({ visit: 10, challenge: 20, special: 15, complete: 50, allChallenges: 25 });

/** Niveles del avatar (sección 6.2). */
export const LEVELS = [
  { level: 1, key: 'level.1', min: 0 },
  { level: 2, key: 'level.2', min: 100 },
  { level: 3, key: 'level.3', min: 250 },
  { level: 4, key: 'level.4', min: 450 },
  { level: 5, key: 'level.5', min: 700 },
  { level: 6, key: 'level.6', min: 1000 },
  { level: 7, key: 'level.7', min: 1400 },
  { level: 8, key: 'level.8', min: 1900 }
];

/** Logros (sección 6.4). La condición se evalúa sobre las estadísticas agregadas del usuario. */
export const ACHIEVEMENTS = [
  { id: 'first-ride', icon: 'flag', target: 1, metric: 'completedRoutes' },
  { id: 'urban-explorer', icon: 'map-pin', target: 10, metric: 'placesDiscovered' },
  { id: 'no-corner-left', icon: 'map', target: 25, metric: 'placesDiscovered' },
  { id: 'curious-mind', icon: 'lightbulb', target: 5, metric: 'challengesSolved' },
  { id: 'city-sage', icon: 'graduation-cap', target: 15, metric: 'challengesSolved' },
  { id: 'time-traveler', icon: 'landmark', target: 3, metric: 'completedHistory' },
  { id: 'nature-lover', icon: 'trees', target: 3, metric: 'completedNature' },
  { id: 'flavor-explorer', icon: 'utensils', target: 3, metric: 'completedFood' },
  { id: 'hidden-treasure', icon: 'gem', target: 5, metric: 'specialsFound' },
  { id: 'two-wheels', icon: 'bike', target: 25, metric: 'totalKm' },
  { id: 'great-adventurer', icon: 'mountain', target: 10, metric: 'completedRoutes' },
  { id: 'city-legend', icon: 'crown', target: 8, metric: 'level' }
];

/** Conservación de resultados de invitados (RN-08). */
export const GUEST_RETENTION_MS = 24 * 60 * 60 * 1000;

/** Regla documentada para futura implementación (RN-10). No se aplica en el prototipo. */
export const ACTIVE_ROUTE_INACTIVITY_MS_FUTURE = 2 * 60 * 60 * 1000;

export const AUDIO_MODES = ['full', 'points', 'manual', 'off'];
export const NARRATION_TYPES = ['welcome', 'segment', 'approach', 'arrival', 'final'];

export const DEFAULT_SETTINGS = Object.freeze({
  lang: 'es', textSize: 'normal', highContrast: false, highlightLinks: false, reduceMotion: false,
  operatorId: 'op_bikeorange'
});
