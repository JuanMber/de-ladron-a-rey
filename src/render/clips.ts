import type { AttackId, Kind } from '../sim/types';
import { p, type Pose } from './pose';

/**
 * Golpes contados por poses, no por un principio y un final.
 * El tiempo va por fases: 0 empieza, 1 da, 2 deja de dar y 3 ha acabado. Así el contacto cae
 * siempre donde manda la simulación, dure lo que dure la preparación.
 */
export interface Clip {
  keys: readonly Key[];
  /** Los pasos que da: qué pie, cuándo se levanta, cuándo pisa y dónde, respecto al cuerpo ya parado. */
  steps: readonly Step[];
  /** No pisa: los pies van donde diga cada pose. */
  loose?: true;
  /** Mientras da, va corriendo: los pies son los de la carrera. */
  run?: true;
}
export interface Key { at: number; pose: Pose }
/** `home`: vuelve a donde lo tiene en guardia. */
export interface Step { at: number; by: number; foot: 0 | 1; x: number; high?: number; home?: true }

export function phaseOf(t: number, windup: number, active: number, total: number): number {
  if (t <= windup) return t / windup;
  if (t <= windup + active) return 1 + (t - windup) / active;
  return Math.min(3, 2 + (t - windup - active) / Math.max(1, total - windup - active));
}

/** Los pies van aparte: pisan en el suelo, no en la postura. */
export const FEET = ['f1x', 'f1y', 'f1z', 'f2x', 'f2y', 'f2z'] as const;
const BODY = ['hip', 'hx', 'lean', 'head', 's1', 'e1', 's2', 'e2', 'w', 'tw', 'rot', 'lift'] as const;

const WHOLE = [...BODY, ...FEET] as const;

/** La postura en una fase, saliendo de `from` y pasando por cada pose sin frenar en ninguna ni pasarse. `rest`: en qué guardia acaba. */
export function poseAt(clip: Clip, phase: number, from: Pose, rest?: Pose): Pose {
  const keys: readonly Key[] = [{ at: 0, pose: from }, ...clip.keys.map((q) => (q === REST && rest ? { at: 3, pose: rest } : q))];
  return curve(keys, phase, clip.loose ? WHOLE : BODY, { ...from });
}
/** Pasa por todas las poses sin pararse en ninguna: cada número, por su curva. Los que no estén en `channels` se quedan como en `out`. */
export function curve<T extends Record<C, number>, C extends string>(keys: readonly { at: number; pose: T }[], phase: number, channels: readonly C[], out: T): T {
  let i = 0;
  while (i < keys.length - 2 && phase > keys[i + 1]!.at) i++;
  const [a, b] = [keys[i]!, keys[i + 1]!];
  const [before, after] = [keys[i - 1], keys[i + 2]];
  const h = b.at - a.at;
  const u = Math.max(0, Math.min(1, (phase - a.at) / h));
  const to: Record<C, number> = out;
  for (const c of channels) {
    const d = (b.pose[c] - a.pose[c]) / h;
    const m0 = before ? slope((a.pose[c] - before.pose[c]) / (a.at - before.at), d) : 0;
    const m1 = after ? slope(d, (after.pose[c] - b.pose[c]) / (after.at - b.at)) : 0;
    const [u2, u3] = [u * u, u * u * u];
    to[c] = (2 * u3 - 3 * u2 + 1) * a.pose[c] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b.pose[c] + (u3 - u2) * h * m1;
  }
  return out;
}
/** Media armónica: con dos tramos en sentidos contrarios, para; si no, sigue sin pasarse. */
const slope = (a: number, b: number): number => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));

export const k = (at: number, o: Partial<Pose>): Key => ({ at, pose: p(o) });
export const REST = k(3, {});
/** El pie de delante y luego el de atrás, de vuelta a la guardia. */
const back = (from: number): Step[] => [{ at: from, by: from + 0.28, foot: 0, x: 24, home: true }, { at: from + 0.3, by: from + 0.55, foot: 1, x: -26, home: true }];

/** De arriba abajo: se carga atrás, la cadera sale primero y la hoja llega la última. */
const heavy: Clip = {
  keys: [
    k(0.2, { hip: 70, hx: -5, lean: 0.24, head: 0.08, s1: -0.15, e1: 0.85, w: 1.75, s2: 0.35, e2: 1.3, tw: -0.25 }),
    k(0.5, { hip: 81, hx: -13, lean: -0.2, head: 0.16, s1: 2.35, e1: 3.25, w: 3.9, s2: 2.1, e2: 3.1, tw: -0.6 }),
    k(0.78, { hip: 86, hx: -17, lean: -0.43, head: 0.25, s1: 3.05, e1: 4.1, w: 4.95, s2: 2.8, e2: 3.7, tw: -0.95 }),
    k(0.89, { hip: 77, hx: 3, lean: -0.3, head: 0.12, s1: 3.0, e1: 4.15, w: 5.1, s2: 2.75, e2: 3.7, tw: -0.5 }),
    k(1, { hip: 59, hx: 24.5, lean: 0.74, head: -0.32, s1: 1.02, e1: 1.09, w: 1.12, s2: 0.88, e2: 1.1, tw: 0.35 }),
    k(1.6, { hip: 53, hx: 29, lean: 0.95, head: -0.42, s1: 0.68, e1: 0.72, w: 0.52, s2: 0.5, e2: 0.7, tw: 0.8 }),
    k(2.1, { hip: 51, hx: 32, lean: 1.02, head: -0.36, s1: 0.42, e1: 0.5, w: 0.22, s2: 0.3, e2: 0.5, tw: 0.95 }),
    k(2.4, { hip: 58, hx: 24, lean: 0.8, head: -0.26, s1: 0.22, e1: 0.62, w: 0.42, s2: 0.15, e2: 0.7, tw: 0.6 }),
    k(2.7, { hip: 73, hx: 6, lean: 0.34, head: -0.08, s1: 0.2, e1: 1.1, w: 1.35, s2: 0.3, e2: 1.4, tw: 0.1 }),
    REST,
  ],
  steps: [
    { at: 0.06, by: 0.3, foot: 1, x: -36, high: 5 }, { at: 0.34, by: 0.58, foot: 0, x: 10, high: 5 },
    { at: 0.8, by: 1, foot: 0, x: 47, high: 11 }, { at: 1.1, by: 2.15, foot: 1, x: -36, high: 3 }, ...back(2.4),
  ],
};

const lightSteps = (front: number, rear: number): Step[] => [{ at: 0.45, by: 1, foot: 0, x: front, high: 7 }, { at: 1.1, by: 2.1, foot: 1, x: rear, high: 3 }, ...back(2.4)];

const chop: Clip = {
  keys: [
    k(0.36, { hip: 76, hx: -5, lean: 0.02, s1: 1.7, e1: 2.8, w: 3.2, s2: 0.8, e2: 1.7, tw: -0.4 }),
    k(0.68, { hip: 81, hx: -8, lean: -0.17, s1: 2.75, e1: 3.75, w: 4.4, s2: 0.9, e2: 1.6, tw: -0.8 }),
    k(0.82, { hip: 75, hx: 5, lean: 0.06, s1: 2.45, e1: 3.3, w: 3.9, s2: 0.4, e2: 1.1, tw: -0.3 }),
    k(1, { hip: 70, hx: 12, lean: 0.41, s1: 1.2, e1: 1.39, w: 1.27, s2: -0.7, e2: -0.1, tw: 0.5 }),
    k(1.7, { hip: 67, hx: 19, lean: 0.52, head: -0.14, s1: 0.72, e1: 0.8, w: 0.52, s2: -1, e2: -0.4, tw: 0.9 }),
    k(2.3, { hip: 69, hx: 17, lean: 0.46, head: -0.12, s1: 0.4, e1: 0.62, w: 0.3, s2: -0.7, e2: 0, tw: 0.8 }),
    k(2.65, { hip: 75, hx: 7, lean: 0.27, s1: 0.28, e1: 1.05, w: 1.3, s2: 0.1, e2: 1.1, tw: 0.25 }),
    REST,
  ],
  steps: lightSteps(38, -33),
};
/** Con la guardia alta, la hoja ya está arriba: cae sin volver a armarse. */
const riposte: Clip = {
  keys: [
    k(0.52, { hip: 73, hx: -8, lean: -0.1, s1: 1.62, e1: 2.6, w: 3.05, s2: 1.1, e2: 2.2, tw: -0.7 }),
    k(0.78, { hip: 73, hx: 4, lean: 0.06, s1: 1.95, e1: 2.8, w: 3.2, s2: 0.5, e2: 1.4, tw: -0.4 }),
    ...chop.keys.filter((q) => q.at >= 1),
  ],
  steps: chop.steps,
};
const rising: Clip = {
  keys: [
    k(0.4, { hip: 71, hx: 1, lean: 0.38, s1: -0.35, e1: 0.25, w: -0.25, s2: 0.6, e2: 1.6, tw: 0.75 }),
    k(0.68, { hip: 69, hx: 4, lean: 0.42, s1: -0.75, e1: -0.15, w: -0.95, s2: 0.8, e2: 1.7, tw: 0.9 }),
    k(0.83, { hip: 72, hx: 11, lean: 0.34, s1: -0.35, e1: 0.15, w: -0.45, s2: 0.2, e2: 0.9, tw: 0.4 }),
    k(1, { hip: 80, hx: 17, lean: 0.13, s1: 1.81, e1: 1.97, w: 2.0, s2: -0.8, e2: -0.3, tw: -0.5 }),
    k(1.7, { hip: 84, hx: 15, lean: -0.03, head: 0.06, s1: 2.55, e1: 2.75, w: 2.95, s2: -1, e2: -0.6, tw: -0.9 }),
    k(2.3, { hip: 82, hx: 11, lean: -0.05, head: 0.06, s1: 2.7, e1: 3.15, w: 3.5, s2: -0.6, e2: 0, tw: -0.75 }),
    k(2.65, { hip: 79, hx: 4, lean: 0.05, s1: 1.3, e1: 2.3, w: 2.85, s2: 0.2, e2: 1.2, tw: -0.25 }),
    REST,
  ],
  steps: lightSteps(40, -30),
};
const thrust: Clip = {
  keys: [
    k(0.36, { hip: 74, hx: -7, lean: 0.04, s1: -0.35, e1: 1.25, w: 1.8, s2: 1, e2: 1.8, tw: -0.5 }),
    k(0.68, { hip: 71, hx: -13, lean: -0.04, s1: -1.15, e1: 1.0, w: 1.55, s2: 1.25, e2: 1.7, tw: -1 }),
    k(0.83, { hip: 68, hx: 6, lean: 0.24, s1: -0.75, e1: 1.2, w: 1.55, s2: 0.6, e2: 1, tw: -0.45 }),
    k(1, { hip: 66, hx: 17, lean: 0.48, s1: 1.42, e1: 1.54, w: 1.56, s2: -1.1, e2: -0.7, tw: 0.8 }),
    k(1.7, { hip: 64, hx: 28, lean: 0.56, s1: 1.56, e1: 1.6, w: 1.6, s2: -1.3, e2: -1, tw: 1 }),
    k(2.3, { hip: 66, hx: 22, lean: 0.44, s1: 1.0, e1: 1.5, w: 1.5, s2: -0.9, e2: -0.4, tw: 0.7 }),
    k(2.65, { hip: 74, hx: 8, lean: 0.24, s1: 0.2, e1: 1.4, w: 1.7, s2: 0.1, e2: 1.1, tw: 0.15 }),
    REST,
  ],
  steps: lightSteps(46, -36),
};
/** Sale del suelo con el filo por delante; el brazo cruza la cara deprisa y acaba en alto. */
const roll: Clip = {
  keys: [
    k(0.5, { hip: 54, hx: 15, lean: 0.62, head: -0.3, s1: 0.75, e1: 1.05, w: 0.35, s2: -0.1, e2: 0.4, tw: 0.4 }),
    k(1, { hip: 62, hx: 25, lean: 0.38, head: -0.1, s1: 1.7, e1: 1.84, w: 1.88, s2: -1.2, e2: -0.7, tw: -0.3 }),
    k(1.6, { hip: 74, hx: 24, lean: 0.12, head: 0.02, s1: 2.75, e1: 2.95, w: 3.1, s2: -1.35, e2: -0.9, tw: -0.95 }),
    k(2.15, { hip: 77, hx: 21, lean: 0.04, head: 0.04, s1: 2.95, e1: 3.3, w: 3.6, s2: -1, e2: -0.5, tw: -1 }),
    k(2.45, { hip: 76, hx: 14, lean: 0.06, head: 0.02, s1: 2.7, e1: 3.5, w: 4.0, s2: -0.4, e2: 0.4, tw: -0.7 }),
    k(2.75, { hip: 77, hx: 5, lean: 0.1, s1: 1.0, e1: 2.1, w: 2.75, s2: 0.2, e2: 1.3, tw: -0.2 }),
    REST,
  ],
  steps: [{ at: 0, by: 1, foot: 0, x: 48, high: 6 }, { at: 1.1, by: 2.1, foot: 1, x: -34, high: 4 }, ...back(2.42)],
};

const LIGHT = [chop, rising, thrust] as const;

/** Por encima de esto, la espada sigue en alto: viene de cubrirse. */
const RAISED = 2.45;

/** La secuencia de un golpe del héroe, si la tiene. `from`: la postura en la que le pilla. */
export function clipOf(attack: AttackId, swing: number, from: Pose): Clip | null {
  if (attack === 'light') return swing === 0 && from.w > RAISED && from.w < 3.4 ? riposte : LIGHT[swing] ?? chop;
  return attack === 'heavy' ? heavy : attack === 'roll' ? roll : null;
}

// ——— Lo demás que hace el héroe ———

/** Se encoge, tira de los brazos hacia arriba y cae con todo el peso, hasta la rodilla. */
const leap: Clip = {
  loose: true,
  keys: [
    k(0.14, { hip: 50, hx: 4, lean: 0.62, head: -0.2, s1: -0.35, e1: 0.5, w: 0.7, s2: -0.5, e2: 0.2, f1x: 22, f2x: -30, tw: 0.2 }),
    k(0.36, { hip: 82, hx: 2, lean: 0.06, head: 0.1, s1: 2.1, e1: 2.9, w: 3.3, s2: 1.9, e2: 2.7, f1x: 8, f1y: 16, f2x: -44, f2y: 10, tw: -0.2 }),
    k(0.62, { hip: 82, hx: -5, lean: -0.34, head: 0.26, s1: 3.02, e1: 3.95, w: 4.7, s2: 2.75, e2: 3.6, f1x: 34, f1y: 38, f2x: -20, f2y: 24, tw: -0.6 }),
    k(0.84, { hip: 83, hx: -4, lean: -0.37, head: 0.28, s1: 3.12, e1: 4.1, w: 4.95, s2: 2.85, e2: 3.7, f1x: 44, f1y: 14, f2x: -20, f2y: 14, tw: -0.8 }),
    k(1, { hip: 46.2, hx: 23.8, lean: 0.94, head: -0.5, s1: 0.81, e1: 0.87, w: 0.94, s2: 0.71, e2: 0.91, f1x: 56, f2x: -42, tw: 0.3 }),
    k(1.7, { hip: 39, hx: 27, lean: 1.14, head: -0.52, s1: 0.5, e1: 0.48, w: 0.42, s2: 0.42, e2: 0.55, f1x: 56, f2x: -44, tw: 0.7 }),
    k(2.2, { hip: 42, hx: 25, lean: 1.04, head: -0.34, s1: 0.42, e1: 0.5, w: 0.46, s2: 0.4, e2: 0.6, f1x: 56, f2x: -44, tw: 0.6 }),
    k(2.5, { hip: 52, hx: 17, lean: 0.8, head: -0.12, s1: 0.2, e1: 0.5, w: 0.5, s2: 0.6, e2: 1.1, f1x: 56, f2x: -44, tw: 0.3 }),
    k(2.8, { hip: 73, hx: 4, lean: 0.32, s1: 0.2, e1: 1.05, w: 1.5, s2: 0.5, e2: 1.7, f1x: 24, f2x: -26 }),
    REST,
  ],
  steps: [{ at: 1.1, by: 1.8, foot: 1, x: -46, high: 2 }, { at: 2.4, by: 2.68, foot: 0, x: 24, home: true }, { at: 2.7, by: 2.95, foot: 1, x: -26, home: true }],
};
/** El hombro detrás del escudo, y el cuerpo detrás del hombro. */
const bash: Clip = {
  keys: [
    k(0.42, { hip: 63, hx: -8, lean: 0.12, head: -0.08, s1: -0.1, e1: 1.0, w: 1.4, s2: 0.95, e2: 2.05, tw: 0.7 }),
    k(1, { hip: 66.2, hx: 22, lean: 0.46, head: -0.1, s1: -0.88, e1: 0.12, w: 0.62, s2: 1.48, e2: 1.62, tw: -0.7 }),
    k(1.8, { hip: 62, hx: 28, lean: 0.6, head: -0.2, s1: -1.05, e1: -0.1, w: 0.4, s2: 1.6, e2: 1.5, tw: -1 }),
    k(2.3, { hip: 66, hx: 14, lean: 0.4, head: -0.1, s1: -0.55, e1: 0.5, w: 1.0, s2: 1.35, e2: 1.85, tw: -0.6 }),
    k(2.65, { hip: 75, hx: 4, lean: 0.22, s1: 0.1, e1: 1.2, w: 1.8, s2: 0.85, e2: 1.95, tw: -0.15 }),
    REST,
  ],
  steps: [{ at: 0.1, by: 1, foot: 0, x: 48, high: 7 }, { at: 1.1, by: 2.1, foot: 1, x: -34, high: 4 }, ...back(2.35)],
};
/** Se enrosca, y es la cadera la que tira de la hoja toda la vuelta; al acabar, el peso lo saca un paso. */
const whirl: Clip = {
  keys: [
    k(0.38, { hip: 63, hx: -5, lean: 0.2, s1: -0.85, e1: -0.1, w: -0.3, s2: 0.9, e2: 1.7, tw: 0.55 }),
    k(0.74, { hip: 58, hx: -9, lean: 0.2, head: 0.05, s1: -1.45, e1: -1.0, w: -1.35, s2: 1.15, e2: 1.8, tw: 0.95 }),
    k(1, { hip: 64, hx: 1, lean: 0.12, s1: 1.41, e1: 1.47, w: 1.47, s2: -1.31, e2: -1.1, tw: -0.2 }),
    k(1.5, { hip: 69, hx: 2, lean: 0.04, s1: 1.62, e1: 1.62, w: 1.62, s2: -1.5, e2: -1.3, tw: -0.4 }),
    k(2, { hip: 65, hx: 1, lean: 0.14, s1: 1.9, e1: 1.89, w: 1.95, s2: -1.65, e2: -1.5, tw: -0.6 }),
    k(2.25, { hip: 58, hx: 9, lean: 0.34, head: -0.14, s1: 2.2, e1: 2.4, w: 2.75, s2: -1.3, e2: -0.8, tw: -0.95 }),
    k(2.6, { hip: 68, hx: 5, lean: 0.24, s1: 1.3, e1: 2.05, w: 2.7, s2: -0.2, e2: 0.7, tw: -0.4 }),
    REST,
  ],
  steps: [{ at: 0.05, by: 0.45, foot: 1, x: -40, high: 4 }, { at: 0.55, by: 1, foot: 0, x: 30, high: 6 }, { at: 1.1, by: 1.5, foot: 1, x: -26, high: 7 }, { at: 1.5, by: 1.95, foot: 0, x: 28, high: 7 }, { at: 2, by: 2.25, foot: 0, x: 42, high: 5 }, ...back(2.42)],
};
/** Coge aire doblado sobre sí, y lo suelta con el pecho abierto. */
const bellow: Clip = {
  keys: [
    k(0.5, { hip: 65, hx: -6, lean: 0.46, head: 0.4, s1: 0.4, e1: 1.55, w: 2.1, s2: 0.5, e2: 1.9, tw: 0.35 }),
    k(0.78, { hip: 61, hx: -8, lean: 0.55, head: 0.46, s1: 0.3, e1: 1.5, w: 2.0, s2: 0.4, e2: 1.9, tw: 0.5 }),
    k(1, { hip: 79, hx: 0, lean: -0.06, head: -0.05, s1: 2.35, e1: 2.7, w: 2.82, s2: -0.8, e2: -0.7, tw: -0.2 }),
    k(2, { hip: 83, hx: 3, lean: -0.2, head: -0.18, s1: 2.8, e1: 2.95, w: 2.95, s2: -1.35, e2: -1.6, tw: -0.5 }),
    k(2.2, { hip: 87, hx: 5, lean: -0.3, head: -0.26, s1: 3.05, e1: 3.12, w: 3.08, s2: -1.55, e2: -1.95, tw: -0.6 }),
    k(2.55, { hip: 84, hx: 4, lean: -0.24, head: -0.2, s1: 2.95, e1: 3.1, w: 3.05, s2: -1.45, e2: -1.75, tw: -0.5 }),
    k(2.8, { hip: 80, hx: 1, lean: 0.04, s1: 1.3, e1: 2.0, w: 2.6, s2: -0.2, e2: 0.9, tw: -0.15 }),
    REST,
  ],
  steps: [{ at: 0.05, by: 0.42, foot: 0, x: 34 }, { at: 0.45, by: 0.8, foot: 1, x: -40 }, { at: 2.5, by: 2.74, foot: 0, x: 24, home: true }, { at: 2.76, by: 2.98, foot: 1, x: -26, home: true }],
};
/** Lo atrae, lo atraviesa, y para sacar la hoja lo empuja con la otra mano. */
const finish: Clip = {
  keys: [
    k(0.25, { hip: 72, hx: 7, lean: 0.24, s1: -0.4, e1: 0.9, w: 1.4, s2: 1.4, e2: 1.95, tw: -0.2 }),
    k(0.6, { hip: 80, hx: -8, lean: -0.14, s1: -1.15, e1: 0.8, w: 1.42, s2: 1.55, e2: 1.72, tw: -0.8 }),
    k(0.88, { hip: 82, hx: -14, lean: -0.3, head: 0.1, s1: -1.5, e1: 0.6, w: 1.4, s2: 1.62, e2: 1.68, tw: -1 }),
    k(1, { hip: 66, hx: 14, lean: 0.48, head: -0.1, s1: 1.3, e1: 1.48, w: 1.5, s2: 1.3, e2: 2.0, tw: 0.6 }),
    k(2, { hip: 60, hx: 23, lean: 0.64, head: -0.2, s1: 1.42, e1: 1.52, w: 1.54, s2: 1.2, e2: 2.1, tw: 1 }),
    k(2.2, { hip: 61, hx: 21, lean: 0.6, head: -0.18, s1: 1.38, e1: 1.5, w: 1.54, s2: 1.2, e2: 2.05, tw: 0.9 }),
    k(2.42, { hip: 74, hx: -4, lean: 0.02, s1: -0.7, e1: 1.05, w: 1.5, s2: 1.45, e2: 1.5, tw: -0.8 }),
    k(2.65, { hip: 78, hx: -2, lean: 0.08, s1: 0.6, e1: 0.8, w: 0.5, s2: 0.7, e2: 1.4, tw: 0.35 }),
    REST,
  ],
  steps: [{ at: 0.3, by: 0.58, foot: 1, x: -38 }, { at: 0.86, by: 1, foot: 0, x: 48, high: 9 }, { at: 1.3, by: 2, foot: 1, x: -36, high: 3 }, { at: 2.24, by: 2.46, foot: 0, x: 24, home: true }, { at: 2.5, by: 2.74, foot: 1, x: -26, home: true }],
};
/** La mano libre por delante; si no coge nada, se la vuelve a llevar al pecho. */
const reach: Clip = {
  keys: [
    k(0.4, { hip: 74, hx: -4, lean: 0.14, s1: 0, e1: 0.9, w: 1.2, s2: 0.5, e2: 2.2, tw: 0.5 }),
    k(1, { hip: 71, hx: 16, lean: 0.42, s1: -0.8, e1: 0.2, w: -0.4, s2: 1.5, e2: 1.55, tw: -0.8 }),
    k(1.8, { hip: 69, hx: 21, lean: 0.5, s1: -0.95, e1: 0.05, w: -0.55, s2: 1.55, e2: 1.62, tw: -1 }),
    k(2.35, { hip: 72, hx: 11, lean: 0.34, s1: -0.4, e1: 0.6, w: 0.6, s2: 1.0, e2: 2.4, tw: -0.4 }),
    REST,
  ],
  steps: [{ at: 0.3, by: 1, foot: 0, x: 46, high: 7 }, ...back(2.35)],
};
/** Gira la cadera y lo suelta por delante. */
const heave: Clip = {
  keys: [
    k(0.6, { hip: 68, hx: -7, lean: 0.1, s1: -0.6, e1: 0.7, w: 1.1, s2: 1.05, e2: 1.9, tw: 0.9 }),
    k(1.3, { hip: 65, hx: 20, lean: 0.52, head: -0.15, s1: -1.1, e1: -0.2, w: 0.2, s2: 1.65, e2: 1.62, tw: -1 }),
    k(2.1, { hip: 67, hx: 18, lean: 0.46, head: -0.12, s1: -0.8, e1: 0.2, w: 0.7, s2: 1.4, e2: 1.55, tw: -0.8 }),
    k(3, { hip: 76, hx: 4, lean: 0.2, s1: 0.1, e1: 1.2, w: 1.9, s2: 0.7, e2: 1.8, tw: -0.1 }),
  ],
  steps: [{ at: 0.4, by: 1.3, foot: 0, x: 44, high: 6 }],
};
/** Echa mano al odre, se lo empina y se limpia con el brazo. */
const drink: Clip = {
  keys: [
    k(0.45, { hip: 77, hx: -1, lean: 0.2, head: 0.16, s1: -0.25, e1: 0.75, w: 0, s2: 0.2, e2: 0.7 }),
    k(1, { hip: 81, hx: -2, lean: -0.16, head: -0.34, s1: 1.65, e1: 2.95, w: 0, s2: 0.1, e2: 0.35, tw: 0.1 }),
    k(1.5, { hip: 83, hx: -4, lean: -0.25, head: -0.46, s1: 1.85, e1: 3.1, w: 0, s2: 0, e2: 0.25, tw: 0.1 }),
    k(2, { hip: 82, hx: -3, lean: -0.22, head: -0.42, s1: 1.78, e1: 3.05, w: 0, s2: 0.05, e2: 0.3, tw: 0.1 }),
    k(2.4, { hip: 77, hx: 1, lean: 0.12, head: 0.08, s1: 1.15, e1: 2.75, w: 0.6, s2: 0.3, e2: 0.9 }),
    REST,
  ],
  steps: [],
};

// ——— Encajar, caer y levantarse ———

/** La cabeza sale primero, el cuerpo detrás; un pie lo sujeta, se dobla sobre el golpe y se rehace. */
const reeling: Clip = {
  keys: [
    k(0.4, { hip: 75, hx: -14, lean: -0.46, head: -0.5, s1: -0.6, e1: 0.2, w: -0.1, s2: 1.1, e2: 1.9, tw: -0.5 }),
    k(1, { hip: 70, hx: -13, lean: -0.24, head: -0.05, s1: -0.35, e1: 0.4, w: 0.3, s2: 0.95, e2: 2.2, tw: -0.2 }),
    k(1.7, { hip: 68, hx: -4, lean: 0.34, head: 0.28, s1: 0, e1: 0.75, w: 0.8, s2: 0.8, e2: 2.3, tw: 0.25 }),
    k(2.4, { hip: 74, hx: 0, lean: 0.24, head: 0.06, s1: 0.2, e1: 1.1, w: 1.5, s2: 0.6, e2: 2.0, tw: 0.1 }),
    REST,
  ],
  steps: [{ at: 0.25, by: 0.85, foot: 1, x: -44, high: 6 }, { at: 2.2, by: 2.75, foot: 1, x: -26, home: true }],
};
/** Por la espalda: se va de bruces y lo para el pie de delante. */
const pitched: Clip = {
  keys: [
    k(0.4, { hip: 74, hx: 12, lean: 0.62, head: -0.6, s1: -0.5, e1: 0.1, w: 0, s2: -0.4, e2: 0.4, tw: 0.4 }),
    k(1, { hip: 67, hx: 16, lean: 0.72, head: -0.2, s1: 0.4, e1: 0.8, w: 0.6, s2: 0.6, e2: 1.2, tw: 0.2 }),
    k(1.9, { hip: 72, hx: 8, lean: 0.4, head: 0.1, s1: 0.3, e1: 1.0, w: 1.2, s2: 0.6, e2: 1.7 }),
    REST,
  ],
  steps: [{ at: 0.2, by: 0.9, foot: 0, x: 46, high: 7 }, { at: 2.1, by: 2.7, foot: 0, x: 24, home: true }],
};
const flat = { hip: 80, lean: -0.1, head: -0.2, s1: -0.6, e1: -0.2, w: -0.4, s2: 2.2, e2: 2.6, f1x: 16, f2x: -12, rot: -1.5, lift: 14 };
/** El golpe lo despega, cae de espaldas y rebota un poco. */
const toss = [
  k(0.24, { hip: 78, hx: -15, lean: -0.6, head: -0.45, s1: -0.4, e1: 0.2, w: -0.2, s2: 1.3, e2: 1.9, f1x: 32, f1y: 10, f2x: -20, rot: -0.24, lift: 5, tw: -0.4 }),
  k(0.5, { hip: 80, hx: -10, lean: -0.34, head: 0.25, s1: 0.5, e1: 0.9, w: 0.3, s2: 1.9, e2: 2.3, f1x: 36, f1y: 22, f2x: 4, f2y: 10, rot: -1, lift: 17, tw: -0.3 }),
  k(0.68, { ...flat, lean: -0.02, head: -0.4, s1: -0.2, e1: 0.3, w: 0, f1x: 24, f1y: 12, rot: -1.56, lift: 12 }),
  k(0.82, { ...flat, lean: -0.16, head: 0.12, s1: -0.5, f1x: 22, f1y: 3, rot: -1.43, lift: 18 }),
];
const thrown: Clip = {
  loose: true,
  keys: [
    ...toss, k(1, flat), k(2, { ...flat, head: -0.05 }),
    // Se incorpora sobre el codo, mete una pierna debajo y sube apoyándose en ella.
    k(2.28, { hip: 70, hx: 0, lean: 0.5, head: 0.4, s1: -0.7, e1: -0.6, w: 0.3, s2: 0.7, e2: 1.3, f1x: 34, f1y: 6, f2x: 0, rot: -1.02, lift: 8 }),
    k(2.58, { hip: 48, hx: -2, lean: 0.52, head: 0.12, s1: 0.4, e1: 0.5, w: 0.8, s2: 0.7, e2: 0.9, f1x: 28, f2x: -30, rot: -0.12, lift: 1 }),
    k(2.8, { hip: 60, hx: 4, lean: 0.42, head: -0.03, s1: 0.3, e1: 0.9, w: 1.3, s2: 0.6, e2: 1.3, f1x: 26, f2x: -28 }),
    REST,
  ],
  steps: [],
};
/** Muere del golpe. */
const slain: Clip = { loose: true, keys: [...toss, k(1, flat), k(3, flat)], steps: [] };
/** Muere de pie: se le doblan las rodillas y luego cae. */
const crumpled: Clip = {
  loose: true,
  keys: [
    k(0.22, { hip: 72, hx: -4, lean: 0.24, head: 0.3, s1: 0.1, e1: 0.5, w: 0.4, s2: 0.9, e2: 2.1, f1x: 24, f2x: -26, tw: 0.2 }),
    k(0.55, { hip: 43, hx: -2, lean: 0.34, head: 0.5, s1: 0, e1: 0.2, w: 0.7, s2: 0.6, e2: 1.7, f1x: 22, f2x: -34 }),
    k(0.85, { hip: 41, hx: -4, lean: 0.2, head: 0.4, s1: -0.1, e1: 0.1, w: 0.7, s2: 0.4, e2: 1.2, f1x: 22, f2x: -34, rot: -0.05 }),
    k(1.35, { ...flat, hip: 62, lean: -0.02, head: -0.3, s1: 0.1, e1: 0.4, s2: 1.6, e2: 1.9, f1x: 26, f1y: 8, f2x: -4, rot: -1.2, lift: 9 }),
    k(1.6, { ...flat, hip: 74, head: 0.05, s1: -0.4, rot: -1.54, lift: 13 }),
    k(2, flat), k(3, flat),
  ],
  steps: [],
};

/** Atravesado: se dobla sobre la hoja, y cuando sale ya no hay nada que lo sostenga. */
const skewered: Clip = {
  loose: true,
  keys: [
    k(0.3, { hip: 77, hx: -15, lean: 0.26, head: 0.4, s1: 0.5, e1: 1.1, w: 0.4, s2: 1.1, e2: 1.7, f1x: 18, f2x: -26, tw: 0.2 }),
    k(1, { hip: 71, hx: -15, lean: 0.32, head: 0.55, s1: 0.1, e1: 0.3, w: 0.2, s2: 0.7, e2: 1.3, f1x: 20, f2x: -28 }),
    k(1.35, { hip: 72, hx: -18, lean: -0.2, head: -0.3, s1: 0.2, e1: 0.5, w: 0.1, s2: 1.2, e2: 1.6, f1x: 24, f1y: 4, f2x: -24, rot: -0.35, lift: 3 }),
    k(1.72, { ...flat, lean: -0.04, head: -0.35, s1: -0.1, e1: 0.3, w: 0, s2: 1.8, e2: 2.2, f1x: 24, f1y: 8, rot: -1.36, lift: 11 }),
    k(1.86, { ...flat, head: 0.05, rot: -1.46, lift: 16 }), k(2, flat), k(3, flat),
  ],
  steps: [],
};

// ——— Soldados ———

/** Tajo de instrucción: tieso, medido, siempre igual. Arma deprisa y luego aún aprieta: es lo que se lee. */
const drill: Clip = {
  keys: [
    k(0.16, { hip: 80, hx: -3, lean: 0, s1: 1.0, e1: 2.2, w: 3.05, s2: 0.3, e2: 0.9, tw: -0.25 }),
    k(0.44, { hip: 84, hx: -10, lean: -0.26, head: 0.03, s1: 2.8, e1: 3.75, w: 4.35, s2: 0.9, e2: 1.6, tw: -0.7 }),
    k(0.84, { hip: 86, hx: -14, lean: -0.36, head: 0.06, s1: 3.02, e1: 4.02, w: 4.7, s2: 1.05, e2: 1.75, tw: -0.95 }),
    k(0.905, { hip: 79, hx: 1, lean: -0.12, head: 0.02, s1: 2.75, e1: 3.7, w: 4.4, s2: 0.5, e2: 1.1, tw: -0.4 }),
    k(0.965, { hip: 74, hx: 9, lean: 0.2, s1: 1.75, e1: 2.2, w: 2.35, s2: -0.3, e2: 0.35, tw: 0.2 }),
    k(1, { hip: 71.5, hx: 12, lean: 0.33, s1: 1.21, e1: 1.39, w: 1.27, s2: -0.64, e2: -0.04, tw: 0.45 }),
    k(1.8, { hip: 68, hx: 19, lean: 0.47, head: -0.08, s1: 0.76, e1: 0.84, w: 0.55, s2: -0.9, e2: -0.35, tw: 0.85 }),
    k(2.3, { hip: 71, hx: 14, lean: 0.38, head: -0.04, s1: 0.4, e1: 0.75, w: 0.6, s2: -0.5, e2: 0.1, tw: 0.6 }),
    k(2.65, { hip: 79, hx: 4, lean: 0.12, s1: 0.3, e1: 1.35, w: 1.9, s2: 0, e2: 0.45, tw: 0.15 }),
    REST,
  ],
  steps: [{ at: 0.08, by: 0.36, foot: 1, x: -28, high: 4 }, { at: 0.82, by: 1, foot: 0, x: 40, high: 9 }, { at: 1.1, by: 2.1, foot: 1, x: -30, high: 3 }, ...back(2.35)],
};
/** El del mercenario viene de más abajo y se pasa más: pelea por dinero, no por el manual. */
const reckless: Clip = {
  keys: [
    k(0.15, { hip: 71, hx: 2, lean: 0.24, head: -0.06, s1: -0.55, e1: 0.15, w: 0.35, s2: 0.9, e2: 1.8, tw: 0.45 }),
    k(0.45, { hip: 81, hx: -10, lean: -0.24, head: 0.04, s1: 2.8, e1: 3.8, w: 4.4, s2: 0.95, e2: 1.6, tw: -0.8 }),
    k(0.84, { hip: 84, hx: -16, lean: -0.38, head: 0.1, s1: 3.08, e1: 4.15, w: 4.9, s2: 1.2, e2: 1.8, tw: -1 }),
    k(0.905, { hip: 76, hx: 1, lean: -0.1, s1: 2.8, e1: 3.8, w: 4.5, s2: 0.4, e2: 1.0, tw: -0.4 }),
    k(0.965, { hip: 70.5, hx: 9, lean: 0.24, s1: 1.8, e1: 2.3, w: 2.45, s2: -0.3, e2: 0.35, tw: 0.2 }),
    k(1, { hip: 68.2, hx: 12, lean: 0.38, s1: 1.21, e1: 1.4, w: 1.27, s2: -0.64, e2: -0.04, tw: 0.45 }),
    k(1.8, { hip: 62, hx: 23, lean: 0.62, head: -0.16, s1: 0.62, e1: 0.6, w: 0.22, s2: -1.1, e2: -0.6, tw: 1 }),
    k(2.3, { hip: 65, hx: 18, lean: 0.5, head: -0.12, s1: 0.2, e1: 0.35, w: 0.1, s2: -0.7, e2: 0, tw: 0.8 }),
    k(2.65, { hip: 73, hx: 6, lean: 0.24, s1: -0.1, e1: 0.4, w: 0.6, s2: 0.2, e2: 1.1, tw: 0.3 }),
    REST,
  ],
  steps: [{ at: 0.1, by: 0.4, foot: 1, x: -38, high: 4 }, { at: 0.8, by: 1, foot: 0, x: 44, high: 11 }, { at: 1.1, by: 2.1, foot: 1, x: -34, high: 4 }, ...back(2.38)],
};
/** Baja la lanza, la recoge detrás del escudo y la suelta con todo el paso; luego la retira antes de volver. */
const lance: Clip = {
  keys: [
    k(0.17, { hip: 77, hx: -4, lean: 0, s1: 0, e1: 1.45, w: 2.15, s2: 0, e2: 1.5, tw: -0.3 }),
    k(0.45, { hip: 73, hx: -14, lean: -0.13, head: 0.02, s1: -1.05, e1: 1.1, w: 1.52, s2: 0.45, e2: 1.5, tw: -0.8 }),
    k(0.84, { hip: 70, hx: -20, lean: -0.2, head: 0.05, s1: -1.38, e1: 0.98, w: 1.5, s2: 0.7, e2: 1.5, tw: -1 }),
    k(0.905, { hip: 68, hx: 0, lean: 0.12, s1: -0.75, e1: 1.25, w: 1.53, s2: 0.2, e2: 0.9, tw: -0.5 }),
    k(0.965, { hip: 67, hx: 13, lean: 0.34, s1: 0.75, e1: 1.45, w: 1.55, s2: -0.4, e2: 0.2, tw: 0.3 }),
    k(1, { hip: 66.3, hx: 18, lean: 0.42, s1: 1.4, e1: 1.54, w: 1.56, s2: -0.7, e2: -0.1, tw: 0.6 }),
    k(1.8, { hip: 64, hx: 25, lean: 0.52, head: -0.08, s1: 1.6, e1: 1.6, w: 1.57, s2: -1.0, e2: -0.5, tw: 1 }),
    k(2.25, { hip: 68, hx: 13, lean: 0.32, s1: 0.4, e1: 1.55, w: 1.55, s2: -0.6, e2: 0.5, tw: 0.4 }),
    k(2.6, { hip: 76, hx: 1, lean: 0.08, s1: 0, e1: 1.5, w: 2.05, s2: -0.4, e2: 1.3, tw: -0.1 }),
    REST,
  ],
  steps: [{ at: 0.12, by: 0.4, foot: 1, x: -34, high: 4 }, { at: 0.8, by: 1, foot: 0, x: 52, high: 9 }, { at: 1.1, by: 2.1, foot: 1, x: -38, high: 3 }, ...back(2.35)],
};

/** El revés que viene detrás del tajo: la hoja se queda abajo y atrás, y sube cruzando. */
const scythe: Clip = {
  keys: [
    k(0.45, { hip: 73, hx: 1, lean: 0.34, s1: -0.55, e1: 0.05, w: -0.75, s2: 0.75, e2: 1.6, tw: 0.6 }),
    k(0.84, { hip: 69, hx: -5, lean: 0.42, head: -0.05, s1: -0.85, e1: -0.25, w: -1.1, s2: 0.95, e2: 1.8, tw: 0.95 }),
    k(0.905, { hip: 74, hx: 5, lean: 0.3, s1: -0.1, e1: 0.35, w: -0.2, s2: 0.4, e2: 1.1, tw: 0.4 }),
    k(0.965, { hip: 78, hx: 11, lean: 0.14, s1: 1.2, e1: 1.45, w: 1.3, s2: -0.4, e2: 0.15, tw: -0.15 }),
    k(1, { hip: 80, hx: 13, lean: 0.07, s1: 1.86, e1: 2.01, w: 2.04, s2: -0.75, e2: -0.25, tw: -0.4 }),
    k(1.8, { hip: 83, hx: 15, lean: -0.04, head: 0.04, s1: 2.35, e1: 2.55, w: 2.75, s2: -0.95, e2: -0.5, tw: -0.85 }),
    k(2.3, { hip: 81, hx: 11, lean: 0, s1: 2.0, e1: 2.5, w: 2.95, s2: -0.5, e2: 0, tw: -0.6 }),
    k(2.65, { hip: 81, hx: 4, lean: 0.02, s1: 0.95, e1: 2.0, w: 2.9, s2: -0.1, e2: 0.4, tw: -0.2 }),
    REST,
  ],
  steps: [{ at: 0.1, by: 0.4, foot: 1, x: -28, high: 4 }, { at: 0.8, by: 1, foot: 0, x: 40, high: 9 }, { at: 1.1, by: 2.1, foot: 1, x: -28, high: 3 }, ...back(2.35)],
};

const HERO: Partial<Record<AttackId, Clip>> = { leap, bash, whirl, cry: bellow };
const LINE: Partial<Record<Kind, Partial<Record<AttackId, Clip>>>> = {
  guard: { slash: drill, sweep: scythe, execute: heavy }, merc: { slash: reckless, bash }, soldier: { pierce: lance, stab: lance },
};
/** Los soldados: gente de a pie que pelea en fila, de uno u otro bando. */
export const isLine = (kind: Kind): boolean => LINE[kind] !== undefined;
export const ACTS = { finish, reach, heave, drink, reeling, pitched, thrown, slain, crumpled, skewered } as const;

/** La secuencia de un golpe, con todo lo nuevo. */
export const clipFor = (kind: Kind, attack: AttackId, swing: number, from: Pose): Clip | null =>
  (kind === 'hero' ? HERO[attack] ?? clipOf(attack, swing, from) : LINE[kind]?.[attack]) ?? null;

/** Suave al salir y al llegar. */
export const ease = (u: number): number => u * u * (3 - 2 * u);
