import type { Fighter } from '../sim/types';
import type { Lit } from './light';
import type { Mood } from './look';

/** El reflejo que corre por la hoja al girarla frente a la luz. No es un aviso: quien prepara un golpe no lo lleva. */

/** De dónde le llega la luz a un arma, visto desde quien la lleva, y cuánto brilla. */
export interface Sheen { x: number; y: number; k: number }

/** Dónde cae el reflejo: `at`, de la guarda (0) a la punta (1). */
export interface Gleam { at: number; wide: number; k: number }

export const GLEAM = {
  /** Lo que se curva la hoja a ojos de la luz, en radianes: más alto, más despacio corre. */
  curve: 2.1,
  /** Media anchura, en partes de la hoja, y lo que se estira al moverse deprisa. */
  wide: 0.11, stretch: 0.1,
  /** Lo que queda con la hoja quieta. */
  still: 0.5,
  hero: 1, rest: 0.7,
  /** Lo que tarda en apagarse al armar un golpe y en volver después, en fotogramas. */
  hush: 5,
} as const;

/** Un cilindro brilla donde queda de través a la luz; la hoja, igual, y al girarla el sitio se corre hacia la punta. */
export function gleamOn(angle: number, s: Sheen, rush: number): Gleam | null {
  const n = Math.hypot(s.x, s.y);
  if (s.k <= 0.02 || n < 0.01) return null;
  const at = 0.5 + Math.asin(Math.max(-1, Math.min(1, (Math.cos(angle) * s.x + Math.sin(angle) * s.y) / n))) / GLEAM.curve;
  const wide = GLEAM.wide + GLEAM.stretch * rush;
  // Entra y sale por los extremos sin encenderse de golpe.
  const edge = Math.min(1, (at + wide) / (wide * 2), (1 + wide - at) / (wide * 2));
  if (edge <= 0) return null;
  return { at, wide, k: s.k * edge * (GLEAM.still + (1 - GLEAM.still) * rush) };
}

/** Lo que se le deja brillar. Los enemigos se apagan desde que arman hasta que el golpe ha pasado: ahí solo habla el aviso. */
export function hushed(f: Pick<Fighter, 'kind' | 'ally' | 'state' | 'attack' | 't'>, swing: number): number {
  if (f.kind === 'hero') return GLEAM.hero;
  if (f.ally || f.state !== 'attack' || !f.attack) return GLEAM.rest;
  return GLEAM.rest * Math.min(1, Math.max(0, 1 - f.t / GLEAM.hush, (f.t - swing) / GLEAM.hush));
}

/** La luz que cuenta para la hoja: la del sitio o, si lo hay cerca, la del fuego. `side`: hacia dónde mira quien la lleva. */
export function sheenOf(mood: Mood, lit: Lit, side: number, k: number): Sheen {
  const fire = Math.min(1, lit.k * 1.5);
  return { x: (mood.from * (1 - fire) + lit.side * fire) * side, y: -0.9, k: Math.min(1, k * (0.6 + 0.3 * mood.edge * (1 - fire) + 0.4 * fire)) };
}
