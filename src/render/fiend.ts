import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { glow } from './blaze';
import { puff, stampAt } from './brush';
import { drawTell } from './figure';
import { between, carried, ease, isFlat, kit, tellColor, type Look } from './limbs';
import type { Bone, Dot, Plate } from './rigs';
import { scaleOf } from './stance';
import { blow, recoil, soft, type Beat, type Breed, type Life } from './wild';

type Ctx = CanvasRenderingContext2D;

/** Lámina `demonio`: huesos y vendas de un mono que nunca fue tal. Mira a la derecha. */
const UNIT = 0.215;
const HIP: Dot = [253, 555];
const BODY: Plate = { box: [189, 346, 532, 268], at: HIP };
const SHOULDER: Dot = [628, 484];
const NECK: Dot = [690, 452];
const SHUT: Plate = { box: [16, 47, 328, 270], at: [128, 268] };
const OPEN: Plate = { box: [387, 47, 331, 270], at: [499, 268] };
const EYE: Dot = [222, 122];
const ARM: Bone = { box: [82, 661, 89, 296], a: [126, 700], b: [125, 928] };
const HAND: Bone = { box: [282, 656, 120, 348], a: [318, 688], b: [326, 866] };
const THIGH: Bone = { box: [536, 658, 104, 252], a: [588, 690], b: [583, 885] };
const SHIN: Bone = { box: [760, 658, 187, 252], a: [815, 690], b: [796, 906] };
const FOOT: Plate = { box: [760, 896, 187, 69], at: [796, 912] };
/** Lo que mide la mano más allá de la muñeca. */
const PALM = 26;

const REST = { hy: -72, hx: -44, turn: -0.2, head: 0.1, h1x: 48, h1y: 0, h2x: 72, h2y: 0, f1x: -44, f1y: 0, f2x: -22, f2y: 0 };
type Shape = typeof REST;
const as = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
const COILED = as({ hy: -56, hx: -56, turn: -0.12, head: -0.18, h1x: 26, h2x: 44, f1x: -62, f2x: -40 });
const FLYING = as({ hy: -84, hx: -46, turn: -0.06, head: -0.16, h1x: 112, h1y: 66, h2x: 122, h2y: 88, f1x: -128, f1y: 44, f2x: -112, f2y: 62 });
const LANDED = as({ hy: -52, hx: -40, turn: 0.17, head: 0.5, h1x: 74, h2x: 94, f1x: -52, f2x: -24 });
const CLAWUP = as({ hy: -74, hx: -52, turn: -0.62, head: 0.3, h1x: 46, h1y: 150, h2x: 62, h2y: 24 });
const CLAWED = as({ hy: -60, hx: -34, turn: 0.02, head: 0.05, h1x: 126, h1y: 30, h2x: 60 });
const HURT = as({ hy: -66, hx: -56, turn: -0.52, head: -0.3, h1x: 30, h1y: 34, h2x: 58, h2y: 44 });
const FELLED = as({ hy: -24, hx: -50, turn: 0.1, head: 0.75, h1x: 88, h2x: 104, f1x: -118, f2x: -104 });

function shapeOf(f: Fighter, time: number, armed?: number): { shape: Shape; bite: boolean; arc: number } {
  const breathe = Math.sin(time * 4) * 1.4;
  if (isFlat(f.state)) return { shape: between(HURT, FELLED, ease(f.t / 14)), bite: false, arc: 0 };
  if (f.state === 'stagger') return { shape: HURT, bite: true, arc: 0 };
  if (f.state !== 'attack' || !f.attack) return { shape: as({ hy: REST.hy + breathe }), bite: false, arc: 0 };
  const { active, recovery } = ATTACKS[f.attack];
  const windup = armed || ATTACKS[f.attack].windup;
  const past = f.t - windup;
  if (f.attack === 'pounce') {
    if (past < 0) return { shape: between(REST, COILED, ease((f.t - 12) / 14)), bite: f.t > 16, arc: 0 };
    if (past < active) return { shape: between(COILED, FLYING, ease(past / 5)), bite: true, arc: Math.sin((past / active) * Math.PI) * 44 };
    // Cae con todo y se queda un momento hecho un ovillo: ahí se le pega.
    const k = (past - active) / recovery;
    const panting = { ...LANDED, hy: LANDED.hy + Math.sin(time * 11) * 2 };
    return { shape: k < 0.12 ? between(FLYING, panting, ease(k / 0.12)) : between(panting, REST, ease((k - 0.72) / 0.28)), bite: k < 0.12, arc: 0 };
  }
  if (past < 0) return { shape: between(REST, CLAWUP, ease(f.t / 9)), bite: false, arc: 0 };
  return { shape: past < active ? between(CLAWUP, CLAWED, ease(past / 3)) : between(CLAWED, REST, ease((past - active) / recovery - 0.3)), bite: true, arc: 0 };
}

export function drawFiend(ctx: Ctx, f: Fighter, s: Look): void {
  if (s.life) { paint(ctx, f, s, s.life); return; }
  const dead = f.state === 'dead';
  if (f.hidden) { drawLurk(ctx, f, s.time, 1); return; }
  const rising = f.attack === 'pounce' ? ease(f.t / 15) : 1;
  if (rising < 1) drawLurk(ctx, f, s.time, 1 - rising * 0.6);
  const fade = dead ? Math.max(0, 1 - Math.max(0, f.t - 40) / 70) : 1;
  if (dead) drawLurk(ctx, f, s.time, Math.min(1, f.t / 40) * fade, false);
  if (fade <= 0) return;
  const { shape: q, bite, arc } = shapeOf(f, s.time, s.windup);
  ctx.save();
  ctx.globalAlpha *= fade;
  // Sale del suelo, y muerto vuelve a hundirse en él.
  const sunk = (1 - rising) * 130 + (dead ? (1 - fade) * 40 : 0);
  if (sunk > 0) { ctx.beginPath(); ctx.rect(-220, -320, 440, 326); ctx.clip(); }
  ctx.translate(0, sunk - arc);
  const { plate, limb } = kit(ctx, 'demonio', UNIT, s.flash);
  const hip = { x: q.hx, y: q.hy };
  const shoulder = carried(SHOULDER, HIP, hip, q.turn, UNIT);
  const neck = carried(NECK, HIP, hip, q.turn, UNIT);
  const leg = (x: number, up: number, shade: 'plain' | 'far'): void => {
    const from = { x: hip.x + (shade === 'far' ? 7 : 0), y: hip.y };
    const { end } = limb(THIGH, SHIN, from, { x, y: -10 - up }, -1, shade);
    plate(FOOT, end, Math.min(1, up / 40) * 0.9, shade);
  };
  const arm = (x: number, up: number, shade: 'plain' | 'far'): void => {
    limb(ARM, HAND, { x: shoulder.x + (shade === 'far' ? 8 : 0), y: shoulder.y }, { x, y: -PALM - up }, 1, shade);
  };
  arm(q.h2x, q.h2y, 'far');
  leg(q.f2x, q.f2y, 'far');
  plate(BODY, hip, q.turn);
  leg(q.f1x, q.f1y, 'plain');
  const turn = q.head + q.turn * 0.35;
  plate(bite ? OPEN : SHUT, neck, turn);
  arm(q.h1x, q.h1y, 'plain');
  if (!isFlat(f.state)) {
    const eye = carried(EYE, SHUT.at, neck, turn, UNIT);
    const alpha = ctx.globalAlpha;
    glow(ctx, eye.x, eye.y, 24, 17, 0.8 * fade, 'ruby');
    ctx.globalAlpha = alpha;
    if (s.tell > 0) { ctx.save(); ctx.translate(eye.x, eye.y); drawTell(ctx, 0, s.tell, tellColor(s.danger), s.time); ctx.restore(); }
  }
  ctx.restore();
}

/** Bajo tierra es una mancha que corre, con dos brasas dentro. */
function drawLurk(ctx: Ctx, f: Fighter, time: number, alpha: number, eyes = true): void {
  ctx.save();
  const base = ctx.globalAlpha * alpha;
  ctx.globalAlpha = base;
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62);
  g.addColorStop(0, 'rgba(4,2,8,.96)'); g.addColorStop(0.62, 'rgba(6,3,10,.82)'); g.addColorStop(1, 'rgba(6,3,10,0)');
  ctx.save();
  ctx.scale(1, 0.3);
  ctx.fillStyle = g;
  ctx.fillRect(-64, -64, 128, 128);
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const k = (time * 0.7 + i * 0.2) % 1;
    ctx.globalAlpha = base * (1 - k) * 0.6;
    stampAt(ctx, puff('soot', i % 3), Math.sin(i * 2.4 + time) * 34, -k * 34, 54 * (0.6 + k * 0.5), 30 * (0.6 + k * 0.5));
  }
  if (eyes) for (const dx of [2, 17]) glow(ctx, dx, -5 + Math.sin(time * 3 + f.id) * 1.5, 17, 10, 0.95 * base, 'ruby');
  ctx.restore();
}

/** `deep`: lo que aún tiene bajo tierra; `arc`: lo que vuela; `free`: las manos y los pies van con la postura, no con el suelo; `h1`, solo la garra de delante. */
const WILD = { ...REST, deep: 0, arc: 0, jaw: 0, free: 0, h1: 0 };
type Wild = typeof WILD;
const like = (o: Partial<Wild>): Wild => ({ ...WILD, ...o });
const at = (when: number, o: Partial<Wild>): Beat<Wild> => ({ at: when, pose: like(o) });
const UNDER: Partial<Wild> = { ...COILED, deep: 130, h1x: 34, h1y: 40, h2x: 50, h2y: 40, free: 1 };
/** Saca las garras, se agarra al borde, sube el cuerpo a pulso, se encoge y salta. Cae de manos y el resto le pasa por encima. */
const LEAP = [
  at(0.16, { ...COILED, deep: 104, hy: -50, h1x: 56, h1y: 122, h2x: 74, h2y: 108, turn: -0.5, head: 0.2, free: 1 }), at(0.26, { ...COILED, deep: 84, hy: -54, h1x: 60, h1y: 84, h2x: 78, h2y: 84, turn: -0.45, free: 1 }),
  at(0.45, { ...COILED, deep: 6, hy: -70, hx: -44, turn: -0.2, head: 0, h1x: 52, h1y: 6, h2x: 72, h2y: 6, f1x: -56, f2x: -34, jaw: 1, free: 1 }), at(0.62, { ...COILED, hy: -58, h1x: 40, h2x: 60, jaw: 1, free: 1 }),
  at(0.93, { ...COILED, hy: -48, hx: -64, turn: -0.08, head: -0.2, h1x: 38, h2x: 58, jaw: 1, free: 1 }), at(1.12, { ...FLYING, turn: -0.4, h1x: 88, h1y: 70, h2x: 104, h2y: 84, f1x: -88, f1y: 6, f2x: -72, f2y: 14, arc: 14, jaw: 1, free: 1 }),
  at(1.5, { ...FLYING, arc: 45, jaw: 1, free: 1 }), at(1.84, { ...FLYING, turn: 0.2, head: -0.1, h1x: 106, h1y: 26, h2x: 120, h2y: 34, f1x: -112, f1y: 74, f2x: -98, f2y: 88, arc: 18, jaw: 1, free: 1 }),
  at(2, { ...LANDED, hy: -76, hx: -30, turn: 0.4, head: 0.1, h1x: 92, h2x: 108, f1x: -84, f1y: 58, f2x: -66, f2y: 70, jaw: 1, free: 1 }), at(2.12, { ...LANDED, hy: -42, hx: -20, turn: 0.2, head: 0.5, h1x: 92, h2x: 108, f1x: -44, f2x: -18, free: 1 }),
  at(2.26, { ...LANDED, hy: -55, hx: -32, h1x: 92, h2x: 108, f1x: -44, f2x: -18, free: 1 }), at(2.42, { ...LANDED, hy: -49, hx: -30, turn: 0.21, head: 0.56, h1x: 92, h2x: 108, f1x: -44, f2x: -18, free: 1 }), at(2.58, { ...LANDED, hy: -54, hx: -32, h1x: 92, h2x: 108, f1x: -44, f2x: -18, free: 1 }), at(2.72, { ...LANDED, hy: -50, hx: -32, turn: 0.2, h1x: 92, h2x: 108, f1x: -44, f2x: -18, free: 1 }),
  at(2.86, { ...REST, hy: -66, hx: -42, turn: -0.08, h1x: 68, h1y: 14, h2x: 88, h2y: 4, free: 1 }), at(3, { free: 1 }),
];
/** El zarpazo: la garra sube por detrás de la cabeza y baja barriendo. */
const RAKE = [
  at(0.45, { ...CLAWUP, hx: -50, h1x: 30, h1y: 110, h2x: 66, h2y: 6, turn: -0.5, h1: 1 }), at(0.9, { ...CLAWUP, hx: -56, h1x: 34, h1y: 158, h2y: 24, turn: -0.68, jaw: 1, h1: 1 }), at(1, { ...CLAWED, h1x: 122, h1y: 66, turn: -0.08, jaw: 1, h1: 1 }),
  at(1.6, { ...CLAWED, h1x: 118, h1y: 12, turn: 0.1, hy: -56, jaw: 1, h1: 1 }), at(2, { ...CLAWED, h1x: 92, h1y: 1, turn: 0.13, hy: -56, jaw: 1, h1: 1 }), at(2.5, { hy: -64, hx: -40, turn: -0.06, h1x: 62, h1y: 9, h1: 1 }), at(3, {}),
];
const JOLTED = [at(0.9, { ...HURT, jaw: 1, free: 1 }), at(1.6, { ...HURT, hy: -60, turn: -0.3, head: 0.1, h1x: 40, h1y: 8, h2x: 62, h2y: 10, jaw: 1, free: 1 }), at(3, { free: 1 })];
/** Se encabrita, le fallan los brazos y se queda en el suelo que se lo traga. */
const FALLS = [at(0.25, { ...HURT, hy: -76, turn: -0.7, h1y: 70, h2y: 84, jaw: 1, free: 1 }), at(0.6, { ...FELLED, hy: -46, turn: 0.1, head: 0.2, f1x: -70, f2x: -54, h1x: 70, h2x: 88, jaw: 1, free: 1 }), at(0.8, { ...FELLED, head: 0.5, jaw: 1, free: 1 }), at(0.88, { ...FELLED, hy: -30, head: 0.62, free: 1 }), at(1, { ...FELLED, free: 1 }), at(3, { ...FELLED, free: 1 })];

const SPOTS = [['h1x', 'h1y'], ['h2x', 'h2y'], ['f1x', 'f1y'], ['f2x', 'f2y']] as const;
export const FIEND: Breed<Wild> = {
  rest: WILD, paws: SPOTS.map(([x]) => ({ x: REST[x], z: 0 })), slack: 34, quick: 6,
  held: (i, q) => ({ k: Math.max(0, Math.min(1, i === 0 ? Math.max(q.free, q.h1) : q.free)), x: q[SPOTS[i]![0]], h: q[SPOTS[i]![1]] }),
  doing(f, c) {
    const { life } = c;
    if (f.hidden) return { to: like({ ...COILED, deep: 150 * life.sunk ** 1.4, h1x: 40, h2x: 58, h1y: 120 * life.sunk, h2y: 110 * life.sunk, free: 1 }), rate: 0.45 };
    switch (f.state) {
      case 'attack':
        if (f.attack === 'rake') return { keys: RAKE, phase: blow(f, c) };
        // El segundo salto seguido lo da ya fuera.
        if (f.t < 2 && life.sunk > 0.8) life.from = like(UNDER);
        return { keys: life.from.deep! > 60 ? LEAP : LEAP.slice(3), phase: blow(f, c) };
      case 'stagger': return { keys: JOLTED, phase: recoil(f) };
      case 'dead': case 'down': case 'finished': case 'out': return { keys: FALLS, phase: Math.min(1, (f.t + 3) / 24) };
      default: return { to: like({ hy: REST.hy + Math.sin(c.time * 4) * 1.4, head: 0.1 + Math.sin(c.time * 4 + 1) * 0.03, free: 1 }), rate: 0.25 };
    }
  },
};

function paint(ctx: Ctx, f: Fighter, s: Look, life: Life): void {
  const q = life.q as Wild;
  const dead = f.state === 'dead';
  if (f.hidden) {
    drawLurk(ctx, f, s.time, 0.35 + life.sunk * 0.65);
    if (life.sunk >= 1) return;
  } else if (q.deep > 2) drawLurk(ctx, f, s.time, 0.4 + 0.6 * Math.min(1, q.deep / 90), q.deep > 80);
  const fade = dead ? 1 - soft((f.t - 44) / 70) : 1;
  if (dead) drawLurk(ctx, f, s.time, Math.min(1, f.t / 40) * fade, false);
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha *= fade;
  // Se hunde donde estaba, aunque la mancha ya corra hacia otro lado.
  if (f.hidden) ctx.translate(((life.spot.x - f.x) * life.side) / scaleOf(f), (life.spot.z - f.z) / scaleOf(f));
  const sunk = q.deep + (dead ? (1 - fade) * 60 : 0);
  if (sunk > 0) { ctx.beginPath(); ctx.rect(-260, -360, 520, 366); ctx.clip(); }
  ctx.translate(0, sunk - q.arc);
  const { plate, limb } = kit(ctx, 'demonio', UNIT, s.flash);
  const hip = { x: q.hx - life.drag.x * 1.5, y: q.hy + life.dip.x };
  const shoulder = carried(SHOULDER, HIP, hip, q.turn, UNIT);
  const neck = carried(NECK, HIP, hip, q.turn, UNIT);
  const paw = (i: number): { x: number; up: number } => ({ x: life.paws[i]!.x, up: life.paws[i]!.h - life.paws[i]!.z });
  const leg = (i: number, shade: 'plain' | 'far'): void => {
    const { x, up } = paw(i);
    const { end } = limb(THIGH, SHIN, { x: hip.x + (shade === 'far' ? 7 : 0), y: hip.y }, { x, y: -10 - up }, -1, shade);
    plate(FOOT, end, Math.max(0, Math.min(1, up / 40)) * 0.9, shade);
  };
  const arm = (i: number, shade: 'plain' | 'far'): void => {
    const { x, up } = paw(i);
    limb(ARM, HAND, { x: shoulder.x + (shade === 'far' ? 8 : 0), y: shoulder.y }, { x, y: -PALM - up }, 1, shade);
  };
  arm(1, 'far');
  leg(3, 'far');
  plate(BODY, hip, q.turn);
  leg(2, 'plain');
  const turn = q.head + q.turn * 0.35 - life.drag.x * 0.08;
  plate(q.jaw > 0.5 ? OPEN : SHUT, neck, turn);
  arm(0, 'plain');
  if (!isFlat(f.state)) {
    const eye = carried(EYE, SHUT.at, neck, turn, UNIT);
    const alpha = ctx.globalAlpha;
    glow(ctx, eye.x, eye.y, 24, 17, 0.8 * fade, 'ruby');
    ctx.globalAlpha = alpha;
    if (s.tell > 0) { ctx.save(); ctx.translate(eye.x, eye.y); drawTell(ctx, 0, s.tell, tellColor(s.danger), s.time); ctx.restore(); }
  }
  ctx.restore();
}
