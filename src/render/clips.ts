import type { AttackId } from '../sim/types';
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
}
interface Key { at: number; pose: Pose }
export interface Step { at: number; by: number; foot: 0 | 1; x: number; high?: number }

export function phaseOf(t: number, windup: number, active: number, total: number): number {
  if (t <= windup) return t / windup;
  if (t <= windup + active) return 1 + (t - windup) / active;
  return Math.min(3, 2 + (t - windup - active) / Math.max(1, total - windup - active));
}

/** Los pies van aparte: pisan en el suelo, no en la postura. */
export const FEET = ['f1x', 'f1y', 'f1z', 'f2x', 'f2y', 'f2z'] as const;
const BODY = ['hip', 'hx', 'lean', 'head', 's1', 'e1', 's2', 'e2', 'w', 'tw', 'rot', 'lift'] as const;

/** La postura en una fase, saliendo de `from` y pasando por cada pose sin frenar en ninguna ni pasarse. */
export function poseAt(clip: Clip, phase: number, from: Pose): Pose {
  const keys: readonly Key[] = [{ at: 0, pose: from }, ...clip.keys];
  let i = 0;
  while (i < keys.length - 2 && phase > keys[i + 1]!.at) i++;
  const [a, b] = [keys[i]!, keys[i + 1]!];
  const [before, after] = [keys[i - 1], keys[i + 2]];
  const h = b.at - a.at;
  const u = Math.max(0, Math.min(1, (phase - a.at) / h));
  const out = { ...from };
  for (const c of BODY) {
    const d = (b.pose[c] - a.pose[c]) / h;
    const m0 = before ? slope((a.pose[c] - before.pose[c]) / (a.at - before.at), d) : 0;
    const m1 = after ? slope(d, (after.pose[c] - b.pose[c]) / (after.at - b.at)) : 0;
    const [u2, u3] = [u * u, u * u * u];
    out[c] = (2 * u3 - 3 * u2 + 1) * a.pose[c] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b.pose[c] + (u3 - u2) * h * m1;
  }
  return out;
}
/** Media armónica: con dos tramos en sentidos contrarios, para; si no, sigue sin pasarse. */
const slope = (a: number, b: number): number => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));

const k = (at: number, o: Partial<Pose>): Key => ({ at, pose: p(o) });
const REST = k(3, {});
/** El pie de delante y luego el de atrás, de vuelta a la guardia. */
const back = (from: number): Step[] => [{ at: from, by: from + 0.28, foot: 0, x: 24 }, { at: from + 0.3, by: from + 0.55, foot: 1, x: -26 }];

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

/** Suave al salir y al llegar. */
export const ease = (u: number): number => u * u * (3 - 2 * u);
