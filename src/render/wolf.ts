import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { drawTell, type Pt } from './figure';
import { kit } from './limbs';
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
export function drawWolf(ctx: Ctx, f: Fighter, s: { flash: number; tell: number; time: number; windup?: number }): void {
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
