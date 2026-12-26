import { VIEW_W } from '../sim/world';
import { art } from './art';
import { smoke } from './air';
import { blaze, flicker, glow, lamp } from './blaze';
import { detail } from './look';
import { makeCanvas } from './paint';
import { GROUND, VIEW_H } from './scene';

/** Lo que comparten los exteriores pintados: piezas sueltas, suelo y hogueras. */

type Ctx = CanvasRenderingContext2D;
export type Box = readonly [number, number, number, number];

const HEARTH: Box = [1150, 502, 294, 348];
/** Hasta aquí llega el caldero, que tapa las llamas. */
const POT = 232;
const HEARTH_SIZE = 0.5;

/** Anochece: los pies de cada pieza, en penumbra, para que destaquen los personajes. `rows`: de dónde a dónde va cada fila de la lámina. */
export function dusk(img: HTMLImageElement, rows: readonly (readonly [top: number, bottom: number])[], depth = 1): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = depth;
  for (const [top, bottom] of rows) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, 'rgba(44,24,34,.3)');
    g.addColorStop(0.5, 'rgba(26,16,24,.46)');
    g.addColorStop(1, 'rgba(12,8,12,.66)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, img.width, bottom - top);
  }
  return c;
}

export function shadow(ctx: Ctx, x: number, w: number): void {
  ctx.save();
  ctx.translate(x + w / 2, GROUND + 5);
  ctx.scale(w / 2, 13);
  const g = ctx.createRadialGradient(0, 0, 0.35, 0, 0, 1);
  g.addColorStop(0, 'rgba(8,5,8,.72)');
  g.addColorStop(1, 'rgba(8,5,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function prop(ctx: Ctx, img: CanvasImageSource, [sx, sy, sw, sh]: Box, x: number, size: number, flip = false): void {
  const w = sw * size;
  const h = sh * size;
  shadow(ctx, x - 8, w + 16);
  ctx.save();
  ctx.translate(flip ? x + w : x, GROUND + 9 - h);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  ctx.restore();
}

/** Suelo de un tramo, con la lámina repetida. */
export function paintTrail(ctx: Ctx, img: HTMLImageElement, x0: number): void {
  const top = GROUND - 14;
  const h = VIEW_H - top;
  const w = 1010;
  for (let i = Math.floor(x0 / w); i * w < x0 + 1000; i++) ctx.drawImage(img, i * w, top, w + 0.5, h);
  // El borde se deshace en la hierba de las colinas.
  ctx.globalCompositeOperation = 'destination-out';
  const fade = ctx.createLinearGradient(0, top, 0, top + 20);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(x0, top, 1000, 20);
  ctx.globalCompositeOperation = 'source-atop';
  const shade = ctx.createLinearGradient(0, top, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(12,7,10,.62)');
  shade.addColorStop(0.3, 'rgba(14,8,10,.2)');
  shade.addColorStop(1, 'rgba(10,6,9,.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, top, 1000, h);
  ctx.globalCompositeOperation = 'source-over';
}

/** Hoguera con su caldero, de la lámina `campamento`. `x`, en pantalla. */
export function hearth(ctx: Ctx, x: number, time: number): void {
  if (x < -260 || x > VIEW_W + 260) return;
  const img = art('campamento');
  const [sx, sy, sw, sh] = HEARTH;
  const w = sw * HEARTH_SIZE;
  const h = sh * HEARTH_SIZE;
  const left = x - w / 2;
  const top = GROUND + 14 - h;
  const base = top + 292 * HEARTH_SIZE;
  const beat = flicker(time);
  lamp(x, GROUND - 30, 340, 'fire', 1.15 * beat);
  if (detail.fine) smoke(ctx, x + 6, base - 60, time);
  ctx.drawImage(img, sx, sy, sw, sh, left, top, w, h);
  glow(ctx, x, base - 25, 380, 330, 0.2 * beat);
  glow(ctx, x, GROUND + 27, 420, 78, 0.24 * beat);
  blaze(ctx, x, base, time);
  // El caldero, a contraluz por delante de las llamas.
  ctx.drawImage(img, sx, sy, sw, POT, left, top, w, POT * HEARTH_SIZE);
}
