import { KINDS } from '../sim/tuning';
import type { Fighter, Kind } from '../sim/types';
import { isHeadless } from '../sim/severed';
import { p, type Pose } from './pose';

/**
 * Cómo está de pie y cómo anda cada uno: es lo que lo distingue de lejos.
 * Las proporciones (piernas, brazos, cabeza) van con su muñeco, en `rigs.ts`.
 */
export interface Stance {
  /** En guardia, sobre la postura de base. */
  rest: Partial<Pose>;
  /** Andando; sin él, anda como está. */
  walk?: Partial<Pose>;
  /** Largo del paso. El ritmo sale de él: el pie que apoya no patina. */
  len?: number;
  /** Cuánto sube y baja al andar: 1, como todos; 0, se desliza. */
  bob?: number;
  /** Se bambolea a cada paso. */
  roll?: number;
  /** Arrastra una pierna. */
  limp?: boolean;
}

/** Su paso de verdad, para lo deprisa que va: con menos, corretea; con más, flota. `run`: 0, anda; 1, corre. */
interface Tread { len: number; bob: number; run?: number }
const TREADS: Partial<Record<Kind, Tread>> = {
  hero: { len: 41, bob: 1, run: 0.75 },
  guard: { len: 30, bob: 0.9 }, soldier: { len: 29, bob: 0.9 }, captain: { len: 32, bob: 0.9 }, knight: { len: 27, bob: 1 }, archer: { len: 33, bob: 1 },
  bandit: { len: 42, bob: 0.9, run: 1 }, hunter: { len: 36, bob: 1, run: 0.45 }, torcher: { len: 30, bob: 1.3 }, lieutenant: { len: 44, bob: 1, run: 0.8 },
  cultist: { len: 32, bob: 0.8, run: 0.5 }, undead: { len: 21, bob: 1 }, priest: { len: 25, bob: 0.6 }, sorcerer: { len: 23, bob: 0.55 }, warlock: { len: 26, bob: 0.8 },
  brute: { len: 28, bob: 1.1 }, clansman: { len: 37, bob: 1.1, run: 0.3 }, warlord: { len: 36, bob: 1.1, run: 0.2 }, ape: { len: 34, bob: 1.3, run: 0.2 }, overlord: { len: 27, bob: 1.1 },
  merc: { len: 36, bob: 1, run: 0.1 }, chief: { len: 40, bob: 1, run: 0.6 }, outlaw: { len: 39, bob: 1, run: 0.5 }, general: { len: 34, bob: 1 }, usurper: { len: 36, bob: 1, run: 0.1 },
};
/** Cómo pisa ahora mismo. `back`: retrocede, a pasos cortos y sin echarse adelante; huyendo, corre. */
export function treadOf(f: Fighter, back: boolean): Required<Tread> {
  const { len, bob, run = 0 } = isHeadless(f) ? { len: 20, bob: 1 } : TREADS[f.kind] ?? { len: 30, bob: 1 };
  if (f.mood === 'flee') return { len: 44, bob: 1, run: 1 };
  return back || f.exhausted || f.mood === 'doubt' ? { len: len * 0.72, bob: bob * 0.7, run: 0 } : { len, bob, run };
}

/** Lo que avanza en el mundo con cada paso de esos. */
export const treadLong = (f: Fighter): number => 2 * treadOf(f, false).len * scaleOf(f);

const PLAIN: Stance = { rest: {}, walk: { s1: 0.2, e1: 1.2, w: 2 } };

const STANCES: Partial<Record<Kind, Stance>> = {
  // Rectos: la guardia y las tropas de línea, tiesos y con pasos medidos.
  guard: { rest: { hip: 82, lean: 0.02, s1: 0.3, e1: 1.7, w: 2.75, s2: 0.1, e2: 0.5, f1x: 14, f2x: -16 }, walk: { lean: 0.05, s1: 0.3, e1: 1.6, w: 2.7 }, len: 24, bob: 0.7 },
  soldier: { rest: { hip: 80, lean: 0.03, s1: 0.45, e1: 1.6, w: 2.95, f1x: 18, f2x: -20 }, walk: { lean: 0.1, s1: 0.45, e1: 1.5, w: 2.7 }, len: 24, bob: 0.7 },
  captain: { rest: { hip: 82, lean: -0.06, head: 0.04, s1: 0.5, e1: 1.75, w: 2.95, s2: 0.6, e2: 1.7, f1x: 22, f2x: -28 }, len: 30, bob: 0.7 },
  knight: { rest: { hip: 80, lean: 0, head: 0.04, s1: 0.5, e1: 1.55, w: 2.9, f1x: 22, f2x: -28 }, walk: { lean: 0.08, s1: 0.4, e1: 1.5, w: 1.9 }, len: 24, roll: 0.35 },
  // Agachados: los que viven de no recibir.
  bandit: { rest: { hip: 60, lean: 0.52, head: -0.42, s1: 0.75, e1: 1.6, w: 1.75, s2: -0.3, e2: 0.8, f1x: 34, f2x: -34 }, len: 30, bob: 0.5 },
  archer: { rest: { hip: 74, lean: -0.1, head: 0.06, s1: 0.75, e1: 1.15, w: 1.35, s2: 0.5, e2: 1.9, f1x: 30, f2x: -32 }, walk: { lean: 0.2, s1: 0.4, e1: 0.9, w: 1.2 } },
  hunter: { rest: { hip: 66, lean: 0.34, head: -0.28, s1: 0.1, e1: 1.3, w: 1.62, s2: 1, e2: 1.45, f1x: 38, f2x: -38 }, len: 28 },
  torcher: { rest: { hip: 72, lean: 0.24, head: -0.16, s1: 1.9, e1: 2.7, w: 2.85, s2: -0.3, e2: 0.7, f1x: 20, f2x: -30 }, len: 32, bob: 1.6 },
  lieutenant: { rest: { hip: 64, lean: 0.4, head: -0.34, s1: -0.75, e1: -0.1, w: -0.75, s2: 0.95, e2: 1.7, f1x: 38, f2x: -40 }, len: 40 },
  // Encorvados: los de Set.
  cultist: { rest: { hip: 74, lean: 0.5, head: 0.1, s1: 0.5, e1: 2.2, w: 2.5, s2: 0.7, e2: 2.1, f1x: 10, f2x: -12 }, len: 12, bob: 0.15 },
  undead: { rest: { hip: 72, lean: 0.42, head: 0.42, s1: 1.15, e1: 1.6, w: 1.4, s2: -0.1, e2: 0.1, f1x: 18, f2x: -34 }, len: 20, limp: true },
  priest: { rest: { hip: 82, lean: -0.08, head: 0.06, s1: 0.75, e1: 1.35, w: 2.95, s2: 1.5, e2: 2.6, f1x: 12, f2x: -14 }, len: 14, bob: 0.15 },
  sorcerer: { rest: { hip: 82, lean: 0.02, head: 0.1, s1: 0.5, e1: 1.3, w: 3.05, s2: 1.1, e2: 2.7, f1x: 8, f2x: -10 }, len: 10, bob: 0 },
  warlock: { rest: { hip: 76, lean: 0.46, head: -0.36, s1: 0.95, e1: 1.55, w: 3, s2: 0.2, e2: 2, f1x: 16, f2x: -20 }, len: 16, bob: 0.4 },
  // Pesados: ocupan sitio.
  brute: { rest: { hip: 76, lean: 0.28, head: -0.2, s1: -0.35, e1: 0.35, w: 0.75, s2: 0.6, e2: 1.3, f1x: 38, f2x: -40 }, len: 26, roll: 1 },
  clansman: { rest: { hip: 78, lean: -0.04, head: -0.04, s1: 0.3, e1: 2.45, w: 3.95, s2: 0.1, e2: 0.9, f1x: 32, f2x: -34 }, len: 32, roll: 0.5 },
  warlord: { rest: { hip: 72, lean: 0.2, head: -0.2, s1: 0.95, e1: 1.9, w: 2.5, s2: -0.6, e2: 0.2, f1x: 40, f2x: -42 }, len: 34, roll: 0.7 },
  ape: { rest: { hip: 66, lean: 0.6, head: -0.5, s1: 0.45, e1: 0.2, w: 0.2, s2: 0.2, e2: 0.1, f1x: 28, f2x: -30 }, walk: { lean: 0.62, s1: 0.5, e1: 0.4, w: 0.4 } },
  overlord: { rest: { hip: 80, lean: -0.16, head: 0.14, s1: 0.1, e1: 1, w: 1.45, f1x: 34, f2x: -30 }, walk: { lean: -0.06, s1: 0.1, e1: 1, w: 1.5 }, len: 24, roll: 0.9 },
  // Con maneras propias.
  merc: { rest: { hip: 76, lean: 0.12, head: -0.04, s1: -0.25, e1: 0.45, w: 0.95, s2: 0.75, e2: 1.8, f1x: 32, f2x: -30 }, walk: { lean: 0.2, s1: -0.1, e1: 0.6, w: 1.2 }, len: 34 },
  chief: { rest: { hip: 74, lean: -0.14, head: 0.12, s1: 0, e1: 0.7, w: 1.1, s2: -0.35, e2: 1.2, f1x: 36, f2x: -30 }, walk: { lean: 0.02, s1: 0, e1: 0.7, w: 1.2 }, len: 36, roll: 0.6 },
  outlaw: { rest: { hip: 72, lean: -0.08, head: 0.08, s1: 1.15, e1: 1.5, w: 1.72, s2: -1, e2: -1.9, f1x: 40, f2x: -30 }, walk: { lean: 0.12, s1: 0.9, e1: 1.4, w: 1.7 }, len: 30 },
  general: { rest: { hip: 80, lean: -0.02, head: 0.02, s1: 0.8, e1: 1.25, w: 0.08, s2: 1, e2: 1.35, f1x: 26, f2x: -28 }, walk: { lean: 0.08, s1: 0.3, e1: 1.1, w: 1.35, s2: 0.2, e2: 1.1 }, len: 32, roll: 0.4 },
  usurper: { rest: { hip: 82, lean: -0.12, head: 0.14, s1: 0.4, e1: 0.75, w: 0.55, s2: -0.4, e2: 0.9, f1x: 24, f2x: -20 }, walk: { lean: -0.02, s1: 0.2, e1: 0.8, w: 1.1 }, len: 34 },
};

/** Sin cabeza anda a tientas, con las manos por delante. */
const BLIND: Stance = { rest: { hip: 72, lean: 0.3, s1: 1.25, e1: 1.75, w: 2.1, s2: 1.55, e2: 1.75, f1x: 30, f2x: -26 }, len: 18, roll: 1 };

export const stanceOf = (f: Pick<Fighter, 'kind' | 'stage'>): Stance => (isHeadless(f as Fighter) ? BLIND : STANCES[f.kind] ?? PLAIN);

/** Su guardia, sobre la postura de base. */
export const restOf = (kind: Kind): Pose => p((STANCES[kind] ?? PLAIN).rest);

export const scaleOf = (f: Pick<Fighter, 'kind' | 'z'>): number => KINDS[f.kind].scale * (0.93 + (f.z / 110) * 0.12);

/** Media zancada según cómo va: huyendo, sin aliento, con miedo, de puntillas o a su paso. */
export const strideOf = (f: Fighter): number =>
  f.state === 'sneak' ? 20 : f.mood === 'flee' ? 40 : f.exhausted || f.mood === 'doubt' ? 20 : stanceOf(f).len ?? 30;

/** Lo que avanza en el mundo con cada paso: cada vez que lo recorre, un pie toca el suelo. */
export const paceOf = (f: Fighter): number => 2 * strideOf(f) * scaleOf(f);
