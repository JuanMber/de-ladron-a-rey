import type { ItemId } from '../sim/types';
import { glow, type Hue } from './blaze';
import { makeCanvas } from './paint';

type Ctx = CanvasRenderingContext2D;
/** Lado de cada estampa. */
const SIZE = 96;

const HALO: Record<ItemId, Hue> = { xuthal: 'fire', loto: 'ruby', veneno: 'witch', set: 'witch', fuego: 'witch' };

/** Frasco panzudo: cristal, líquido hasta `fill` y un tapón. */
function flask(g: Ctx, dark: string, lit: string, fill: number): void {
  const body = (): void => { g.beginPath(); g.moveTo(39, 26); g.bezierCurveTo(39, 40, 20, 44, 20, 64); g.bezierCurveTo(20, 84, 34, 88, 48, 88); g.bezierCurveTo(62, 88, 76, 84, 76, 64); g.bezierCurveTo(76, 44, 57, 40, 57, 26); g.closePath(); };
  body(); g.fillStyle = 'rgba(150,170,150,.34)'; g.fill();
  g.save(); body(); g.clip();
  const l = g.createLinearGradient(20, 0, 76, 0);
  l.addColorStop(0, dark); l.addColorStop(0.62, lit); l.addColorStop(1, dark);
  g.fillStyle = l; g.fillRect(0, fill, 96, 96);
  g.fillStyle = 'rgba(255,255,230,.35)'; g.beginPath(); g.ellipse(48, fill, 28, 3.5, 0, 0, 7); g.fill();
  g.restore();
  body(); g.strokeStyle = '#1b1210'; g.lineWidth = 4; g.stroke();
  g.strokeStyle = 'rgba(255,240,205,.75)'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(30, 57); g.quadraticCurveTo(26, 66, 31, 76); g.stroke();
  g.fillStyle = '#6f4a2c'; g.fillRect(40, 11, 16, 14);
  g.fillStyle = '#a87545'; g.fillRect(42, 11, 6, 14);
  g.fillStyle = '#caa25a'; g.fillRect(36, 24, 24, 6);
}

/** Pergamino a medio desenrollar, con su dibujo. */
function scroll(g: Ctx, ink: (g: Ctx) => void): void {
  g.save();
  g.translate(48, 48); g.rotate(-0.16); g.translate(-48, -48);
  const paper = g.createLinearGradient(18, 0, 80, 0);
  paper.addColorStop(0, '#8e6c41'); paper.addColorStop(0.35, '#d8ba83'); paper.addColorStop(0.8, '#c09a62'); paper.addColorStop(1, '#6d4f30');
  g.fillStyle = paper; g.strokeStyle = '#241710'; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(22, 20); g.lineTo(74, 20); g.lineTo(76, 50); g.lineTo(73, 76); g.lineTo(23, 76); g.lineTo(20, 46); g.closePath(); g.fill(); g.stroke();
  ink(g);
  for (const y of [15, 72]) {
    const r = g.createLinearGradient(0, y, 0, y + 12);
    r.addColorStop(0, '#e3c890'); r.addColorStop(0.5, '#a77f4c'); r.addColorStop(1, '#4c3420');
    g.fillStyle = r; g.beginPath(); g.roundRect(15, y, 66, 12, 5); g.fill(); g.stroke();
    g.fillStyle = '#3b2416'; for (const x of [9, 81]) { g.beginPath(); g.roundRect(x, y + 2, 7, 8, 2); g.fill(); }
  }
  g.restore();
}

const PAINT: Record<ItemId, (g: Ctx) => void> = {
  veneno: (g) => flask(g, '#1f3a12', '#7fae38', 52),
  xuthal: (g) => {
    // Vasija de jade con el vino dorado asomando.
    const l = g.createLinearGradient(18, 0, 78, 0);
    l.addColorStop(0, '#0f3a30'); l.addColorStop(0.6, '#4fa583'); l.addColorStop(1, '#123d33');
    g.fillStyle = l; g.strokeStyle = '#14100c'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(24, 22); g.lineTo(72, 22); g.bezierCurveTo(74, 48, 62, 58, 54, 60); g.lineTo(54, 74); g.lineTo(66, 86); g.lineTo(30, 86); g.lineTo(42, 74); g.lineTo(42, 60); g.bezierCurveTo(34, 58, 22, 48, 24, 22); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffcf57'; g.beginPath(); g.ellipse(48, 22, 24, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#d9a842'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = '#fff2bd'; g.beginPath(); g.ellipse(41, 21, 9, 2.4, 0, 0, 7); g.fill();
    g.strokeStyle = '#d9a842'; g.lineWidth = 3; g.beginPath(); g.moveTo(29, 42); g.quadraticCurveTo(48, 52, 67, 42); g.stroke();
  },
  loto: (g) => {
    // Una flor negra abierta sobre la bolsa.
    g.fillStyle = '#4a3040'; g.strokeStyle = '#150d14'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(34, 50); g.bezierCurveTo(14, 66, 20, 88, 48, 88); g.bezierCurveTo(76, 88, 82, 66, 62, 50); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(214,170,196,.28)'; g.beginPath(); g.ellipse(38, 70, 7, 12, 0.4, 0, 7); g.fill();
    g.strokeStyle = '#c69a52'; g.lineWidth = 5; g.beginPath(); g.moveTo(33, 52); g.lineTo(63, 52); g.stroke();
    for (const [a, long, tone] of [[-1.25, 27, '#2c1b38'], [1.25, 27, '#2c1b38'], [-0.75, 34, '#432a54'], [0.75, 34, '#432a54'], [0, 38, '#5f3f74']] as const) {
      g.save(); g.translate(48, 48); g.rotate(a);
      g.fillStyle = tone; g.strokeStyle = '#120a16'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(-13, -long * 0.5, 0, -long); g.quadraticCurveTo(13, -long * 0.5, 0, 2); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(206,164,224,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -long * 0.8); g.stroke();
      g.restore();
    }
    g.fillStyle = '#e0b45c'; g.beginPath(); g.arc(48, 45, 5, 0, 7); g.fill();
  },
  set: (g) => scroll(g, (c) => {
    c.strokeStyle = '#1d3a1c'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(34, 66); c.bezierCurveTo(70, 68, 66, 50, 48, 50); c.bezierCurveTo(30, 50, 32, 33, 56, 34); c.stroke();
    c.fillStyle = '#1d3a1c'; c.beginPath(); c.ellipse(60, 35, 8, 5, 0.2, 0, 7); c.fill();
    c.strokeStyle = '#a3231b'; c.lineWidth = 2; c.beginPath(); c.moveTo(67, 36); c.lineTo(72, 34); c.moveTo(67, 36); c.lineTo(72, 40); c.stroke();
  }),
  fuego: (g) => scroll(g, (c) => {
    for (const [k, tone] of [[1, '#1e5c2c'], [0.62, '#5cb04a'], [0.32, '#e2f7a8']] as const) {
      c.fillStyle = tone;
      c.save(); c.translate(48, 68); c.scale(k, k);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-24, -6, -16, -24, -8, -30); c.bezierCurveTo(-7, -22, -2, -22, 1, -38); c.bezierCurveTo(12, -30, 24, -8, 0, 0); c.fill();
      c.restore();
    }
  }),
};

const cache = new Map<ItemId, HTMLCanvasElement>();
/** Dibujo de cada objeto. Provisional: cuando llegue su lámina, se cambia aquí. */
export function itemArt(id: ItemId): HTMLCanvasElement {
  let c = cache.get(id);
  if (c) return c;
  const [canvas, g] = makeCanvas(SIZE, SIZE);
  PAINT[id](g);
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
