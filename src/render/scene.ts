import { VIEW_W } from '../sim/world';
import { lamp } from './blaze';
import { makeCanvas } from './paint';

export const VIEW_H = 540;
/** Altura en pantalla de la línea del fondo del callejón. */
export const GROUND = 394;
export const CHUNK = 1000;

export interface Torch { x: number; y: number }

export interface Scene {
  /** Con relámpagos y truenos. */
  stormy: boolean;
  /** `done`: si ya se ha hecho lo que hubiera que hacer en ese sitio, por su nombre en `spots`. */
  draw(ctx: CanvasRenderingContext2D, camX: number, time: number, flash: number, cheer?: number, done?: (spot: string) => boolean): void;
  /** Cuánto se ha quemado ya lo que hay que defender, de 0 a 1: se dice antes de pintar. */
  heat?(burnt: number): void;
  /** Lluvia, polvo y viñeta: por encima de los personajes. */
  front(ctx: CanvasRenderingContext2D, camX: number, time: number): void;
}

/** El decorado pintado por tramos. `cut` saca una copia de un trozo, en coordenadas del nivel. */
export interface Painted { (ctx: CanvasRenderingContext2D, camX: number): void; cut(x: number, y: number, w: number, h: number): HTMLCanvasElement }

/** Pinta el suelo y lo que toca el suelo en tramos, para no tener un lienzo gigante. */
export function inChunks(width: number, density: number, paint: (ctx: CanvasRenderingContext2D, x0: number) => void): Painted {
  const res = Math.min(2, Math.max(1, density));
  const chunks: HTMLCanvasElement[] = [];
  for (let i = 0; i * CHUNK < width; i++) {
    const [c, ctx] = makeCanvas(CHUNK * res, VIEW_H * res);
    ctx.scale(res, res);
    ctx.translate(-i * CHUNK, 0);
    paint(ctx, i * CHUNK);
    chunks.push(c);
  }
  const show = (ctx: CanvasRenderingContext2D, camX: number): void => {
    for (let i = Math.max(0, Math.floor(camX / CHUNK)); i < chunks.length && i * CHUNK < camX + VIEW_W; i++) {
      ctx.drawImage(chunks[i]!, i * CHUNK - camX, 0, CHUNK, VIEW_H);
    }
  };
  return Object.assign(show, {
    cut(x: number, y: number, w: number, h: number): HTMLCanvasElement {
      const [c, ctx] = makeCanvas(w * res, h * res);
      ctx.scale(res, res);
      ctx.translate(0, -y);
      show(ctx, x);
      return c;
    },
  });
}

/** Cambia el color de lo ya pintado en un tramo sin tocar lo transparente. */
export function regrade(ctx: CanvasRenderingContext2D, color: string, mode: GlobalCompositeOperation, alpha = 1): void {
  const { canvas } = ctx;
  const [c, t] = makeCanvas(canvas.width, canvas.height);
  t.drawImage(canvas, 0, 0);
  t.globalCompositeOperation = mode;
  t.fillStyle = color;
  t.fillRect(0, 0, c.width, c.height);
  t.globalCompositeOperation = 'destination-in';
  t.drawImage(canvas, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}

let halo: HTMLCanvasElement | null = null;
function glowOf(): HTMLCanvasElement {
  if (halo) return halo;
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,170,80,.55)');
  g.addColorStop(0.35, 'rgba(230,110,40,.2)');
  g.addColorStop(1, 'rgba(230,110,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  halo = c;
  return c;
}

export function drawFires(ctx: CanvasRenderingContext2D, fires: readonly Torch[], camX: number, time: number, size = 1): void {
  const glow = glowOf();
  for (const t of fires) {
    const x = t.x - camX;
    if (x < -160 || x > VIEW_W + 160) continue;
    const f = 0.85 + 0.15 * Math.sin(time * 11 + t.x) * Math.sin(time * 7.3 + t.x * 2);
    lamp(x, t.y, 300, 'fire', 1.05 * f);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = f;
    ctx.drawImage(glow, x - 130 * size, t.y - 130 * size, 260 * size, 260 * size);
    ctx.globalAlpha = f * 0.6;
    ctx.drawImage(glow, x - 120 * size, GROUND - 14, 240 * size, 70);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (const [w0, h0, col] of [[9, 25, '#c4491c'], [6, 17, '#f09a3a'], [3, 9, '#fff0c0']] as const) {
      const w = w0 * size;
      const h = h0 * size;
      const lean = Math.sin(time * 9 + t.x) * 3 * size;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w, t.y + 4);
      ctx.quadraticCurveTo(x - w, t.y - h * 0.4, x + lean, t.y - h * f);
      ctx.quadraticCurveTo(x + w, t.y - h * 0.4, x + w, t.y + 4);
      ctx.fill();
    }
  }
}

let vig: HTMLCanvasElement | null = null;
export function vignette(ctx: CanvasRenderingContext2D): void {
  if (!vig) {
    const [c, v] = makeCanvas(VIEW_W / 2, VIEW_H / 2);
    const g = v.createRadialGradient(VIEW_W / 4, VIEW_H / 4, 110, VIEW_W / 4, VIEW_H / 4, 300);
    g.addColorStop(0, 'rgba(8,6,10,0)');
    g.addColorStop(1, 'rgba(8,6,10,.58)');
    v.fillStyle = g;
    v.fillRect(0, 0, VIEW_W, VIEW_H);
    vig = c;
  }
  ctx.drawImage(vig, 0, 0, VIEW_W, VIEW_H);
}

/** Lluvia. Lejos es una cortina fina detrás de todos; cerca, pocas gotas y largas, para no tapar la pelea. */
export function rain(ctx: CanvasRenderingContext2D, camX: number, time: number, near = true): void {
  if (!near) {
    ctx.strokeStyle = 'rgba(172,192,214,.13)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const y = ((i * 61.7 + time * (620 + (i % 5) * 60)) % (GROUND + 60)) - 30;
      const x = ((((i * 131.9 - time * 120 - camX * 0.6) % (VIEW_W + 60)) + VIEW_W + 60) % (VIEW_W + 60)) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13);
    }
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = 'rgba(206,214,226,.17)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const speed = 900 + (i % 7) * 90;
    const y = ((i * 97.3 + time * speed) % (VIEW_H + 60)) - 40;
    const x = ((((i * 173.7 - time * 210 - camX * 0.9) % (VIEW_W + 60)) + VIEW_W + 60) % (VIEW_W + 60)) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 30);
  }
  ctx.stroke();
}

/** Motas que flotan: ascuas, polvo o ceniza. */
export function motes(ctx: CanvasRenderingContext2D, camX: number, time: number, color: string, n: number, rise: number): void {
  ctx.fillStyle = color;
  const wrap = (v: number, m: number): number => ((v % m) + m) % m;
  for (let i = 0; i < n; i++) {
    const x = wrap(i * 211.3 + time * (14 + (i % 5) * 9) + Math.sin(time + i) * 18 - camX * (0.8 + (i % 3) * 0.2), VIEW_W);
    const y = wrap(i * 137.9 - time * rise * (0.6 + (i % 4) * 0.3), VIEW_H);
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2 + i * 1.7);
    ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
