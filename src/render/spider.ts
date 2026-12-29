import { ROOF } from '../sim/beasts';
import { ATTACKS } from '../sim/tuning';
import type { Fighter } from '../sim/types';
import { art } from './art';
import { glow } from './blaze';
import { drawTell, type Pt } from './figure';
import { between, carried, ease, isFlat, kit, tellColor, type Look } from './limbs';
import type { Bone, Box, Dot, Plate } from './rigs';
import { blow, recoil, soft, type Beat, type Breed, type Life } from './wild';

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

const STILL = { y: -62, turn: 0, fang: 0.12, wide: 1, raise: 0, curl: 0 };
type Old = typeof STILL;
const as = (o: Partial<Old>): Old => ({ ...STILL, ...o });
/** Colgada del hilo, cabeza abajo y con las patas recogidas. */
const HANGING = as({ y: -40, turn: 1.15, curl: 1 });
const FALLING = as({ y: -50, turn: 0.5, fang: 0.5, wide: 1.15, raise: 60 });
const SPLAYED = as({ y: -34, turn: 0.04, fang: 0.35, wide: 1.32 });
const REARED = as({ y: -72, turn: -0.42, fang: -0.4, raise: 70 });
const STUNG = as({ y: -46, turn: 0.26, fang: 0.5, wide: 1.1 });
const SPITTING = as({ y: -66, turn: -0.26, fang: -0.35 });
const HURT = as({ y: -52, turn: -0.16, fang: -0.2, wide: 0.86 });

function shapeOf(f: Fighter, time: number, armed?: number): Old {
  const alive = as({ y: STILL.y + Math.sin(time * 3) * 1.6, fang: 0.12 + Math.sin(time * 5) * 0.06 });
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
  if (s.life) { paint(ctx, f, lift, s, s.life); return; }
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

/**
 * `loft`: las ocho patas en el aire; `curl`: recogidas contra el cuerpo; `ra` y `rb`: lo que levanta el par de delante
 * y el siguiente, y `rx`, lo que lo adelanta.
 */
const REST = { x: 0, y: -62, turn: 0, fang: 0.12, wide: 1, curl: 0, loft: 0, ra: 0, rb: 0, rx: 0 };
type Shape = typeof REST;
const to = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
const at = (when: number, o: Partial<Shape>): Beat<Shape> => ({ at: when, pose: to(o) });
const HUNG: Partial<Shape> = { y: -40, turn: 1.15, curl: 1 };
/** Tira del hilo, se suelta, abre las patas en el aire y cede entera al caer. */
const DROP = [
  at(0.35, { ...HUNG, y: -50, turn: 1.25, fang: -0.2 }), at(0.78, { ...HUNG, y: -46, turn: 1.1, fang: -0.4 }),
  at(0.92, { y: -60, turn: 0.42, fang: -0.4, curl: 0.2, loft: 66, wide: 1.2 }), at(1, { y: -58, turn: 0.12, fang: 0.2, loft: 14, wide: 1.3 }),
  at(1.75, { y: -26, turn: 0.02, fang: 0.6, wide: 1.42 }), at(2.02, { y: -24, turn: 0.05, fang: 0.4, wide: 1.42 }), at(2.14, { y: -34, turn: 0, fang: 0.25, wide: 1.38 }), at(2.3, { y: -30, turn: 0.04, wide: 1.34 }), at(2.72, { y: -44, turn: 0.02, wide: 1.2 }), at(3, {}),
];
/** Se yergue con las patas de delante en alto, y clava. */
const STING = [
  at(0.4, { x: -9, y: -65, turn: -0.24, fang: -0.15, ra: 48, rx: -4 }), at(0.82, { x: -17, y: -73, turn: -0.46, fang: -0.5, ra: 98, rb: 34, rx: -12 }), at(0.93, { x: -20, y: -74, turn: -0.5, fang: -0.55, ra: 104, rb: 38, rx: -14 }),
  at(1, { x: 13, y: -53, turn: 0.14, fang: 0.3, ra: 18, rb: 2, rx: 30 }), at(1.4, { x: 21, y: -45, turn: 0.3, fang: 0.62, rx: 34, wide: 1.06 }), at(2, { x: 21, y: -44, turn: 0.28, fang: 0.5, wide: 1.06 }), at(2.4, { x: 10, y: -52, turn: 0.1, fang: 0.2 }), at(3, {}),
];
const SILK = [at(0.5, { x: -8, y: -68, turn: -0.26, fang: -0.4 }), at(0.93, { x: -16, y: -73, turn: -0.44, fang: -0.6, ra: 14 }), at(1, { x: 9, y: -56, turn: 0.1, fang: 0.6 }), at(2, { x: 12, y: -51, turn: 0.18, fang: 0.5 }), at(2.4, { x: 4, y: -58, turn: 0.02, fang: 0 }), at(3, {})];
const REELS = [at(0.7, { x: -13, y: -50, turn: -0.24, fang: -0.5, ra: 30 }), at(1, { x: -14, y: -42, turn: -0.16, fang: -0.4 }), at(1.8, { x: -6, y: -50, turn: 0.06, fang: 0.4 }), at(3, {})];

const LEG = [61, 77] as const;
const PAWS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: TREADS[i % 4]! + (i > 3 ? 13 : 0), z: i > 3 ? -7 : 0 }));

export const SPIDER: Breed<Shape> = {
  rest: REST, paws: PAWS, slack: 46, quick: 7, weight: 0.12,
  home: (i, q) => TREADS[i % 4]! * q.wide + (i > 3 ? 13 : 0),
  held(i, q) {
    const j = i % 4;
    const x = TREADS[j]! * q.wide + (i > 3 ? 13 : 0);
    if (q.curl > 0.02 || q.loft > 1) {
      const root = carried(ROOTS[j]!, MID, { x: q.x - 12, y: q.y }, q.turn, UNIT);
      const k = Math.max(0, Math.min(1, q.curl));
      const tucked = { x: root.x + (j - 1.5) * 24 + 26, h: -(root.y + 34 + (j % 2) * 14) };
      return { k: Math.min(1, Math.max(q.curl * 3, q.loft / 14)), x: x + (tucked.x - x) * k, h: Math.max(0, q.loft + (tucked.h - q.loft) * k) };
    }
    const up = j === 3 ? q.ra : j === 2 ? q.rb : 0;
    return { k: Math.min(1, up / 14), x: x + (j === 3 ? q.rx + up * 0.12 : 0), h: up * (i > 3 ? 0.86 : 1) };
  },
  // Una ola que recorre las patas: nunca hay más de la mitad en el aire.
  gait: () => ({ long: 76, duty: 0.6, falls: PAWS.map((_, i) => ((i % 4) * 0.5 + (i > 3 ? 0.5 : 0) + (i % 4) * 0.07) % 1), high: 15 }),
  doing(f, c) {
    const lift = f.lift;
    switch (f.state) {
      case 'attack': return { keys: f.attack === 'drop' ? DROP : f.attack === 'silk' ? SILK : STING, phase: blow(f, c) };
      case 'stagger': return { keys: REELS, phase: recoil(f) };
      case 'dead': case 'down': case 'finished': case 'out': return { to: to({ y: -62, turn: 0.04, fang: 0.4, curl: soft((f.t - 6) / 46) }), rate: 0.4 };
    }
    // En el hilo, recogida; subiendo, a tirones.
    if (lift > 2) { const k = Math.min(1, lift / 80); const haul = Math.sin(lift * 0.09) * (lift < 340 ? 5 : 1.5); return { to: to({ y: -62 + 22 * k + haul, turn: 1.15 * k + haul * 0.012, curl: k, loft: 20 * (1 - k) }), rate: 0.3 }; }
    if (f.state === 'walk') return { to: to({ y: -58 + Math.sin(c.cycle * Math.PI * 4) * 1.6, turn: 0.03 + Math.sin(c.cycle * Math.PI * 4 + 1) * 0.022, x: Math.sin(c.cycle * Math.PI * 4 + 2) * 1.5, fang: 0.12 + Math.sin(c.time * 7) * 0.08 }), rate: 0.4 };
    return { to: to({ y: -62 + Math.sin(c.time * 3) * 1.6, turn: Math.sin(c.time * 1.4) * 0.015, fang: 0.12 + Math.sin(c.time * 5) * 0.08 }), rate: 0.2 };
  },
};

function paint(ctx: Ctx, f: Fighter, lift: number, s: Look, life: Life): void {
  const q = life.q as Shape;
  const dead = isFlat(f.state);
  // Rueda sobre sí misma, cae de espaldas y se le van encogiendo las patas.
  const over = dead ? soft(f.t / 18) : 0;
  ctx.save();
  // Del hilo se mece: tarda en parar cuando deja de moverse.
  if (lift > 2 && !dead) { ctx.translate(0, -lift - ROOF); ctx.rotate(life.drag.x * 0.05 * Math.min(1, lift / 200)); ctx.translate(0, ROOF); } else ctx.translate(0, -lift);
  const { plate, bone } = kit(ctx, 'arana', UNIT, s.flash);
  if (dead) { const bounce = f.t > 18 ? Math.abs(Math.sin((f.t - 18) * 0.42)) * 7 * Math.exp(-(f.t - 18) * 0.16) : 0; ctx.translate(0, -44 * over - Math.sin(Math.PI * over) * 26 - bounce); ctx.scale(1, 1 - 2 * over || 0.01); ctx.translate(0, 62 * over); }
  const mid = { x: -12 + q.x - life.drag.x * 1.6, y: q.y + life.dip.x };
  const at = (dot: Dot): Pt => carried(dot, MID, mid, q.turn, UNIT);
  const end = at(SPINNER);
  if (lift > 2 && !dead) {
    ctx.strokeStyle = 'rgba(226,218,200,.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(end.x, end.y); ctx.lineTo(end.x, -ROOF * 1.6); ctx.stroke();
  }
  const shiver = dead ? 9 * Math.exp(-f.t * 0.035) : 0;
  const leg = (i: number, shade: 'plain' | 'far'): void => {
    const p = life.paws[i]!;
    const root = at(ROOTS[i % 4]!);
    // Colgada tantea el aire; muerta, le quedan unos espasmos.
    const jerk = Math.sin(s.time * (dead ? 21 : 6) + i * 1.7) * (dead ? shiver : 4 * Math.max(0, Math.min(1, q.curl)));
    const foot = { x: p.x + jerk * 0.5, y: -2 + p.z - p.h + jerk };
    const [u, v] = LEG;
    const [dx, dy] = [foot.x - root.x, foot.y - root.y];
    const d = Math.max(v - u + 2, Math.min(u + v - 0.5, Math.hypot(dx, dy)));
    const toward = Math.atan2(dy, dx);
    const open = Math.acos((u * u + d * d - v * v) / (2 * u * d));
    // La rodilla, siempre por encima del cuerpo.
    const side = Math.sin(toward - open) < Math.sin(toward + open) ? -1 : 1;
    const joint = { x: root.x + Math.cos(toward + side * open) * u, y: root.y + Math.sin(toward + side * open) * u };
    bone(LOWER, joint, { x: root.x + Math.cos(toward) * d, y: root.y + Math.sin(toward) * d }, shade);
    bone(UPPER, root, joint, shade);
  };
  for (const i of [4, 5, 6, 7]) leg(i, 'far');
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
