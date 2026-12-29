import { KINDS } from '../sim/tuning';
import { timing } from '../sim/fighter';
import type { Fighter, World } from '../sim/types';
import { curve, phaseOf } from './clips';
import type { Motion } from './motion';
import { scaleOf } from './stance';
import { newPace, paced, type Pace } from './steps';

/**
 * Cómo se mueve lo que no es una persona: patas que pisan y se quedan donde pisan,
 * golpes contados por poses y un cuerpo que tarda en seguirlas. Cada criatura pone sus medidas
 * y sus posturas en su archivo; aquí está lo que comparten.
 */
export type Shape = Record<string, number>;
/** Una postura y cuándo se pasa por ella: 0 empieza, 1 da, 2 deja de dar y 3 ha acabado. */
export interface Beat<S extends Shape> { at: number; pose: S }
/** Una pata que cambia de sitio en pleno golpe. `x`: respecto a donde la tiene en reposo. */
export interface Tread { paw: number; at: number; by: number; x: number; high?: number }
/** Lo que está haciendo: contado por poses, o una postura a la que se va acercando. */
export type Doing<S extends Shape> = { keys: readonly Beat<S>[]; phase: number; treads?: readonly Tread[] } | { to: S; rate: number };

export interface Gait {
  /** Lo que avanza en un ciclo entero, y la parte en que cada pata está apoyada. */
  long: number; duty: number;
  /** En qué momento del ciclo pisa cada una. */
  falls: readonly number[];
  high: number;
  /** Lo que se queda atrás al despegar, y lo que se pasa de largo antes de pisar. */
  trail?: number; reach?: number;
}
/** Una pata que no pisa: dónde la lleva la postura, y cuánto manda (0, está en el suelo). */
export interface Held { k: number; x: number; h: number }

export interface Breed<S extends Shape> {
  rest: S;
  doing(f: Fighter, c: Now): Doing<S>;
  /** Dónde pisa cada pata, parado. */
  paws: readonly { x: number; z: number }[];
  /** Con signo: hacia atrás no se corre igual. */
  gait?(speed: number): Gait;
  /** El sitio de cada pata en esta postura, si no es el de reposo. */
  home?(i: number, q: S): number;
  held?(i: number, q: S): Held;
  /** Lo que da de sí una pata antes de tener que dar un paso. */
  slack: number;
  /** Cuánto cede el cuerpo cada vez que una pata toca el suelo. */
  weight?: number;
  /** Lo que tarda en cambiar de sitio una pata, parado. */
  quick: number;
}

export interface Paw { x: number; z: number; h: number; /** De dónde salió. */ fx: number; fz: number; fh: number; /** Cuánto lleva del paso: 1, apoyada. */ u: number; n: number; high: number; /** La lleva la postura. */ up: boolean }
interface Spring { x: number; v: number }
export interface Life {
  act: string; before: string; t: number; age: number;
  q: Shape; from: Shape; phase: number;
  paws: Paw[]; cycle: number; walking: boolean; /** Si anda hacia delante o hacia atrás. */ way: number;
  /** Hacia dónde está dibujado (de -1 a 1) y de qué lado. */
  turn: number; side: 1 | -1;
  lastX: number; lastZ: number; speed: number; pace: Pace;
  /** Lo que se queda atrás cuando el cuerpo arranca, y lo que cede bajo su peso. */
  drag: Spring; dip: Spring;
  /** Lo que lleva escondido, de 0 a 1. */
  sunk: number;
  landed: number[];
  /** El cuerpo acaba de dar contra el suelo. */
  thud: boolean;
  /** Dónde estaba al esconderse. */
  spot: { x: number; z: number };
}
export interface Now { w: World; time: number; life: Life; /** Por dónde va el ciclo de las patas. */ cycle: number; windup: number; speed: number; pushed: number }

const spring = (s: Spring, to: number, pull: number, keep: number): void => { s.v = (s.v + (to - s.x) * pull) * keep; s.x += s.v; if (Math.abs(s.x - to) + Math.abs(s.v) < 0.002) { s.x = to; s.v = 0; } };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** Arranca y frena con suavidad. */
export const soft = (k: number): number => { const u = clamp(k, 0, 1); return u * u * (3 - 2 * u); };
/** Hacia el fondo se ve menos zancada. */
const DEEP = 0.4;
/** Lo que se puede separar una pata de su sitio hacia el fondo. */
const WIDE = 11;
/** Lo más deprisa que cruza el aire una pata: la parte del paso que hace en un fotograma. */
const HASTE = 0.17;
/** Lo que tarda en volverse, y lo más fino que se le ve. */
const TURN = 7;
const THIN = 0.3;
/** Un salto de sitio (magia) no arrastra las patas. */
const JUMP = 40;

const born = (breed: Breed<Shape>, f: Fighter): Life => ({
  act: '', before: '', t: 0, age: 0, q: { ...breed.rest }, from: { ...breed.rest }, phase: 0,
  paws: breed.paws.map(({ x, z }) => ({ x, z, h: 0, fx: x, fz: z, fh: 0, u: 1, n: 1, high: 0, up: false })), cycle: 0, walking: false, way: 1,
  turn: f.facing, side: f.facing, lastX: f.x, lastZ: f.z, speed: 0, pace: newPace(), drag: { x: 0, v: 0 }, dip: { x: 0, v: 0 }, sunk: f.hidden ? 1 : 0, landed: [], thud: false, spot: { x: f.x, z: f.z },
});

/** Lo que tarda en acusar un golpe, en caer y en levantarse. */
const RECOIL = 9;
/** En qué punto de la caída da el cuerpo contra el suelo. */
const HITS = 0.8;
/** Por dónde va un tropiezo: primero acusa el golpe, igual de rápido siempre; luego se rehace en lo que dure. */
export function recoil(f: Fighter, quick = RECOIL): number {
  const t = f.t + 4;
  const long = Math.max(1, f.duration + 4);
  return long < quick * 2 ? (3 * t) / long : t < quick ? t / quick : 1 + (2 * (t - quick)) / (long - quick);
}
/** Por dónde va una caída: 1, ya está en el suelo; de 2 a 3, se levanta. */
export function fall(f: Fighter, drop: number, rise: number): number {
  if (f.state !== 'down') return Math.min(1, (f.t + 3) / drop);
  const up = Math.max(1, f.duration - rise);
  const down = Math.min(drop, up * 0.8);
  return f.t >= up ? 2 + (f.t - up) / Math.max(1, rise) : f.t < down ? f.t / down : 1 + (f.t - down) / Math.max(1, up - down);
}
/** Por dónde va el golpe que está dando. */
export function blow(f: Fighter, c: Now): number {
  const { windup, active, total } = timing(c.w, f, f.attack!);
  return phaseOf(f.t, windup, active, total);
}

/** Un fotograma en la vida de una criatura. Solo lee el juego: nunca lo cambia. */
export function live(was: Life | undefined, breed: Breed<Shape>, w: World, f: Fighter, time: number, { frozen, contact }: { frozen: boolean; contact: boolean }): Life {
  const a = was ?? born(breed, f);
  a.landed = [];
  a.thud = false;
  if (frozen && !contact && was) return a;
  a.age++;
  const s = scaleOf(f);
  // Volverse: se estrecha un instante, y lo que pisaba delante pasa a pisar detrás.
  const ready = f.state !== 'idle' && f.state !== 'walk';
  a.turn = clamp(a.turn + (f.facing * 2) / TURN, -1, 1);
  if (ready && a.turn * f.facing < THIN) a.turn = f.facing * THIN;
  const side = a.turn < 0 ? -1 : 1;
  if (side !== a.side) {
    a.side = side;
    const [xs, us] = [a.paws.map((p) => -p.x), a.paws.map((p) => p.u)];
    a.paws.forEach((p, i) => { const j = mirror(breed, i); [p.x, p.fx, p.u, p.h] = [xs[j]!, xs[j]!, 1, 0]; if (us[j]! < 1) p.u = 1; });
    a.drag.x = -a.drag.x; a.drag.v = -a.drag.v;
  }
  const jumped = Math.abs(f.x - a.lastX) > JUMP || !was;
  const { dx, dz } = jumped ? { dx: 0, dz: 0 } : paced(a.pace, f.x - a.lastX, f.z - a.lastZ, f.state === 'idle' || f.state === 'walk');
  if (jumped) a.pace = newPace();
  const [moved, depth] = [(dx * side) / s, dz / s];
  [a.lastX, a.lastZ] = [f.x, f.z];
  const before = a.speed;
  a.speed += (moved - a.speed) * 0.25;

  const act = `${f.state} ${f.attack ?? ''}`;
  if (act !== a.act || f.t < a.t) {
    [a.before, a.act] = [a.act, act];
    a.from = { ...a.q };
    a.phase = 0;
  }
  a.t = f.t;
  const now: Now = { w, time: time + f.id * 0.7, life: a, cycle: a.cycle, windup: f.attack ? timing(w, f, f.attack).windup : 0, speed: a.speed, pushed: Math.sign(f.vx * side) };
  // Anda si va a algún sitio, no si el juego lo hace titubear.
  const calm = f.state === 'idle' || f.state === 'walk';
  const todo = breed.doing(calm && (f.state === 'walk') !== a.pace.on ? { ...f, state: a.pace.on ? 'walk' : 'idle' } : f, now);
  let treads: readonly Tread[] | undefined;
  const last = a.phase;
  if ('keys' in todo) {
    const channels = Object.keys(breed.rest);
    a.phase = clamp(todo.phase, 0, 3);
    treads = todo.treads ?? [];
    a.q = curve([{ at: 0, pose: a.from }, ...todo.keys], a.phase, channels, { ...a.from });
  } else for (const c of Object.keys(breed.rest)) a.q[c] = lerp(a.q[c]!, todo.to[c]!, todo.rate);

  tread(a, breed, f, moved, depth, last, treads, jumped);
  if (['dead', 'down', 'finished', 'out'].includes(f.state)) a.thud = last < HITS && a.phase >= HITS;
  a.dip.v += (breed.weight ?? 0) * a.landed.length;
  if (!f.hidden) a.spot = { x: f.x, z: f.z };
  spring(a.drag, clamp((a.speed - before) * 1.6 + a.speed * 0.12, -1.4, 1.4), 0.12, 0.84);
  spring(a.dip, 0, 0.2, 0.74);
  a.sunk = clamp(a.sunk + (f.hidden ? 1 / 16 : -1 / 14), 0, 1);
  return a;
}

/** La pata que queda en su sitio al volverse: la de la otra punta del mismo lado. */
function mirror(breed: Breed<Shape>, i: number): number {
  const mine = breed.paws[i]!;
  let best = i;
  let gap = Infinity;
  breed.paws.forEach((p, j) => { const d = Math.abs(p.x + mine.x) + Math.abs(p.z - mine.z) * 4; if (d < gap) { gap = d; best = j; } });
  return best;
}

function tread(a: Life, breed: Breed<Shape>, f: Fighter, moved: number, depth: number, was: number, treads: readonly Tread[] | undefined, jumped: boolean): void {
  const { paws } = a;
  const home = (i: number): number => (breed.home ? breed.home(i, a.q) : breed.paws[i]!.x);
  // `skid`: resbala con el cuerpo en vez de quedarse clavada.
  const grip = 1 - clamp(a.q.skid ?? 0, 0, 1);
  for (const p of paws) { p.x -= moved * grip; p.fx -= moved * grip; p.z -= depth * grip; p.fz -= depth * grip; }
  if (jumped) paws.forEach((p, i) => { p.x = home(i); p.z = breed.paws[i]!.z; p.u = 1; p.h = 0; });
  const down = (p: Paw, i: number): void => { p.u = 1; p.h = 0; a.landed.push(i); };
  const lift = (p: Paw, n: number, high: number): void => { p.u = 0; p.fx = p.x; p.fz = p.z; p.fh = p.h; p.n = n; p.high = high; };
  const fly = (p: Paw, i: number, x: number, z: number, u: number, trail = 0, reach = 0): void => {
    p.u = Math.min(1, u);
    const k = soft(p.u);
    // Al despegar sigue hacia atrás un poco; antes de pisar se estira más allá y recoge.
    p.x = lerp(p.fx, x, k) + (p.u < 0.5 ? -trail : reach) * Math.sin(Math.PI * 2 * (p.u % 0.5));
    p.z = lerp(p.fz, z, k);
    p.h = Math.max(Math.sin(Math.PI * p.u) * p.high, p.fh * (1 - k));
    if (p.u >= 1) down(p, i);
  };
  const s = scaleOf(f);
  const [ahead, deep] = [(a.pace.x * a.side) / s, a.pace.z / s];
  const dist = Math.hypot(ahead, deep);
  const gait = breed.gait?.(a.speed);
  const walking = gait && a.pace.on;
  const held = paws.map((_, i) => breed.held?.(i, a.q) ?? { k: 0, x: 0, h: 0 });
  // La que iba por el aire al arrancar, al pararse o al cambiar de sentido sigue desde donde está.
  const way = walking && Math.abs(ahead) > 0.3 * dist ? Math.sign(ahead) : a.way;
  if (!!walking !== a.walking || way !== a.way) for (const p of paws) if (p.u < 1) lift(p, breed.quick, p.high);
  if (walking) {
    const dir = { x: ahead / dist, z: deep / dist };
    const long = 1 / Math.hypot(dir.x / gait.long, dir.z / (gait.long * DEEP));
    const swing = 1 - gait.duty;
    // Al arrancar sale primero la que más atrás se ha quedado.
    if (!a.walking) {
      const back = paws.map((p, i) => (p.x - home(i)) * dir.x + (p.z - breed.paws[i]!.z) * dir.z - i * 0.01);
      const first = back.indexOf(Math.min(...back));
      a.cycle = (((gait.falls[first]! - swing) % 1) + 1) % 1;
    }
    a.cycle = (a.cycle + dist / long) % 1;
    const half = (gait.duty * long) / 2;
    paws.forEach((p, i) => {
      if (held[i]!.k > 0.02) return;
      const [hx, hz] = [home(i), breed.paws[i]!.z];
      const at = (((a.cycle - gait.falls[i]! + swing) % 1) + 1) % 1;
      const behind = (p.x - hx) * dir.x + (p.z - hz) * dir.z;
      if (p.u >= 1 && ((at < swing * 0.6 && behind < half * 0.6) || behind < -half * 1.35 || Math.abs(p.z - hz) > WIDE)) lift(p, 0, gait.high * (0.5 + 0.5 * Math.abs(dir.x)));
      if (p.u >= 1) return;
      // Si salió tarde aprieta el paso, pero nunca da un tirón.
      const left = at < swing ? (swing - at) * long : 0;
      fly(p, i, hx + dir.x * half, hz + dir.z * half, p.u + Math.min(HASTE, ((1 - p.u) * dist) / Math.max(dist, left)), (gait.trail ?? 0) * dir.x, (gait.reach ?? 0) * dir.x);
    });
  } else {
    const busy = paws.some((p) => p.u < 1);
    paws.forEach((p, i) => {
      if (held[i]!.k > 0.02) return;
      const to = home(i);
      const step = treads?.find((q) => q.paw === i && a.phase > q.at && was < q.by);
      if (step) {
        if (p.u >= 1 || was <= step.at) lift(p, 0, step.high ?? 8);
        fly(p, i, breed.paws[i]!.x + step.x, breed.paws[i]!.z, (a.phase - step.at) / (step.by - step.at));
        return;
      }
      const off = Math.hypot(p.x - to, p.z - breed.paws[i]!.z);
      // En pleno golpe solo se mueve la que ya no llega; en calma, todas vuelven a su sitio, por turnos.
      if (p.u >= 1 && (off > breed.slack || (!treads && off > 4 && !busy && worst(paws, breed, home) === i))) lift(p, off > breed.slack ? 5 : breed.quick, Math.min(9, 3 + off * 0.25));
      if (p.u < 1) fly(p, i, to, breed.paws[i]!.z, p.u + 1 / Math.max(3, p.n || breed.quick));
    });
  }
  a.walking = !!walking;
  a.way = way;
  // Las que lleva la postura caen donde las deja.
  paws.forEach((p, i) => {
    const { k, x, h } = held[i]!;
    if (k <= 0.02) { if (p.up) { p.up = false; p.h = 0; p.u = 1; a.landed.push(i); } return; }
    p.up = true;
    p.u = 1;
    p.x = lerp(p.x, x, k);
    p.z = lerp(p.z, breed.paws[i]!.z, k);
    p.h = h * k;
  });
}
const worst = (paws: readonly Paw[], breed: Breed<Shape>, home: (i: number) => number): number => {
  const off = paws.map((p, i) => Math.hypot(p.x - home(i), p.z - breed.paws[i]!.z));
  return off.indexOf(Math.max(...off));
};

/** Quién se mueve así: de momento, solo a prueba. El cuerpo sin cabeza va aparte: sigue siendo un hombre. */
export const isWild = (motion: Motion, f: Pick<Fighter, 'kind'>): boolean => motion === 'todo' && KINDS[f.kind].beast === true;
