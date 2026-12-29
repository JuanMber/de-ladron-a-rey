import { ROOF } from '../sim/beasts';
import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { art } from './art';
import { glow } from './blaze';
import { drawTell, type Pt } from './figure';
import { between, carried, ease, isFlat, kit, tellColor, type Look } from './limbs';
import type { Bone, Box, Dot, Plate } from './rigs';

type Ctx = CanvasRenderingContext2D;

/** Lámina `arana`. Mira a la derecha. */
const UNIT = 0.19;
/** El talle, entre el vientre y la cabeza. */
const MID: Dot = [508, 318];
const BODY: Plate = { box: [50, 55, 713, 404], at: MID };
const SPINNER: Dot = [66, 290];
const EYES: Dot = [722, 284];
const FANGS: readonly [Plate, Plate] = [{ box: [819, 139, 84, 198], at: [857, 160] }, { box: [915, 154, 75, 174], at: [951, 174] }];
const JAWS: readonly [Dot, Dot] = [[722, 350], [750, 336]];
const UPPER: Bone = { box: [79, 549, 99, 369], a: [135, 580], b: [133, 898] };
const LOWER: Bone = { box: [267, 547, 83, 444], a: [315, 574], b: [304, 982] };
const COCOON: Box = [600, 463, 208, 504];
/** De dónde salen las patas y dónde pisan, de atrás adelante. */
const ROOTS: readonly Dot[] = [[556, 368], [592, 382], [644, 382], [690, 366]];
const TREADS = [-104, -50, 62, 118] as const;

const REST = { y: -62, turn: 0, fang: 0.12, wide: 1, raise: 0, curl: 0 };
type Shape = typeof REST;
const as = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
/** Colgada del hilo, cabeza abajo y con las patas recogidas. */
const HANGING = as({ y: -40, turn: 1.15, curl: 1 });
const FALLING = as({ y: -50, turn: 0.5, fang: 0.5, wide: 1.15, raise: 60 });
const SPLAYED = as({ y: -34, turn: 0.04, fang: 0.35, wide: 1.32 });
const REARED = as({ y: -72, turn: -0.42, fang: -0.4, raise: 70 });
const STUNG = as({ y: -46, turn: 0.26, fang: 0.5, wide: 1.1 });
const SPITTING = as({ y: -66, turn: -0.26, fang: -0.35 });
const HURT = as({ y: -52, turn: -0.16, fang: -0.2, wide: 0.86 });

function shapeOf(f: Fighter, time: number, armed?: number): Shape {
  const alive = as({ y: REST.y + Math.sin(time * 3) * 1.6, fang: 0.12 + Math.sin(time * 5) * 0.06 });
  if (f.state === 'stagger') return HURT;
  if (f.state === 'attack' && f.attack) {
    const { active, recovery } = ATTACKS[f.attack];
    const windup = armed || ATTACKS[f.attack].windup;
    const past = f.t - windup;
    if (f.attack === 'drop') {
      if (past < 0) return between(HANGING, FALLING, ease((past + 13) / 10));
      const k = past / (active + recovery);
      return k < 0.7 ? between(FALLING, SPLAYED, ease(past / 4)) : between(SPLAYED, alive, ease((k - 0.7) / 0.3));
    }
    const [back, hit] = f.attack === 'silk' ? [SPITTING, STUNG] : [REARED, STUNG];
    if (past < 0) return between(alive, back, ease((f.t / windup) * 1.6));
    return past < active + 3 ? between(back, hit, ease((past + 1) / 4)) : between(hit, alive, ease((past - active) / recovery));
  }
  return f.lift > 0 ? between(alive, HANGING, ease(f.lift / 110)) : alive;
}

export function drawSpider(ctx: Ctx, f: Fighter, lift: number, s: Look): void {
  const q = shapeOf(f, s.time, s.windup);
  // Muerta queda panza arriba, con las patas encogidas.
  const dead = isFlat(f.state);
  const over = dead ? ease(f.t / 16) : 0;
  ctx.save();
  ctx.translate(0, -lift);
  const { plate, bone } = kit(ctx, 'arana', UNIT, s.flash);
  if (dead) { ctx.translate(0, -44 * over); ctx.scale(1, 1 - 2 * over || 0.01); ctx.translate(0, 62 * over); }
  const mid = { x: -12, y: q.y };
  const at = (dot: Dot): Pt => carried(dot, MID, mid, q.turn, UNIT);
  const end = at(SPINNER);
  if (lift > 2 && !dead) {
    ctx.strokeStyle = 'rgba(226,218,200,.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(end.x, end.y); ctx.lineTo(end.x + Math.sin(s.time * 2) * 3, -ROOF * 1.6); ctx.stroke();
  }
  const a = f.walked * 0.07;
  const moving = f.state === 'walk' && lift < 20;
  const leg = (i: number, shade: 'plain' | 'far'): void => {
    const far = shade === 'far';
    const root = at(ROOTS[i]!);
    // Pisan de cuatro en cuatro, alternas.
    const phase = a + (i + (far ? 1 : 0)) * Math.PI;
    const stride = moving ? Math.sin(phase) * 15 : 0;
    const hop = moving ? Math.max(0, Math.cos(phase)) * 13 : 0;
    const front = i === 3 ? 1 : i === 2 ? 0.45 : i === 0 && q.raise > 65 ? 0 : 0.2;
    const tread = { x: TREADS[i]! * q.wide + stride + (far ? 13 : 0), y: (far ? -9 : -2) - hop - q.raise * front };
    const twitch = Math.sin(s.time * 6 + i * 1.7) * 4;
    const tucked = { x: root.x + (i - 1.5) * 24 + 26, y: root.y + 34 + (i % 2) * 14 + twitch };
    const k = dead ? over : q.curl;
    const foot = { x: tread.x + (tucked.x - tread.x) * k, y: tread.y + (tucked.y - tread.y) * k };
    // La rodilla, siempre por encima del cuerpo.
    const [u, v] = [61, 77];
    const [dx, dy] = [foot.x - root.x, foot.y - root.y];
    const d = Math.max(v - u + 2, Math.min(u + v - 0.5, Math.hypot(dx, dy)));
    const toward = Math.atan2(dy, dx);
    const open = Math.acos((u * u + d * d - v * v) / (2 * u * d));
    const side = Math.sin(toward - open) < Math.sin(toward + open) ? -1 : 1;
    const joint = { x: root.x + Math.cos(toward + side * open) * u, y: root.y + Math.sin(toward + side * open) * u };
    bone(LOWER, joint, { x: root.x + Math.cos(toward) * d, y: root.y + Math.sin(toward) * d }, shade);
    bone(UPPER, root, joint, shade);
  };
  for (const i of [0, 1, 2, 3]) leg(i, 'far');
  plate(FANGS[1], at(JAWS[1]), q.turn - q.fang, 'far');
  plate(BODY, mid, q.turn);
  plate(FANGS[0], at(JAWS[0]), q.turn - q.fang);
  for (const i of [0, 3, 1, 2]) leg(i, 'plain');
  if (!dead) {
    const eye = at(EYES);
    const base = ctx.globalAlpha;
    glow(ctx, eye.x, eye.y, 24, 20, 0.4 + s.tell * 0.4, 'ruby');
    ctx.globalAlpha = base;
    if (s.tell > 0) { ctx.save(); ctx.translate(eye.x, eye.y); drawTell(ctx, 0, s.tell, tellColor(s.danger), s.time); ctx.restore(); }
  }
  ctx.restore();
}

/** Lo que dejó de otros que subieron antes. `y`: dónde acaba la cuerda. */
export function drawCocoon(ctx: Ctx, x: number, y: number, size: number, time: number): void {
  const img = art('arana');
  const k = img.width / 1024;
  const [sx, sy, w, h] = COCOON;
  ctx.save();
  ctx.translate(x, -10);
  ctx.rotate(Math.sin(time * 0.7 + x) * 0.025);
  ctx.strokeStyle = '#6d5a44';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, y + 12); ctx.stroke();
  ctx.drawImage(img, sx * k, sy * k, w * k, h * k, -w * size * 0.49, y, w * size, h * size);
  ctx.restore();
}

/** Hebras alrededor de las piernas del héroe. `left`: de 1 a 0, lo que queda de enredo. */
export function drawWeb(ctx: Ctx, left: number, time: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  const n = Math.ceil(9 * Math.min(1, left * 1.4));
  for (let i = 0; i < n; i++) {
    const y = -8 - i * 9.5;
    const sag = Math.sin(time * 5 + i) * 2;
    ctx.strokeStyle = i % 2 ? 'rgba(232,226,210,.85)' : 'rgba(196,188,172,.75)';
    ctx.lineWidth = 1.4 + (i % 3) * 0.9;
    ctx.beginPath(); ctx.moveTo(-26 + (i % 3) * 3, y + 6); ctx.quadraticCurveTo(sag, y + 12 - (i % 2) * 18, 27 - (i % 2) * 5, y - 3); ctx.stroke();
  }
  for (const [x, to] of [[-20, -46], [22, 52], [6, 30]] as const) {
    ctx.strokeStyle = 'rgba(224,216,198,.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, -34); ctx.quadraticCurveTo((x + to) / 2, -8, to, 2); ctx.stroke();
  }
  ctx.restore();
}
