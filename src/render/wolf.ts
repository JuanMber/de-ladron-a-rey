import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { drawTell, type Pt } from './figure';
import { carried, kit } from './limbs';
import { blow, fall, recoil, type Beat, type Breed, type Life } from './wild';
import type { Bone, Box, Dot } from './rigs';

type Ctx = CanvasRenderingContext2D;

/** Lámina `lobo`, en coordenadas de 1024. Mira a la derecha. */
const BODY: Box = [144, 336, 738, 286];
const CALM: Box = [38, 48, 283, 275];
const FIERCE: Box = [378, 48, 281, 275];
const NECK: Dot = [112, 238];
const FIERCE_NECK: Dot = [450, 238];
const TAIL: Box = [702, 86, 286, 210];
const TAIL_ROOT: Dot = [724, 124];
const FRONT = { upper: { box: [84, 667, 134, 197], a: [145, 712], b: [157, 832] }, lower: { box: [308, 678, 142, 279], a: [357, 712], b: [366, 936] } } as const satisfies Record<string, Bone>;
const HIND = { upper: { box: [528, 663, 164, 208], a: [608, 716], b: [616, 836] }, lower: { box: [782, 674, 152, 280], a: [868, 706], b: [842, 936] } } as const satisfies Record<string, Bone>;
type Leg = typeof FRONT | typeof HIND;

/** De coordenadas de lámina a las del esqueleto. */
const UNIT = 0.15;
/** Punto del lomo que hace de origen, a medio camino entre hombro y cadera. */
const MIDDLE: Dot = [478, 512];

/** Un lobo pintado, mirando a la derecha y con el origen entre las patas. */
export function drawWolf(ctx: Ctx, f: Fighter, s: { flash: number; tell: number; time: number; windup?: number; life?: Life }): void {
  if (s.life) { paint(ctx, s as typeof s & { life: Life }); return; }
  const lying = f.state === 'dead' || f.state === 'down' || f.state === 'finished' || f.state === 'out';
  const biting = f.state === 'attack';
  const blow = ATTACKS[f.attack === 'pounce' ? 'pounce' : 'bite'];
  const { active } = blow;
  const windup = s.windup || blow.windup;
  const crouch = biting && f.t < windup ? Math.min(1, f.t / 12) : 0;
  const leap = biting && f.t >= windup && f.t < windup + active + 6 ? Math.sin(((f.t - windup) / (active + 6)) * Math.PI) : 0;
  const run = f.state === 'walk';
  const hurt = f.state === 'stagger' || f.state === 'kneel';
  const a = f.walked * 0.055;

  const { plate: put, limb } = kit(ctx, 'lobo', UNIT, s.flash);
  const plate = (box: Box, at: Dot, x: number, y: number, angle: number, flip = false): void => put({ box, at }, { x, y }, angle, 'plain', { flip });

  ctx.save();
  if (!lying) { ctx.translate(0, -leap * 26); ctx.rotate(-leap * 0.18 + (hurt ? 0.08 : 0)); }
  const y = lying ? -16 : -48 + (run ? Math.abs(Math.sin(a)) * -4 : Math.sin(s.time * 3) * 0.8) + crouch * 13 + (hurt ? 6 : 0);
  const legs = (l: Leg, phase: number, x: number, shade: 'plain' | 'far'): void => {
    const front = l === FRONT;
    const top = { x, y: y + (front ? 2 : 0) };
    let paw: Pt;
    // Caído de bruces, con las patas abiertas.
    if (lying) paw = { x: x + (front ? 48 : -46) - (shade === 'far' ? 7 : 0), y: shade === 'far' ? -9 : -4 };
    else if (leap) paw = { x: x + (front ? 40 : -40) * (0.4 + leap * 0.6), y: y + 28 };
    else if (run) paw = { x: x + Math.sin(a + phase) * 27, y: -4 - Math.max(0, Math.cos(a + phase)) * 13 };
    else paw = { x: x + (front ? 3 + crouch * 9 : -4 - crouch * 9) + (shade === 'far' ? 6 : 0), y: -4 - crouch * 2 };
    // El codo dobla atrás; la rodilla, adelante.
    limb(l.upper, l.lower, top, paw, front ? -1 : 1, shade);
  };
  legs(HIND, 2.2, -31, 'far');
  legs(FRONT, 5.2, 38, 'far');
  const wag = Math.sin(s.time * 5 + f.id) * 0.1;
  plate(TAIL, TAIL_ROOT, -43, y - 9, lying ? 0.02 : run ? 0.42 + wag : leap ? 0.5 : -0.12 + wag, true);
  plate(BODY, MIDDLE, 0, y, lying ? 0.03 : crouch * 0.1);
  legs(HIND, 0, -36, 'plain');
  legs(FRONT, 3.1, 34, 'plain');
  const open = !lying && (leap > 0.15 || crouch > 0.5 || hurt);
  const hx = 46;
  const hy = y - 13 + (lying ? 11 : crouch * 9 - leap * 4 + (run ? 3 : 0));
  plate(open ? FIERCE : CALM, open ? FIERCE_NECK : NECK, hx, hy, lying ? 0.72 : crouch * 0.12 - leap * 0.1 + (run ? 0.1 : Math.sin(s.time * 2) * 0.02));
  if (s.tell > 0) { ctx.save(); ctx.translate(hx + 26, hy - 5); drawTell(ctx, 10, s.tell, '255,232,190', s.time); ctx.restore(); }
  ctx.restore();
}

/**
 * `arch`: el lomo encogido (+) o estirado (-).
 * `y`: lo que baja el lomo; `pitch`: morro abajo (+) o arriba (-); `nx`, `ny`: lo que estira el cuello.
 * `fa` y `ha`: cuánto manda la postura en las patas de delante y de detrás; `fx`, `fh`, `hx`, `hh`, dónde las lleva.
 */
const REST = { x: 0, y: 0, pitch: 0, head: 0, nx: 0, ny: 0, jaw: 0, tail: -0.12, fa: 0, fx: 0, fh: 0, ha: 0, hx: 0, hh: 0, arch: 0 };
type Shape = typeof REST;
const as = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
const at = (when: number, o: Partial<Shape>): Beat<Shape> => ({ at: when, pose: as(o) });

/** Se recoge sobre las patas de detrás, se dispara y cierra la boca al llegar. */
const BITE = [
  at(0.4, { x: -7, y: 8, pitch: 0.03, ny: 5, tail: -0.3 }), at(0.85, { x: -14, y: 14, pitch: -0.05, ny: 7, head: -0.04, jaw: 0.8, tail: -0.35 }),
  at(1, { x: 4, y: -4, pitch: -0.16, nx: 9, jaw: 1, tail: 0.3, fa: 1, fx: 22, fh: 24, ha: 0.4, hx: -22, hh: 3 }),
  at(1.45, { x: 8, y: -6, pitch: 0.02, nx: 12, head: 0.12, jaw: 1, tail: 0.45, fa: 1, fx: 24, fh: 20, ha: 1, hx: -26, hh: 14 }),
  at(1.8, { x: 8, y: 1, pitch: 0.16, nx: 10, head: 0.2, jaw: 0, tail: 0.35, fa: 1, fx: 14, fh: 2, ha: 1, hx: -16, hh: 18 }),
  at(2.05, { x: 12, y: 9, pitch: 0.17, nx: 4, head: 0.22, tail: 0.1, hx: -2, ha: 0.6, hh: 4 }), at(2.35, { x: 7, y: 10, pitch: 0.02, head: 0.1, ny: 3 }), at(3, {}),
];
/** El salto del jefe de la manada: se encoge mucho antes, vuela y tarda en recomponerse. */
const POUNCE = [
  at(0.3, { x: -7, y: 11, pitch: 0.05, ny: 6, tail: -0.3 }), at(0.7, { x: -15, y: 19, pitch: -0.05, ny: 6, jaw: 0.7, tail: -0.4 }), at(0.93, { x: -20, y: 21, pitch: -0.1, ny: 6, head: -0.06, jaw: 1, tail: -0.4 }),
  at(1.12, { x: 0, y: -14, pitch: -0.36, nx: 7, jaw: 1, tail: 0.2, fa: 1, fx: 20, fh: 40, ha: 0.5, hx: -26, hh: 4 }),
  at(1.5, { x: 4, y: -34, pitch: -0.04, nx: 11, jaw: 1, tail: 0.5, fa: 1, fx: 26, fh: 48, ha: 1, hx: -28, hh: 42 }),
  at(1.86, { x: 6, y: -14, pitch: 0.24, nx: 11, head: 0.06, jaw: 1, tail: 0.6, fa: 1, fx: 20, fh: 14, ha: 1, hx: -22, hh: 46 }),
  at(2.03, { x: 10, y: 9, pitch: 0.27, nx: 5, head: 0.2, tail: 0.5, fx: 12, ha: 1, hx: -10, hh: 26 }), at(2.16, { x: 17, y: 20, pitch: 0.05, head: 0.3, ny: 6, tail: 0.1, ha: 0.4, hx: 4, hh: 2 }),
  at(2.4, { x: 10, y: 15, pitch: 0.02, head: 0.34, ny: 5 }), at(2.7, { x: 3, y: 7, head: -0.1 }), at(3, {}),
];
const HURT = [
  at(0.6, { x: -7, y: 3, pitch: -0.17, head: -0.3, nx: -4, jaw: 1, tail: -0.5 }), at(1, { x: -10, y: 10, pitch: -0.08, head: 0.3, nx: -5, ny: 7, jaw: 1, tail: -0.55 }),
  at(1.7, { x: -5, y: 8, pitch: 0.05, head: 0.18, ny: 5, jaw: 1, tail: -0.4 }), at(3, {}),
];
/** De bruces, con las patas abiertas. */
const FLAT: Partial<Shape> = { y: 32, pitch: 0.03, head: 0.72, ny: 13, tail: 0.02, fa: 1, fx: 40, ha: 1, hx: -40 };
/** Le fallan las patas de delante, luego las de detrás, y la cabeza llega la última. */
const FALL = [
  at(0.2, { x: -5, y: -4, pitch: -0.2, head: -0.35, nx: -3, jaw: 1, tail: 0.3 }), at(0.5, { x: 0, y: 15, pitch: 0.24, head: 0.1, jaw: 1, tail: 0.5, fa: 1, fx: 14 }),
  at(0.68, { ...FLAT, y: 25, pitch: 0.2, head: 0.3, ny: 4, jaw: 1, tail: 0.5, fx: 30, hx: -12 }), at(0.82, { ...FLAT, y: 32, pitch: -0.02, head: 0.42, ny: 7, tail: 0.3 }), at(0.9, { ...FLAT, y: 28, head: 0.66, ny: 10, tail: 0.1 }),
  at(1, FLAT), at(2, FLAT), at(2.4, { ...FLAT, y: 20, pitch: -0.16, head: 0.1, ny: 4, fx: 8, ha: 1, hx: -26 }), at(2.75, { y: 7, pitch: 0.04, head: 0.2, hx: -8, ha: 0.3 }), at(3, {}),
];

/** Delante cerca, detrás cerca, delante lejos, detrás lejos. */
const PAWS = [{ x: 38, z: 0 }, { x: -40, z: 0 }, { x: 46, z: -5 }, { x: -32, z: -5 }] as const;
/** De aquí para arriba, galopa. */
const FAST = 2.4;
const isFront = (i: number): boolean => i % 2 === 0;
const wave = (cycle: number, peak: number): number => Math.cos((cycle - peak) * Math.PI * 2);

export const WOLF: Breed<Shape> = {
  rest: REST, paws: PAWS, slack: 30, quick: 8,
  held: (i, q) => (isFront(i) ? { k: Math.min(1, q.fa), x: PAWS[i]!.x + q.fx + (i > 1 ? -5 : 0), h: q.fh * (i > 1 ? 0.8 : 1) } : { k: Math.min(1, q.ha), x: PAWS[i]!.x + q.hx + (i > 1 ? 4 : 0), h: q.hh * (i > 1 ? 1.15 : 1) }),
  // A la carrera, primero las de detrás y luego las de delante; al paso, cruzadas.
  gait: (speed) => (speed > FAST ? { long: 104, duty: 0.38, falls: [0.54, 0.11, 0.43, 0], high: 19, trail: 17, reach: 15 } : speed < 0 ? { long: 58, duty: 0.6, falls: [0, 0.5, 0.5, 0], high: 8 } : { long: 74, duty: 0.52, falls: [0, 0.54, 0.5, 0.04], high: 11, trail: 6, reach: 5 }),
  doing(f, c) {
    switch (f.state) {
      case 'attack': return { keys: f.attack === 'pounce' ? POUNCE : BITE, phase: blow(f, c) };
      case 'stagger': return { keys: HURT, phase: recoil(f) };
      case 'dead': case 'down': case 'finished': case 'out': return { keys: FALL, phase: fall(f, 24, 18) };
      case 'kneel': case 'held': return { to: as({ x: -4, y: 9, pitch: 0.04, head: 0.2, ny: 6, jaw: 1, tail: -0.5 }), rate: 0.25 };
      case 'walk': {
        const k = c.cycle;
        // Encogido en el aire, mete las patas de detrás; estirado, empuja con ellas y alcanza con las de delante.
        if (c.speed > FAST) return { to: as({ x: wave(k, 0.4) * 3, y: 2 - wave(k, 0.96) * 6, pitch: -wave(k, 0.17) * 0.13, arch: wave(k, 0) , head: wave(k, 0.24) * 0.1 + 0.06, nx: 5 + wave(k, 0.42) * 5, ny: 3 + wave(k, 0.7) * 3, tail: 0.3 + wave(k, 0.55) * 0.24 }), rate: 0.75 };
        return { to: as({ y: 2 - wave(k * 2, 0.35) * 1.8, pitch: wave(k * 2, 0.1) * 0.018, head: 0.08, nx: 2, ny: 6, tail: -0.05 + wave(k, 0.2) * 0.08 }), rate: 0.4 };
      }
      default: {
        // Antes de atacar baja la cabeza y enseña los dientes.
        const keen = f.aware && f.cooldown < 24 && c.w.phase === 'fight' ? 1 : 0;
        return { to: as({ y: Math.sin(c.time * 3) * 0.8 + keen * 5, head: Math.sin(c.time * 2) * 0.02, ny: keen * 7, nx: keen * 3, jaw: keen, tail: -0.12 + Math.sin(c.time * 5) * 0.08 - keen * 0.15 }), rate: 0.22 };
      }
    }
  },
};

function paint(ctx: Ctx, s: { flash: number; tell: number; time: number; life: Life }): void {
  const { life } = s;
  const q = life.q as Shape;
  const { plate: put, bowed, limb } = kit(ctx, 'lobo', UNIT, s.flash);
  const mid = { x: q.x, y: -48 + q.y + life.dip.x };
  const long = 1 - q.arch * 0.06;
  const bend = (x: number): number => q.arch * 9 * ((x / 46) ** 2 - 0.35);
  const on = (at: number, down: number, x = at * long, y = down + bend(at)): Pt => ({ x: mid.x + x * Math.cos(q.pitch) - y * Math.sin(q.pitch), y: mid.y + x * Math.sin(q.pitch) + y * Math.cos(q.pitch) });
  const leg = (i: number, shade: 'plain' | 'far'): void => {
    const front = isFront(i);
    const l = front ? FRONT : HIND;
    const p = life.paws[i]!;
    const top = front ? on(shade === 'far' ? 38 : 34, 2) : on(shade === 'far' ? -31 : -36, 0);
    limb(l.upper, l.lower, top, { x: p.x, y: -4 - p.h + p.z }, front ? -1 : 1, shade);
  };
  leg(3, 'far');
  leg(2, 'far');
  put({ box: TAIL, at: TAIL_ROOT }, on(-43, -9), q.tail + q.pitch * 0.5 - life.drag.x * 0.35 + life.dip.x * 0.02, 'plain', { flip: true });
  if (Math.abs(q.arch) < 0.03) put({ box: BODY, at: MIDDLE }, mid, q.pitch);
  else bowed({ box: BODY, at: MIDDLE }, mid, q.pitch, long, bend);
  leg(1, 'plain');
  leg(0, 'plain');
  const open = q.jaw > 0.5;
  const neck = on(46 + q.nx, -13 + q.ny);
  // La cabeza se mantiene; es el cuerpo el que cabecea debajo.
  const nod = q.head + q.pitch * 0.45 - life.drag.x * 0.08;
  put({ box: open ? FIERCE : CALM, at: open ? FIERCE_NECK : NECK }, neck, nod);
  if (s.tell > 0) { const eye = carried([285, 205], NECK, neck, nod, UNIT); ctx.save(); ctx.translate(eye.x, eye.y); drawTell(ctx, 10, s.tell, '255,232,190', s.time); ctx.restore(); }
}
