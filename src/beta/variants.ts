import type { Tuning } from '../sim/tuning';

/**
 * Lo que está por decidir jugando con gente. El juego normal no lleva nada de esto: se prueba con `?beta&prueba=respiro`, o varias
 * con comas. Qué se ha medido y qué se espera de cada una está en `docs/beta/equilibrio.md`.
 */
export const VARIANTS = {
  /** El capitán del callejón avisa un poco más. */
  aviso: { firstBoss: 1.2 },
  /** Un jefe que ya te ha tumbado dos veces descansa más y pega menos, y más con cada caída, hasta la cuarta. */
  respiro: { bossMercy: 1 },
  /** Repetir el golpe pesado cansa antes. */
  pesado: { heavyCost: 1.35 },
  /** El último jefe aguanta y pega más. */
  final: { lastBoss: 2 },
} as const satisfies Record<string, Partial<Tuning>>;

export type VariantId = keyof typeof VARIANTS;

/** Las que pide la dirección, sin repetir y en su orden de siempre. Lo que no exista no cuenta. */
export function variantsFrom(q: URLSearchParams): VariantId[] {
  if (!q.has('beta')) return [];
  const asked = (q.get('prueba') ?? '').toLowerCase().split(',').map((s) => s.trim());
  return (Object.keys(VARIANTS) as VariantId[]).filter((id) => asked.includes(id));
}

export const changesOf = (ids: readonly VariantId[]): Partial<Tuning> => Object.assign({}, ...ids.map((id) => VARIANTS[id]));
