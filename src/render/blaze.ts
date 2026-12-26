import { makeCanvas } from './paint';

/** Fuego de los decorados pintados: manchas de luz que suben y se consumen. */
const HUES = {
  fire: ['rgba(255,186,104,1)', 'rgba(255,118,40,.8)', 'rgba(206,46,16,.3)', 'rgba(120,20,8,0)'],
  steel: ['rgba(255,250,240,1)', 'rgba(255,226,186,.7)', 'rgba(220,150,110,.22)', 'rgba(140,60,40,0)'],
  ruby: ['rgba(255,150,130,1)', 'rgba(230,40,44,.75)', 'rgba(130,12,24,.3)', 'rgba(60,4,12,0)'],
  witch: ['rgba(214,255,176,1)', 'rgba(104,222,104,.75)', 'rgba(30,128,72,.3)', 'rgba(8,60,40,0)'],
} as const;
export type Hue = keyof typeof HUES;
/** Color que echa cada fuego sobre lo que tiene cerca. */
export const HUE_RGB = { fire: [255, 148, 66], steel: [255, 226, 186], ruby: [240, 58, 58], witch: [124, 226, 116] } as const satisfies Record<Hue, readonly [number, number, number]>;

type Ctx = CanvasRenderingContext2D;
/** Lo que brilla en una figura que se está montando aparte: se guarda y se pinta luego sobre la escena, que es donde suma luz. */
interface Spark { at: DOMMatrix; paint: (ctx: Ctx) => void }
let holding: { ctx: Ctx; sparks: Spark[] } | null = null;
export function hold(ctx: Ctx, paint: (ctx: Ctx) => void): Spark[] {
  const mine = holding = { ctx, sparks: [] };
  try { paint(ctx); } finally { holding = null; }
  return mine.sparks;
}
export function emit(ctx: Ctx, paint: (ctx: Ctx) => void): void {
  if (holding?.ctx === ctx) holding.sparks.push({ at: ctx.getTransform(), paint });
  else paint(ctx);
}

const blobs = new Map<Hue, HTMLCanvasElement>();
export function ember(hue: Hue): HTMLCanvasElement {
  let c = blobs.get(hue);
  if (c) return c;
  const [canvas, g] = makeCanvas(64, 64);
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  HUES[hue].forEach((col, i) => r.addColorStop([0, 0.3, 0.65, 1][i]!, col));
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  c = canvas;
  blobs.set(hue, c);
  return c;
}

/** Un fuego que se está viendo ahora mismo. En pantalla: `r`, hasta dónde alumbra. */
export interface Lamp { x: number; y: number; r: number; hue: Hue; power: number }
/** Los de este fotograma. Quien pinta un fuego lo apunta aquí, y las figuras se iluminan con lo que haya. */
export const lamps: Lamp[] = [];
export const lamp = (x: number, y: number, r: number, hue: Hue, power: number): void => { lamps.push({ x, y, r, hue, power }); };

/** Luz que tiembla, entre 0.72 y 1. */
export const flicker = (time: number): number => 0.86 + 0.14 * Math.sin(time * 11) * Math.sin(time * 7.3);

/** Resplandor de `w` por `h` centrado en un punto. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha: number, hue: Hue = 'fire'): void {
  if (holding?.ctx === ctx) { emit(ctx, (c) => glow(c, x, y, w, h, alpha, hue)); return; }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.drawImage(ember(hue), x - w / 2, y - h / 2, w, h);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Llama con la base en `y`. `size` 1: una hoguera de campamento. */
export function blaze(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, size = 1, hue: Hue = 'fire', tongues = 22): void {
  if (holding?.ctx === ctx) { emit(ctx, (c) => blaze(c, x, y, time, size, hue, tongues)); return; }
  const img = ember(hue);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < tongues; i++) {
    const k = (time * (0.9 + (i % 4) * 0.16) + i * 0.411) % 1;
    const side = ((i * 7) % 11) / 5 - 1;
    // Las del centro suben más: la hoguera acaba en punta.
    const s = (20 - Math.abs(side) * 6) * (1 - k * 0.8) * size;
    ctx.globalAlpha = Math.min(1, k * 7) * (1 - k) * 0.75;
    ctx.drawImage(img, x + (side * 25 * (1 - k * 0.55) + Math.sin(time * 6 + i * 2) * 4 * k) * size - s / 2, y - k * (74 - Math.abs(side) * 26) * size - s * 1.6, s, s * 2.2);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
