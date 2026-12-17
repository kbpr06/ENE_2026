// Algoritmo de recomendaciones ponderadas (documento técnico, sección 2). Funciones puras.
import { WEIGHTS, MATCH_LEVELS } from '../config.js';

const DIFF = { easy: 1, moderate: 2, hard: 3 };

/**
 * Criterios de coincidencia entre 0 y 1. "any" (sin preferencia) es compatible con cualquier alternativa.
 * Decisiones complementarias (no fijadas en el documento técnico, documentadas en el README):
 *  - Perfil: público igual = 1; "ambos" = 0,8; público opuesto = 0,2.
 *  - Tiempo: si la duración cabe en el tiempo disponible = 1; si lo excede, disminuye proporcionalmente.
 *  - Dificultad: igual = 1; un nivel de diferencia = 0,5; dos niveles = 0.
 *  - Descubrimiento: igual = 1; preferencia o experiencia "mixta" = 0,6; opuesta = 0.
 */
export const criteria = {
  interests(pref, exp) {
    const sel = pref.interests || [];
    if (!sel.length) return 1;
    const cats = new Set(exp.categories || []);
    return sel.filter((i) => cats.has(i)).length / sel.length;
  },
  profile(pref, exp) {
    if (!pref.profile || pref.profile === 'any') return 1;
    if (exp.audience === pref.profile) return 1;
    if (exp.audience === 'both') return 0.8;
    return 0.2;
  },
  time(pref, exp) {
    if (!pref.time || pref.time === 'any') return 1;
    const available = Number(pref.time);
    const d = Number(exp.durationMin) || 0;
    if (d <= available) return 1;
    return Math.max(0, 1 - (d - available) / available);
  },
  difficulty(pref, exp) {
    if (!pref.difficulty || pref.difficulty === 'any') return 1;
    const gap = Math.abs((DIFF[pref.difficulty] ?? 1) - (DIFF[exp.difficulty] ?? 1));
    return gap === 0 ? 1 : gap === 1 ? 0.5 : 0;
  },
  discovery(pref, exp) {
    if (!pref.discovery || pref.discovery === 'any') return 1;
    if (pref.discovery === exp.discovery) return 1;
    if (pref.discovery === 'mixed' || exp.discovery === 'mixed') return 0.6;
    return 0;
  }
};

/** Calcula la coincidencia (0-100) y el desglose por criterio. */
export function score(pref, exp) {
  const breakdown = Object.entries(WEIGHTS).map(([key, weight]) => {
    const match = criteria[key](pref, exp);
    return { key, weight, match, contribution: match * weight * 100 };
  });
  const total = Math.round(breakdown.reduce((s, b) => s + b.contribution, 0) * 10) / 10;
  return { total, breakdown, level: classify(total) };
}

export function classify(total) { return MATCH_LEVELS.find((l) => total >= l.min).key; }

/**
 * Ordena el catálogo de mayor a menor coincidencia sin eliminar ninguna experiencia (RN-12).
 * Sin encuesta (RN-16) se usan recomendaciones generales por popularidad.
 */
export function rank(experiences, pref, popularity = () => 0) {
  if (!pref || !pref.completed) {
    return experiences
      .map((exp) => ({ exp, score: null, popularity: popularity(exp) }))
      .sort((a, b) => b.popularity - a.popularity);
  }
  return experiences
    .map((exp) => ({ exp, score: score(pref, exp), popularity: popularity(exp) }))
    .sort((a, b) => b.score.total - a.score.total || b.popularity - a.popularity);
}

/** RN-14: descubrimiento prioriza experiencias no realizadas y lugares poco conocidos. */
export function discoverNew(ranked, doneIds) {
  const done = new Set(doneIds);
  return [...ranked]
    .filter((r) => !done.has(r.exp.id))
    .sort((a, b) => (b.exp.discovery === 'hidden') - (a.exp.discovery === 'hidden') || (b.score?.total ?? 0) - (a.score?.total ?? 0));
}
