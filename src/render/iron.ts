import { ATTACKS, KINDS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { flicker, glow } from './blaze';
import { drawTell, knee, type Pt } from './figure';
import { between, carried, ease, isFlat, kit, tellColor, type Look } from './limbs';
import type { Bone, Dot, Plate } from './rigs';
import { blow, fall, recoil, type Beat, type Breed, type Tread } from './wild';

/** Lámina `hierro`: una estatua que anda. La cabeza mira a la derecha. */
const UNIT = 0.19;
const HIP: Dot = [471, 418];
const WHOLE: Plate = { box: [307, 63, 326, 430], at: HIP };
const CRACKED: Plate = { box: [658, 63, 326, 430], at: [822, 418] };
/** En orden: el de delante, el de detrás. */
const SHOULDERS: readonly [Dot, Dot] = [[346, 158], [596, 158]];
const NECK: Dot = [470, 92];
const HEAD: Plate = { box: [80, 66, 188, 217], at: [146, 256] };
const EYE: Dot = [224, 161];
const UPPER: Bone = { box: [55, 531, 171, 262], a: [140, 612], b: [138, 772] };
const FIST: Bone = { box: [253, 538, 188, 377], a: [339, 566], b: [340, 748] };
const OPEN: Bone = { box: [463, 538, 208, 408], a: [546, 566], b: [548, 748] };
const THIGH: Bone = { box: [695, 557, 152, 243], a: [770, 580], b: [768, 772] };
const SHIN: Bone = { box: [858, 549, 152, 350], a: [934, 588], b: [926, 846] };
const REACH = [32, 36] as const;

const REST = { hip: 96, hx: 0, lean: 0.03, head: 0, s1: -0.2, e1: 0.35, s2: 0.35, e2: 0.75, f1x: -16, f1y: 0, f2x: 20, f2y: 0, rot: 0, up: 0 };
type Shape = typeof REST;
const as = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
const RAISED = as({ hip: 98, hx: -10, lean: -0.24, head: 0.1, s1: 2.75, e1: 3.5, s2: 2.5, e2: 3.3, f1x: -26, f2x: 26 });
const SMASHED = as({ hip: 78, hx: 14, lean: 0.62, head: -0.25, s1: 1.0, e1: 0.7, s2: 0.9, e2: 0.75, f1x: -34, f2x: 40 });
const COCKED = as({ hip: 94, hx: -12, lean: -0.1, s1: -1.3, e1: -0.2, s2: 0.8, e2: 1.7, f1x: -30, f2x: 24 });
const PUNCHED = as({ hip: 88, hx: 16, lean: 0.34, head: -0.15, s1: 1.45, e1: 1.55, s2: -0.4, e2: 0.4, f1x: -34, f2x: 38 });
const REELING = as({ hip: 88, hx: -8, lean: -0.3, head: -0.25, s1: -0.7, e1: -0.1, s2: 1.0, e2: 1.7, f1x: -24, f2x: 26 });
const FALLEN = as({ hip: 96, lean: -0.05, head: -0.1, s1: -0.4, e1: -0.1, s2: 0.5, e2: 0.4, f1x: -8, f2x: 18, rot: -1.5, up: 36 });

function shapeOf(f: Fighter, time: number, armed?: number): Shape {
  if (isFlat(f.state)) return between(REELING, FALLEN, ease(f.t / 22));
  if (f.state === 'stagger') return { ...REELING, lean: REELING.lean + Math.sin(time * 26) * 0.02 };
  if (f.state === 'attack' && f.attack) {
    const { active, recovery } = ATTACKS[f.attack];
    const windup = armed || ATTACKS[f.attack].windup;
    const [back, hit] = f.attack === 'cuff' ? [COCKED, PUNCHED] : [RAISED, SMASHED];
    const past = f.t - windup;
    if (past < 0) return between(REST, back, ease((f.t / windup) * 1.5));
    return past < active + 2 ? between(back, hit, ease((past + 1) / 4)) : between(hit, REST, ease(((past - active) / recovery - 0.5) * 2));
  }
  if (f.state !== 'walk') return as({ hip: 96 + Math.sin(time * 1.6) * 0.8 });
  // Pasos cortos y pesados: se vence hacia el pie que apoya.
  const a = f.walked * 0.055;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  return as({ hip: 93 + Math.abs(cos) * 4, hx: sin * 5, lean: 0.1 + sin * 0.05, f1x: sin * 26, f1y: Math.max(0, cos) * 12, f2x: -sin * 26, f2y: Math.max(0, -cos) * 12, s1: -0.1 - sin * 0.35, s2: 0.2 + sin * 0.35 });
}

const hang = (o: Pt, a: number, len: number): Pt => ({ x: o.x + Math.sin(a) * len, y: o.y + Math.cos(a) * len });

export function drawIron(ctx: CanvasRenderingContext2D, f: Fighter, s: Look): void {
  const { life } = s;
  const q = life ? (life.q as Shape) : shapeOf(f, s.time, s.windup);
  const [near, far] = life ? life.paws.map((p) => ({ x: p.x, y: p.h - p.z })) as [Pt, Pt] : [{ x: q.f1x, y: q.f1y }, { x: q.f2x, y: q.f2y }];
  const dead = f.state === 'dead';
  const open = f.stage > 0;
  // Al morir, el hierro se enfría.
  const heat = dead ? Math.max(0, 1 - f.t / 150) : open ? 0.75 + 0.25 * flicker(s.time) : 0;
  const cracks = open ? 1 : (1 - f.shield / KINDS.iron.shield) * 0.85;
  ctx.save();
  ctx.translate(0, -q.up);
  ctx.rotate(q.rot);
  const { plate, bone } = kit(ctx, 'hierro', UNIT, s.flash);
  const hip = { x: q.hx - (life?.drag.x ?? 0) * 2, y: -q.hip + (life?.dip.x ?? 0) };
  const at = (dot: Dot): Pt => carried(dot, HIP, hip, q.lean, UNIT);
  const arm = (i: 0 | 1, a: number, b: number): Pt => {
    const shade = i ? 'far' : 'plain';
    const elbow = hang(at(SHOULDERS[i]), a, REACH[0]);
    const wrist = hang(elbow, b, REACH[1]);
    bone(f.attack || !i ? FIST : OPEN, elbow, wrist, shade, true);
    bone(UPPER, at(SHOULDERS[i]), elbow, shade, true);
    return hang(wrist, b, 16);
  };
  const leg = (x: number, y: number, shade: 'plain' | 'far'): void => {
    const top = { x: hip.x + (shade === 'far' ? 15 : -13), y: hip.y + 8 };
    const ankle = { x, y: -y - 9 };
    const mid = knee(top, ankle, 42);
    bone(THIGH, top, mid, shade, true);
    bone(SHIN, mid, ankle, shade, true);
  };
  arm(1, q.s2, q.e2);
  leg(far.x, far.y, 'far');
  leg(near.x, near.y, 'plain');
  plate(WHOLE, hip, q.lean);
  if (cracks > 0) plate(CRACKED, hip, q.lean, 'plain', { alpha: cracks });
  const neck = at(NECK);
  const nod = q.lean * 0.6 + q.head - (life?.dip.x ?? 0) * 0.012;
  plate(HEAD, neck, nod);
  const fist = arm(0, q.s1, q.e1);
  const base = ctx.globalAlpha;
  if (heat > 0) {
    const heart = at([480, 215]);
    glow(ctx, heart.x, heart.y, 150, 150, 0.42 * heat);
    glow(ctx, heart.x, heart.y + 22, 60, 80, 0.4 * heat);
  }
  if (!dead) { const eye = carried(EYE, HEAD.at, neck, nod, UNIT); glow(ctx, eye.x, eye.y, 22, 16, 0.85); }
  ctx.globalAlpha = base;
  if (s.tell > 0) { ctx.save(); ctx.translate(fist.x, fist.y); drawTell(ctx, 0, s.tell, tellColor(s.danger), s.time); ctx.restore(); }
  ctx.restore();
}

const at = (when: number, o: Partial<Shape>): Beat<Shape> => ({ at: when, pose: as(o) });
/** Los dos puños: primero se encoge, luego los sube con todo el cuerpo, y deja que caigan. */
const HAMMER = [
  at(0.25, { hip: 89, hx: -3, lean: 0.17, head: -0.05, s1: 0.7, e1: 0.6, s2: 0.9, e2: 0.8 }), at(0.66, { hip: 99, hx: -13, lean: -0.22, head: 0.1, s1: 2.6, e1: 3.2, s2: 2.4, e2: 3.1 }), at(0.92, { hip: 101, hx: -18, lean: -0.33, head: 0.17, s1: 2.95, e1: 3.8, s2: 2.7, e2: 3.6 }),
  at(1, { hip: 83, hx: 11, lean: 0.52, head: -0.22, s1: 1.2, e1: 0.95, s2: 1.05, e2: 0.95 }), at(1.5, { hip: 74, hx: 17, lean: 0.7, head: -0.28, s1: 0.95, e1: 0.6, s2: 0.85, e2: 0.65 }), at(2, { hip: 73, hx: 17, lean: 0.71, head: -0.3, s1: 0.92, e1: 0.56, s2: 0.82, e2: 0.62 }),
  at(2.4, { hip: 77, hx: 15, lean: 0.62, head: -0.2, s1: 0.85, e1: 0.55, s2: 0.75, e2: 0.6 }), at(2.72, { hip: 89, hx: 6, lean: 0.26, s1: 0.3, e1: 0.4, s2: 0.5, e2: 0.7 }), at(3, {}),
];
/** Un puño, con el hombro detrás. */
const CUFF = [
  at(0.35, { hip: 92, hx: -6, lean: 0, head: 0.04, s1: -0.8, e1: 0.1, s2: 0.7, e2: 1.6 }), at(0.86, { hip: 91, hx: -16, lean: -0.15, head: 0.08, s1: -1.5, e1: -0.45, s2: 1, e2: 1.9 }),
  at(1, { hip: 88, hx: 14, lean: 0.3, head: -0.12, s1: 1.3, e1: 1.42, s2: -0.25, e2: 0.5 }), at(1.6, { hip: 86, hx: 21, lean: 0.42, head: -0.18, s1: 1.62, e1: 1.8, s2: -0.55, e2: 0.25 }), at(2.1, { hip: 86, hx: 20, lean: 0.41, head: -0.15, s1: 1.75, e1: 2.1, s2: -0.5, e2: 0.3 }), at(2.55, { hip: 91, hx: 9, lean: 0.18, s1: 0.8, e1: 1.3, s2: 0, e2: 0.6 }), at(3, {}),
];
const STRIDE = (x: number): Tread[] => [{ paw: 1, at: 0.72, by: 1, x, high: 16 }, { paw: 1, at: 2.4, by: 2.8, x: 0, high: 7 }];
const REEL = [at(1, { hip: 89, hx: -13, lean: -0.34, head: -0.3, s1: -0.8, e1: -0.2, s2: 1.1, e2: 1.8 }), at(1.8, { hip: 91, hx: -6, lean: -0.1, head: 0.05, s1: -0.3, e1: 0.2, s2: 0.6, e2: 1.1 }), at(3, {})];
/** Cuando se abre del todo: se tambalea, se vence hacia delante y le cuesta enderezarse. */
const SPLIT = [at(1, { hip: 88, hx: -14, lean: -0.36, head: -0.34, s1: -0.9, e1: -0.3, s2: 1.2, e2: 1.9 }), at(1.45, { hip: 76, hx: 6, lean: 0.46, head: 0.36, s1: 0.3, e1: 0.05, s2: 0.6, e2: 0.4 }), at(1.9, { hip: 78, hx: 5, lean: 0.4, head: 0.3, s1: 0.2, e1: 0.05, s2: 0.5, e2: 0.35 }), at(2.4, { hip: 79, hx: 4, lean: 0.4, head: 0.22, s1: 0.25, e1: 0.1, s2: 0.5, e2: 0.4 }), at(3, {})];
const BACK: Tread[] = [{ paw: 0, at: 0.4, by: 1.05, x: -15, high: 8 }, { paw: 0, at: 2.4, by: 2.85, x: 0, high: 6 }];
/** Se le van las rodillas, duda, y cae de espaldas todo de una pieza. */
const TOPPLE = [
  at(0.16, { hip: 89, hx: -10, lean: -0.3, head: -0.25, s1: -0.7, e1: -0.1, s2: 1, e2: 1.6 }), at(0.36, { hip: 82, hx: 6, lean: 0.26, head: 0.3, s1: 0.2, e1: 0.1, s2: 0.4, e2: 0.3 }), at(0.5, { hip: 91, hx: -4, lean: -0.08, head: 0, s1: -0.1, e1: 0, s2: 0.3, e2: 0.2, rot: -0.1, up: 2 }),
  at(0.66, { ...FALLEN, rot: -0.6, up: 14, s1: 0.5, e1: 0.8, s2: 0.9, e2: 1.1 }), at(0.8, { ...FALLEN, rot: -1.52, up: 34, s1: 0.4, e1: 0.8 }), at(0.88, { ...FALLEN, rot: -1.43, up: 38, s1: -0.1, e1: 0.2 }), at(1, FALLEN), at(2, FALLEN),
  at(2.5, { ...FALLEN, hip: 80, rot: -0.7, up: 16, lean: 0.4 }), at(3, {}),
];

export const IRON: Breed<Shape> = {
  rest: REST, paws: [{ x: -16, z: 0 }, { x: 20, z: 0 }], slack: 46, quick: 14, weight: 1.9,
  held: (i, q) => ({ k: Math.max(0, Math.min(1, -q.rot * 5)), x: i ? q.f2x : q.f1x, h: i ? q.f2y : q.f1y }),
  gait: () => ({ long: 88, duty: 0.62, falls: [0, 0.5], high: 14 }),
  doing(f, c) {
    switch (f.state) {
      case 'attack': return f.attack === 'cuff' ? { keys: CUFF, phase: blow(f, c), treads: STRIDE(16) } : { keys: HAMMER, phase: blow(f, c), treads: STRIDE(18) };
      case 'stagger': return { keys: f.duration > 50 ? SPLIT : REEL, phase: recoil(f, 12), treads: BACK };
      case 'dead': case 'down': case 'finished': case 'out': return { keys: TOPPLE, phase: fall(f, 50, 34) };
      case 'walk': {
        // Se vence hacia el pie que apoya, y los brazos van al revés que las piernas.
        const [near, far] = c.life.paws as unknown as [{ x: number }, { x: number }];
        const open = Math.max(-1, Math.min(1, (near.x - far.x + 10) / 52));
        const k = c.cycle * Math.PI * 2;
        return { to: as({ hip: 91 - Math.cos(2 * (k - 0.4)) * 3, hx: Math.sin(k + 0.5) * 5, lean: 0.12 + Math.sin(k + 0.5) * 0.045, head: -0.04 - Math.sin(k + 0.5) * 0.03, s1: -0.05 - open * 0.42, e1: 0.4 - open * 0.3, s2: 0.25 + open * 0.42, e2: 0.7 + open * 0.3 }), rate: 0.3 };
      }
      default: return { to: as({ hip: 95 + Math.sin(c.time * 1.6) * 0.9, lean: 0.03 + Math.sin(c.time * 1.6 + 0.6) * 0.012, s1: -0.2 + Math.sin(c.time * 1.6 + 1) * 0.03, s2: 0.35 + Math.sin(c.time * 1.6 + 1.4) * 0.03 }), rate: 0.12 };
    }
  },
};
