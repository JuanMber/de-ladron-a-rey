import { ATTACKS } from '../sim/tuning';
import { holdOf } from '../sim/patterns';
import type { Fighter } from '../sim/types';
import { drawTell, type Pt } from './figure';
import { between, carried, ease, isFlat, kit, tellColor, type Look } from './limbs';
import { shaded } from './puppet';
import type { Bone, Box, Dot, Plate } from './rigs';

type Ctx = CanvasRenderingContext2D;

/** Lámina `serpiente`: hombre hasta la cintura. Mira a la derecha. */
const UNIT = 0.2;
const WAIST: Dot = [832, 408];
const TORSO: Plate = { box: [701, 58, 252, 372], at: WAIST };
const NECK: Dot = [838, 104];
const SHOULDERS: readonly [Dot, Dot] = [[748, 176], [930, 168]];
const SHUT: Plate = { box: [48, 48, 292, 276], at: [160, 292] };
const OPEN: Plate = { box: [378, 42, 302, 284], at: [490, 292] };
const EYE: Dot = [238, 128];
const UPPER: Bone = { box: [90, 439, 108, 224], a: [146, 494], b: [144, 640] };
const CLAW: Bone = { box: [299, 440, 124, 307], a: [347, 462], b: [344, 606] };
const FIST: Bone = { box: [535, 439, 96, 252], a: [575, 462], b: [574, 606] };
/** De la cintura a la punta, de izquierda a derecha. */
const TAIL: Box = [52, 744, 935, 193];
const SLICES = 46;

/** `waist`: altura de la cintura. `coil`: hacia dónde queda la cola, de detrás (1) a delante (-1). */
const REST = { waist: 74, hx: 0, lean: -0.04, head: 0.02, s1: 0.3, e1: 1.2, s2: 0.7, e2: 1.6, coil: 1, spread: 0 };
type Shape = typeof REST;
const as = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
const REARED = as({ waist: 104, hx: -26, lean: -0.36, head: 0.34, s1: -0.7, e1: 0.5, s2: -0.3, e2: 1 });
const BITTEN = as({ waist: 58, hx: 62, lean: 1.2, head: -0.72, s1: -0.5, e1: -0.2, s2: 0.3, e2: 0.5 });
/** Con la cabeza en el suelo, hasta que la levanta. */
const SPENT = as({ waist: 40, hx: 54, lean: 1.5, head: -0.95, s1: 0.4, e1: 0.9, s2: 0.6, e2: 1.1 });
const WOUND = as({ waist: 80, hx: 8, lean: 0.24, head: -0.16, s1: 0.8, e1: 1.9, s2: 1, e2: 2 });
const REELING = as({ waist: 70, hx: -14, lean: -0.44, head: -0.2, s1: -0.6, e1: 0.1, s2: 1, e2: 1.8 });
const BOWED = as({ waist: 44, hx: 10, lean: 0.74, head: 0.2, s1: 0.5, e1: 0.2, s2: 0.6, e2: 0.4 });
const FALLEN = as({ waist: 22, hx: 10, lean: 1.52, head: -1.1, s1: 1.3, e1: 1.5, s2: 1.5, e2: 1.7 });

function shapeOf(f: Fighter, time: number, armed?: number): { shape: Shape; bite: boolean } {
  const sway = Math.sin(time * 2.1);
  const alive = as({ waist: 74 + sway * 2.4, hx: Math.sin(time * 1.3) * 5, lean: REST.lean + Math.sin(time * 1.3 + 0.8) * 0.05, head: Math.sin(time * 1.3 + 2) * 0.05 });
  if (isFlat(f.state)) return { shape: between(BOWED, FALLEN, ease(f.t / 18)), bite: f.state === 'down' };
  if (f.state === 'kneel' || f.state === 'held') return { shape: between(REELING, BOWED, ease(f.t / 24)), bite: false };
  // Al quitarse la máscara, se estira desde el suelo.
  if (f.state === 'stagger') return f.duration > 90 ? { shape: between(BOWED, REARED, ease((f.t - 14) / 40)), bite: f.t > 38 } : { shape: REELING, bite: true };
  if (f.state !== 'attack' || !f.attack) return { shape: f.state === 'walk' ? { ...alive, lean: 0.1 + sway * 0.05 } : alive, bite: false };
  const { active, recovery } = ATTACKS[f.attack];
  const windup = armed || ATTACKS[f.attack].windup + holdOf(f);
  const past = f.t - windup;
  if (f.attack === 'fang') {
    if (past < 0) return { shape: between(alive, REARED, ease((f.t / windup) * 1.6)), bite: f.t > windup * 0.45 };
    if (past < active) return { shape: between(REARED, BITTEN, ease((past + 1) / 4)), bite: true };
    const k = (past - active) / recovery;
    return { shape: k < 0.2 ? between(BITTEN, SPENT, ease(k / 0.2)) : between(SPENT, alive, ease((k - 0.76) / 0.24)), bite: k < 0.1 };
  }
  if (past < 0) return { shape: { ...between(alive, WOUND, ease(f.t / 14)), spread: ease(f.t / windup) * -0.35 }, bite: false };
  const k = Math.min(1, past / (active + 6));
  return { shape: { ...between(WOUND, alive, ease((past - active) / recovery)), spread: k < 1 ? k : 0 }, bite: k < 1 };
}

/** Por dónde va la cola: sigue la espalda desde la cintura, baja al suelo y corre hasta la punta. */
function trail(q: Shape, f: Fighter, time: number): Pt[] {
  const { waist, hx } = q;
  const flat = isFlat(f.state);
  const pace = f.state === 'walk' ? time * 7 : time * 1.8;
  // En el barrido da la vuelta entera, vista casi de canto.
  const turn = Math.PI * (1 + 2 * q.spread);
  const [cx, cy] = [-Math.cos(turn), Math.sin(turn)];
  const [dx, dy] = [-Math.sin(q.lean), Math.cos(q.lean)];
  const drop = Math.max(0, waist - 24);
  // Cuanto más erguida, más se le comba la curva; tumbada, nada.
  const sag = cx * dy * Math.min(1, drop / 45);
  const out: Pt[] = [
    { x: hx - dx * 5, y: -waist - dy * 5 },
    { x: hx + dx * 13, y: -waist + dy * 13 },
    { x: hx + dx * 27 + 15 * sag, y: -19 - drop * 0.46 },
    { x: hx + dx * 39 + 11 * sag, y: -19 - drop * 0.12 },
  ];
  const from = hx + dx * 46 - 6 * sag;
  for (let i = 1; i <= 5; i++) {
    const wave = Math.sin(pace - i * 1.25) * (flat ? 0 : 4 + i) * (1 - Math.abs(cy));
    // La punta apenas se levanta.
    out.push({ x: from - i * 32 * cx, y: -17 + i * 2.2 + cy * 26 * (i / 5) + wave });
  }
  return out;
}

/** Curva suave por todos los puntos. */
function along(pts: readonly Pt[], k: number): Pt {
  const n = pts.length - 1;
  const i = Math.min(n - 1, Math.floor(k * n));
  const t = k * n - i;
  const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(n, i + 2)]!];
  const mix = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  return { x: mix(p0.x, p1.x, p2.x, p3.x), y: mix(p0.y, p1.y, p2.y, p3.y) };
}

/** La pieza de la cola, cortada en rodajas y doblada. La panza queda siempre hacia fuera. */
function drawTail(ctx: Ctx, pts: readonly Pt[], flash: number): void {
  const [x, y, w, h] = TAIL;
  const base = ctx.globalAlpha;
  const img = shaded('serpiente');
  const k = img.width / 1024;
  // Rodajas del mismo largo, midiendo la curva.
  const fine = Array.from({ length: 161 }, (_, i) => along(pts, Math.min(0.9999, i / 160)));
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1]! + Math.hypot(fine[i]!.x - fine[i - 1]!.x, fine[i]!.y - fine[i - 1]!.y));
  const spots: Pt[] = [];
  for (let i = 0, j = 0; i <= SLICES; i++) {
    const want = (run.at(-1)! * i) / SLICES;
    while (j < fine.length - 2 && run[j + 1]! < want) j++;
    const t = (want - run[j]!) / Math.max(0.001, run[j + 1]! - run[j]!);
    spots.push({ x: fine[j]!.x + (fine[j + 1]!.x - fine[j]!.x) * t, y: fine[j]!.y + (fine[j + 1]!.y - fine[j]!.y) * t });
  }
  const angle = (i: number): number => Math.atan2(spots[i + 1]!.y - spots[i]!.y, spots[i + 1]!.x - spots[i]!.x);
  for (let i = SLICES - 1; i >= 0; i--) {
    const [p, a] = [spots[i]!, angle(i)];
    const long = Math.hypot(spots[i + 1]!.x - p.x, spots[i + 1]!.y - p.y);
    const next = angle(Math.min(SLICES - 1, i + 1));
    const bend = Math.abs(Math.atan2(Math.sin(next - a), Math.cos(next - a)));
    // En las curvas, más solape: por fuera se abriría.
    const extra = 1.4 + bend * h * UNIT * 0.5;
    // Arranca del ancho de la cintura.
    const wide = UNIT * (0.8 + 0.2 * Math.min(1, i / 9));
    const sw = w / SLICES;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(a);
    ctx.scale(1, -wide);
    const cut = [(x + sw * i) * k, y * k, Math.min(sw * (1 + extra / long), x + w - (x + sw * i)) * k, h * k, 0, -h / 2, long + extra, h] as const;
    ctx.drawImage(img, ...cut);
    if (flash > 0) { ctx.globalAlpha = base * flash * 0.55; ctx.drawImage(shaded('serpiente', 'flash'), ...cut); ctx.globalAlpha = base; }
    ctx.restore();
  }
}

const hang = (o: Pt, a: number, len: number): Pt => ({ x: o.x + Math.sin(a) * len, y: o.y + Math.cos(a) * len });

export function drawNaga(ctx: Ctx, f: Fighter, s: Look): void {
  const { shape: q, bite } = shapeOf(f, s.time, s.windup);
  ctx.save();
  const { plate, bone } = kit(ctx, 'serpiente', UNIT, s.flash);
  const waist = { x: q.hx, y: -q.waist };
  const at = (dot: Dot): Pt => carried(dot, WAIST, waist, q.lean, UNIT);
  const arm = (i: 0 | 1, a: number, b: number): void => {
    const shade = i ? 'far' : 'plain';
    const from = at(SHOULDERS[i]);
    const elbow = hang(from, a, 30);
    bone(bite || !i ? CLAW : FIST, elbow, hang(elbow, b, 29), shade);
    bone(UPPER, from, elbow, shade);
  };
  const pts = trail(q, f, s.time);
  arm(1, q.s2, q.e2);
  drawTail(ctx, pts, s.flash);
  plate(TORSO, waist, q.lean);
  const neck = at(NECK);
  const nod = q.lean + q.head;
  plate(bite ? OPEN : SHUT, neck, nod);
  arm(0, q.s1, q.e1);
  if (s.tell > 0) {
    // Avisa por donde va a pegar: los ojos si muerde, la punta de la cola si barre.
    const o = f.attack === 'tail' ? pts.at(-1)! : carried(EYE, SHUT.at, neck, nod, UNIT);
    ctx.save(); ctx.translate(o.x, o.y); drawTell(ctx, 0, s.tell, tellColor(s.danger), s.time); ctx.restore();
  }
  ctx.restore();
}
