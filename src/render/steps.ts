import type { Step } from './clips';
import { ease } from './clips';
import { lerp, type Pose } from './pose';

/**
 * Pisar de verdad: un pie apoyado no se mueve del suelo, y para cambiar de sitio se levanta.
 * Todo en unidades de la postura, respecto al cuerpo; quien llama ya ha descontado lo que ha andado.
 */
export interface Foot {
  /** De dónde salió. */
  x: number; z: number;
  /** Cuánto lleva del paso: 1, en el suelo. */
  k: number;
  /** Lo que tarda y lo que se levanta. */
  n: number; high: number;
}
export const still = (): Foot => ({ x: 0, z: 0, k: 1, n: 6, high: 0 });

/** Lo que avanza de verdad, sin los titubeos del juego: en la melé anda y se para en fotogramas alternos. */
export interface Pace { x: number; z: number; /** Va a algún sitio. */ on: boolean; /** Fotogramas que lleva sin moverse. */ idle: number; /** Lo que se dibuja apartado de donde está, para que no tiemble. */ off: number }
export const newPace = (): Pace => ({ x: 0, z: 0, on: false, idle: 0, off: 0 });
/** Lo más que se aparta el dibujo. */
const TREMBLE = 2.5;
/** `calm`: está de pie o andando. Devuelve lo que se ha movido el dibujo. */
export function paced(p: Pace, dx: number, dz: number, calm: boolean): { dx: number; dz: number } {
  p.x += (dx - p.x) * 0.22;
  p.z += (dz - p.z) * 0.22;
  p.idle = Math.hypot(dx, dz) < 0.05 ? p.idle + 1 : 0;
  const speed = Math.hypot(p.x, p.z);
  p.on = calm && p.idle < 5 && speed > (p.on ? 0.18 : 0.45);
  const was = p.off;
  // Empujado de un lado a otro sin ir a ninguna parte, se queda donde está; si no, vuelve a su sitio.
  p.off = calm && !p.on && Math.abs(was - dx) < TREMBLE ? was - dx : was * 0.7;
  if (p.idle > 6) p.off *= 0.9;
  return { dx: dx + p.off - was, dz };
}

export interface Walk { /** Pasos dados, con decimales. */ n: number; /** Por dónde iba el paso cuando se levantó el pie. */ from: number; dir: { x: number; z: number } }

const X = ['f1x', 'f2x'] as const;
const Y = ['f1y', 'f2y'] as const;
const Z = ['f1z', 'f2z'] as const;
/** Hacia el fondo se ve menos zancada, y los pies van algo separados. */
const DEEP = 0.38;
const APART = 13;

/** Al natural da algo más: si no, hacia el fondo corretea. */
const DEEPER = 0.56;
export const strideIn = (long: number, dir: { x: number; z: number }, deep = DEEP): number => 1 / Math.hypot(dir.x / long, dir.z / (long * deep));

function lift(p: Pose, foot: Foot, i: 0 | 1): void { foot.x = p[X[i]]; foot.z = p[Z[i]]; foot.k = 0; }
function land(p: Pose, foot: Foot, i: 0 | 1): void { foot.k = 1; p[Y[i]] = 0; }
function fly(p: Pose, foot: Foot, i: 0 | 1, x: number, z: number, k: number, high: number, trail?: number): void {
  foot.k = Math.min(1, k);
  foot.high = high;
  // `trail`: el pie se despega por el talón, pasa por debajo a mitad del paso y pisa al final; sin él, llega pronto y espera.
  const u = trail === undefined ? ease(foot.k) : foot.k * foot.k * (3 - 2 * foot.k);
  p[X[i]] = lerp(foot.x, x, u) - (trail ?? 0) * Math.sin(Math.PI * Math.min(1, foot.k * 1.8));
  p[Z[i]] = lerp(foot.z, z, u);
  p[Y[i]] = foot.k >= 1 ? 0 : Math.sin(Math.PI * foot.k) * high;
}

/** Los pies, con el cuerpo: lo que se corre uno, se corre el sitio del que salió el otro. */
export function drag(feet: readonly Foot[], moved: number, depth: number): void {
  for (const f of feet) { f.x -= moved; f.z -= depth; }
}

/** Andando. Devuelve los pies que acaban de pisar. `high`: cuánto levanta cada uno; 0, lo arrastra. */
export function strideTo(p: Pose, feet: readonly [Foot, Foot], walk: Walk, fresh: boolean, moved: number, depth: number, long: number, phase: number, high: readonly [number, number] = [1, 1], trail?: number): (0 | 1)[] {
  const dist = Math.hypot(moved, depth);
  const dir = { x: moved / dist, z: depth / dist };
  const len = strideIn(long, dir, trail === undefined ? DEEP : DEEPER);
  const on = (n: number): 0 | 1 => (Math.floor(n) % 2 === 0 ? 0 : 1);
  const ahead = (i: 0 | 1): number => p[X[i]] * dir.x + p[Z[i]] * dir.z;
  const landed: (0 | 1)[] = [];
  if (fresh) {
    walk.n = phase;
    // Se apoya en el que va delante y sale el otro; si uno ya iba por el aire, ese.
    const flying = feet[0].k < 1 ? 0 : feet[1].k < 1 ? 1 : ahead(0) > ahead(1) ? 1 : 0;
    if (on(walk.n) === flying) walk.n += 1;
    // Empieza el paso por donde ya tiene el pie que apoya: si no, el primero saldría larguísimo.
    if (trail !== undefined) walk.n = Math.floor(walk.n) + Math.max(0, Math.min(0.7, (len - ahead(flying ? 0 : 1)) / (2 * len)));
    lift(p, feet[flying], flying);
    walk.from = walk.n % 1;
  } else if (dir.x * walk.dir.x + dir.z * walk.dir.z < -0.2) {
    // Media vuelta a mitad de paso: el pie que iba por el aire vuelve por donde venía.
    walk.n = Math.floor(walk.n) + 1 - (walk.n % 1);
    const i = on(walk.n) ? 0 : 1;
    lift(p, feet[i], i);
    walk.from = walk.n % 1;
  }
  walk.dir = dir;
  const before = Math.floor(walk.n);
  walk.n += dist / (2 * len);
  if (Math.floor(walk.n) !== before) {
    const down = on(walk.n);
    land(p, feet[down], down);
    landed.push(down);
    const up = down ? 0 : 1;
    lift(p, feet[up], up);
    walk.from = 0;
  }
  const u = walk.n % 1;
  const i = on(walk.n) ? 0 : 1;
  const side = (i ? -APART : APART) * Math.abs(dir.z);
  const reach = len * (1 + 2 * (1 - u));
  const k = Math.min(0.999, (u - walk.from) / Math.max(0.05, 1 - walk.from));
  fly(p, feet[i], i, dir.x * reach + side, dir.z * reach, k, high[i] * lerp(6, 13, Math.abs(dir.x)) * Math.min(1, (1 - walk.from) * 1.5), trail === undefined ? undefined : trail * dir.x);
  return landed;
}

/** De pie: cada pie va a su sitio dando un paso, y nunca los dos a la vez. */
export function placeFeet(p: Pose, feet: readonly [Foot, Foot], to: Pose, quick = 7): (0 | 1)[] {
  const landed: (0 | 1)[] = [];
  const off = (i: 0 | 1): number => Math.hypot(to[X[i]] - p[X[i]], to[Z[i]] - p[Z[i]]);
  if (feet[0].k >= 1 && feet[1].k >= 1) {
    const i = off(0) >= off(1) ? 0 : 1;
    if (off(i) > 5) { lift(p, feet[i], i); feet[i].high = Math.min(8, off(i) * 0.3); feet[i].n = quick; }
  }
  for (const i of [0, 1] as const) {
    const foot = feet[i];
    if (foot.k >= 1) { p[Y[i]] = 0; continue; }
    fly(p, foot, i, to[X[i]], to[Z[i]], foot.k + 1 / foot.n, Math.max(foot.high, 3));
    if (foot.k >= 1) landed.push(i);
  }
  return landed;
}

/** Los pasos de un golpe. `ahead`: lo que le queda por avanzar al cuerpo, para pisar donde va a acabar. */
export function footwork(p: Pose, feet: readonly [Foot, Foot], steps: readonly Step[], was: number, phase: number, ahead: number, home: Pose): (0 | 1)[] {
  const landed: (0 | 1)[] = [];
  for (const i of [0, 1] as const) {
    const foot = feet[i];
    const s = steps.find((q) => q.foot === i && phase > q.at && was < q.by);
    if (!s) { if (foot.k < 1) land(p, foot, i); p[Y[i]] = 0; continue; }
    if (foot.k >= 1 || was <= s.at) lift(p, foot, i);
    fly(p, foot, i, (s.home ? home[X[i]] : s.x) + (s.by < 1 ? 0 : ahead), 0, (phase - s.at) / (s.by - s.at), s.high ?? 6);
    if (foot.k >= 1) landed.push(i);
  }
  return landed;
}
