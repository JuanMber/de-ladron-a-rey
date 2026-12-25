import type { ItemId } from '../sim/types';
import { art } from './art';
import { glow, type Hue } from './blaze';
import { makeCanvas } from './paint';

type Ctx = CanvasRenderingContext2D;
/** Lado de cada casilla de la lámina `objetos`, y quién va en cada una. */
const CELL = 160;
const ROW: readonly ItemId[] = ['xuthal', 'loto', 'veneno', 'set', 'fuego'];

const HALO: Record<ItemId, Hue> = { xuthal: 'fire', loto: 'ruby', veneno: 'witch', set: 'witch', fuego: 'witch' };

const cache = new Map<ItemId, HTMLCanvasElement>();
/** El dibujo de cada objeto, suelto. */
export function itemArt(id: ItemId): HTMLCanvasElement {
  let c = cache.get(id);
  if (c) return c;
  const [canvas, g] = makeCanvas(CELL, CELL);
  g.drawImage(art('objetos'), ROW.indexOf(id) * CELL, 0, CELL, CELL, 0, 0, CELL, CELL);
  c = canvas;
  cache.set(id, c);
  return c;
}

export function drawItem(ctx: Ctx, id: ItemId, x: number, y: number, size: number, time: number): void {
  glow(ctx, x, y, size * 2.2, size * 2.2, 0.4 + 0.12 * Math.sin(time * 5), HALO[id]);
  ctx.drawImage(itemArt(id), x - size / 2, y - size / 2, size, size);
}

/** En el suelo: salta al caer y luego late, para que se vea entre los muertos. */
export function drawDrop(ctx: Ctx, id: ItemId, x: number, y: number, t: number, time: number): void {
  const hop = t < 22 ? Math.sin((t / 22) * Math.PI) * 46 : 0;
  ctx.fillStyle = 'rgba(6,4,7,.55)';
  ctx.beginPath(); ctx.ellipse(x, y + 1, 17, 4.5, 0, 0, 7); ctx.fill();
  glow(ctx, x, y - 34, 26, 120, 0.3 + 0.1 * Math.sin(time * 3), HALO[id]);
  drawItem(ctx, id, x, y - 18 - hop, 38, time);
}
