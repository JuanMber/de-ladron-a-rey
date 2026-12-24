import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { drawTell, type Pt } from './figure';
import { shaded } from './puppet';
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
const span = ({ a, b }: Bone): number => Math.hypot(b[0] - a[0], b[1] - a[1]) * UNIT;

/** Un lobo pintado, mirando a la derecha y con el origen entre las patas. */
export function drawPaintedWolf(ctx: Ctx, f: Fighter, s: { flash: number; tell: number; time: number }): void {
  const lying = f.state === 'dead' || f.state === 'down' || f.state === 'finished' || f.state === 'out';
  const biting = f.state === 'attack';
  const { windup, active } = ATTACKS.bite;
  const crouch = biting && f.t < windup ? Math.min(1, f.t / 12) : 0;
  const leap = biting && f.t >= windup && f.t < windup + active + 6 ? Math.sin(((f.t - windup) / (active + 6)) * Math.PI) : 0;
  const run = f.state === 'walk';
  const hurt = f.state === 'stagger' || f.state === 'kneel';
  const a = f.walked * 0.055;
  const base = ctx.globalAlpha;

  const stamp = (box: Box, at: Dot, shade: 'plain' | 'far'): void => {
    const [x, y, w, h] = box;
    const k = shaded('lobo').width / 1024;
    ctx.scale(UNIT, UNIT);
    ctx.drawImage(shaded('lobo', shade), x * k, y * k, w * k, h * k, x - at[0], y - at[1], w, h);
    if (s.flash > 0) {
      ctx.globalAlpha = base * s.flash * 0.55;
      ctx.drawImage(shaded('lobo', 'flash'), x * k, y * k, w * k, h * k, x - at[0], y - at[1], w, h);
      ctx.globalAlpha = base;
    }
  };
  const plate = (box: Box, at: Dot, x: number, y: number, angle: number, flip = false): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (flip) ctx.scale(-1, 1);
    stamp(box, at, 'plain');
    ctx.restore();
  };
  const bone = (b: Bone, from: Pt, to: Pt, shade: 'plain' | 'far'): void => {
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x) - Math.atan2(b.b[1] - b.a[1], b.b[0] - b.a[0]));
    stamp(b.box, b.a, shade);
    ctx.restore();
  };
  /** `bend`: hacia dónde dobla la pata. El codo va atrás; la rodilla, adelante. */
  const leg = (l: Leg, top: Pt, paw: Pt, bend: 1 | -1, shade: 'plain' | 'far'): void => {
    const u = span(l.upper);
    const v = span(l.lower);
    const dx = paw.x - top.x;
    const dy = paw.y - top.y;
    const d = Math.max(Math.abs(u - v) + 1, Math.min(u + v - 0.4, Math.hypot(dx, dy)));
    const toward = Math.atan2(dy, dx);
    const open = Math.acos((u * u + d * d - v * v) / (2 * u * d));
    const joint = { x: top.x + Math.cos(toward - bend * open) * u, y: top.y + Math.sin(toward - bend * open) * u };
    const end = { x: top.x + Math.cos(toward) * d, y: top.y + Math.sin(toward) * d };
    bone(l.lower, joint, end, shade);
    bone(l.upper, top, joint, shade);
  };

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
    leg(l, top, paw, front ? -1 : 1, shade);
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
