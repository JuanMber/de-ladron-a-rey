import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { glow } from './blaze';
import { puff, stampAt } from './brush';
import { drawTell } from './figure';
import { between, carried, ease, isFlat, kit, tellColor, type Look } from './limbs';
import type { Bone, Dot, Plate } from './rigs';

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
