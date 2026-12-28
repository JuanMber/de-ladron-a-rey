import { makeCanvas, seeded } from './paint';
import type { Box } from './rigs';

/**
 * Los escudos gastados y rotos: el mismo escudo pintado, mordido, rajado o en trozos.
 * Todo va en fracciones de su recuadro, así que vale para cualquiera.
 */

type Pt = readonly [number, number];
type Ctx = CanvasRenderingContext2D;

/** Lo que asoma al romperse: el canto a la luz y el fondo de la raja. */
interface Core { raw: string; deep: string; wood: boolean }
const WOOD: Core = { raw: '#94683c', deep: '#1c0f0a', wood: true };
const METAL: Core = { raw: '#a88a54', deep: '#1a120c', wood: false };

/** Una raja: quebrada, con tramos desiguales, que avanza de `a` a `b`. */
function fault(a: Pt, b: Pt, steps: number, wild: number, seed: number): Pt[] {
  const rnd = seeded(seed);
  const out: Pt[] = [a];
  for (let i = 1; i < steps; i++) {
    const t = (i + (rnd() - 0.5) * 0.5) / steps;
    const off = (rnd() - 0.5) * 2 * wild;
    // De través a la dirección en que corre.
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dy);
    out.push([a[0] + dx * t - (dy / len) * off, a[1] + dy * t + (dx / len) * off]);
  }
  out.push(b);
  return out;
}

class Bench {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: Ctx;
  constructor(readonly w: number, readonly h: number) { [this.canvas, this.ctx] = makeCanvas(w, h); }
  path(pts: readonly Pt[], close = false): void {
    const { ctx } = this;
    ctx.beginPath();
    pts.forEach(([x, y], i) => { if (i) ctx.lineTo(x * this.w, y * this.h); else ctx.moveTo(x * this.w, y * this.h); });
    if (close) ctx.closePath();
  }
  /** Quita un trozo y deja el canto vivo alrededor del hueco. */
  bite(pts: readonly Pt[], core: Core): void {
    const { ctx } = this;
    this.path(pts, true);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineJoin = 'round';
    this.lip(core);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  /** El grosor que queda a la vista en un corte: sombra ancha, madera o metal vivo, y un filo de luz por abajo. */
  lip(core: Core): void {
    const { ctx } = this;
    ctx.lineJoin = 'miter';
    for (const [color, wide] of [['rgba(10,5,5,.35)', 26], ['rgba(10,5,5,.65)', 15], [core.raw, 6]] as const) { ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.stroke(); }
  }
  /** Una raja que no llega a abrirse: ancha donde empieza, un hilo donde acaba. */
  crack(pts: readonly Pt[], wide: number, core: Core): void {
    const { ctx } = this;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.lineCap = 'round';
    const n = pts.length - 1;
    for (const [color, k, dx, dy] of [[core.raw, 0.8, 3, 2], [core.deep, 1, 0, 0]] as const) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = color === core.raw ? 0.7 : 1;
      for (let i = 0; i < n; i++) {
        ctx.lineWidth = Math.max(1.5, wide * k * (1 - i / n));
        ctx.beginPath();
        ctx.moveTo(pts[i]![0] * this.w + dx, pts[i]![1] * this.h + dy);
        ctx.lineTo(pts[i + 1]![0] * this.w + dx, pts[i + 1]![1] * this.h + dy);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  /** Un tajo: hondo en el centro, con el labio de abajo a la luz. */
  gash(x: number, y: number, long: number, turn: number, core: Core): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.translate(x * this.w, y * this.h);
    ctx.rotate(turn);
    const l = long * this.w;
    for (const [color, fat, dy] of [[core.raw, 8, 3.5], [core.deep, 6, 0]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(-l / 2, dy); ctx.quadraticCurveTo(0, dy - fat, l / 2, dy); ctx.quadraticCurveTo(0, dy + fat, -l / 2, dy); ctx.fill();
    }
    ctx.restore();
  }
}

/** Lo que cae a un lado de la raja; `side` −1 es a la izquierda o arriba, según corra. */
function beside(line: readonly Pt[], side: 1 | -1, across = false): Pt[] {
  const far = side < 0 ? -0.2 : 1.2;
  const [a, b] = [line[0]!, line[line.length - 1]!];
  return across ? [...line, [b[0], far], [a[0], far]] : [...line, [far, b[1]], [far, a[1]]];
}

const DOWN = fault([0.4, -0.03], [0.58, 1.03], 11, 0.05, 7);
const OVER = fault([-0.05, 0.6], [1.05, 0.44], 9, 0.035, 19);

/** Un trozo del escudo, cortado por una o dos rajas, con el canto a la vista. */
function shard(img: CanvasImageSource, w: number, h: number, core: Core, cuts: readonly { line: readonly Pt[]; side: 1 | -1; across?: boolean }[]): Bench {
  const b = new Bench(w, h);
  b.ctx.save();
  for (const c of cuts) { b.path(beside(c.line, c.side, c.across), true); b.ctx.clip(); }
  b.ctx.drawImage(img, 0, 0);
  b.ctx.restore();
  b.ctx.globalCompositeOperation = 'source-atop';
  for (const { line } of cuts) { b.path(line); b.lip(core); }
  b.ctx.globalCompositeOperation = 'source-over';
  if (!core.wood) return b;
  // La madera no parte limpia: deja astillas a lo largo de la veta.
  const rnd = seeded(31 + cuts.length);
  const { data } = b.ctx.getImageData(0, 0, b.canvas.width, b.canvas.height);
  /** Si ahí queda escudo: fuera de él no hay de dónde salga una astilla. */
  const solid = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < b.canvas.width && y < b.canvas.height && data[(Math.floor(y) * b.canvas.width + Math.floor(x)) * 4 + 3]! > 200;
  for (const { line, side, across } of cuts) for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = [line[i]![0] * w, line[i]![1] * h];
    const long = (8 + rnd() * 16) * -side;
    if (!(across ? solid(x - 7, y + side * 9) && solid(x + 7, y + side * 9) : solid(x + side * 9, y - 9) && solid(x + side * 9, y + 9))) continue;
    b.ctx.fillStyle = i % 2 ? core.raw : '#6b4526';
    b.ctx.beginPath();
    if (across) { b.ctx.moveTo(x - 4, y); b.ctx.lineTo(x + (rnd() - 0.5) * 5, y + long); b.ctx.lineTo(x + 4, y); } else { b.ctx.moveTo(x, y - 9); b.ctx.lineTo(x + long * 0.55, y + 9 + rnd() * 9); b.ctx.lineTo(x, y + 5); }
    b.ctx.fill();
  }
  return b;
}

/** Los mordiscos del canto y los tajos que ya trae del primer desgaste. */
function hacked(b: Bench, core: Core): void {
  b.gash(0.3, 0.33, 0.46, 0.62, core);
  b.gash(0.7, 0.66, 0.4, -0.7, core);
  b.gash(0.34, 0.74, 0.3, 0.35, core);
  b.bite([[1.02, 0.2], [0.9, 0.235], [0.83, 0.262], [0.885, 0.285], [0.93, 0.33], [1.02, 0.335]], core);
  b.bite([[0.12, -0.02], [0.17, 0.06], [0.215, 0.115], [0.26, 0.07], [0.33, -0.02]], core);
}

export interface Ruin {
  /** Mellado: ha perdido parte de lo que aguanta. */
  worn: HTMLCanvasElement;
  /** A punto de partirse. */
  split: HTMLCanvasElement;
  /** Lo que sale volando al romperse; `x` e `y`, el centro de cada trozo en el recuadro. */
  bits: { img: HTMLCanvasElement; x: number; y: number }[];
}

export function ruin(sheet: HTMLCanvasElement, k: number, [x, y, w, h]: Box, metal: boolean): Ruin {
  const core = metal ? METAL : WOOD;
  const whole = new Bench(w, h);
  whole.ctx.drawImage(sheet, x * k, y * k, w * k, h * k, 0, 0, w, h);

  const worn = new Bench(w, h);
  worn.ctx.drawImage(whole.canvas, 0, 0);
  hacked(worn, core);
  worn.crack(DOWN.slice(0, 5), 11, core);

  // Ya abierto de arriba abajo: las dos mitades, cada una por su lado, sujetas por la embrazadura.
  const scarred = new Bench(w, h);
  scarred.ctx.drawImage(whole.canvas, 0, 0);
  hacked(scarred, core);
  scarred.crack(OVER.slice(0, 5), 9, core);
  if (metal) scarred.crack([...OVER].reverse().slice(0, 4), 8, core);
  else scarred.bite([[-0.03, 0.52], [0.13, 0.545], [0.09, 0.6], [0.2, 0.65], [0.1, 0.7], [0.12, 0.76], [-0.03, 0.8]], core);
  const split = new Bench(w * 1.16, h * 1.08);
  for (const side of [-1, 1] as const) {
    const half = shard(scarred.canvas, w, h, core, [{ line: DOWN, side }]);
    split.ctx.save();
    split.ctx.translate(w * (0.58 + side * 0.035), h * (0.54 + side * 0.012));
    split.ctx.rotate(side * 0.045);
    split.ctx.drawImage(half.canvas, -w / 2, -h / 2);
    split.ctx.restore();
  }

  const bits = ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([side, level]) => ({
    img: shard(scarred.canvas, w, h, core, [{ line: DOWN, side }, { line: OVER, side: level, across: true }]).canvas,
    x: side < 0 ? 0.27 : 0.75, y: level < 0 ? 0.26 : 0.72,
  }));
  return { worn: worn.canvas, split: split.canvas, bits };
}
