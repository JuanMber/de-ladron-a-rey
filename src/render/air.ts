import { VIEW_W } from '../sim/world';
import { puff, PUFFS, stampAt } from './brush';
import { rgba, type Rgb } from './look';
import { makeCanvas } from './paint';
import { GROUND, VIEW_H, type Painted } from './scene';

/** Lo que se mueve en el aire y con el aire: niebla, humo, salpicaduras, telas y trigo. Nada de esto se toca ni estorba. */

type Ctx = CanvasRenderingContext2D;

const wrap = (v: number, m: number): number => ((v % m) + m) % m;
/** Azar fijo de 0 a 1: mismo número, mismo sitio. */
const dice = (n: number): number => wrap(Math.sin(n * 127.1 + 11.7) * 43758.5453, 1);

const banks = new Map<string, HTMLCanvasElement>();
/** Ancho en pantalla de una tira de niebla antes de repetirse. */
const BANK_W = 1320;
/** Una tira de jirones que casa consigo misma. Pequeña: la niebla no tiene detalle y así cuesta poco. */
function bank(color: Rgb): HTMLCanvasElement {
  const key = color.join();
  const old = banks.get(key);
  if (old) return old;
  const [c, ctx] = makeCanvas(330, 32);
  for (let i = 0; i < 9; i++) {
    const [x, y, r] = [dice(i) * 330, 12 + dice(i + 0.4) * 8, 46 + dice(i + 0.8) * 44];
    for (const at of [x - 330, x, x + 330]) {
      ctx.save();
      ctx.translate(at, y); ctx.scale(1, 12 / r);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba(color, 0.6)); g.addColorStop(0.5, rgba(color, 0.28)); g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  }
  banks.set(key, c);
  return c;
}

/** Bancos de niebla a ras de suelo. `depth`: cuánto se mueve con la cámara; por debajo de 1 queda detrás. */
export function mist(ctx: Ctx, camX: number, time: number, color: Rgb, y: number, h: number, alpha: number, depth = 1, drift = 9): void {
  ctx.globalAlpha = alpha * (0.88 + 0.12 * Math.sin(time * 0.5));
  for (let x = wrap(time * drift - camX * depth, BANK_W) - BANK_W; x < VIEW_W; x += BANK_W) ctx.drawImage(bank(color), x, y - h / 2, BANK_W, h);
  ctx.globalAlpha = 1;
}

/** La lluvia al dar en las losas. */
export function splashes(ctx: Ctx, camX: number, time: number): void {
  ctx.lineWidth = 1;
  for (let i = 0; i < 34; i++) {
    const beat = time * 2.4 + i * 0.37;
    const [n, k] = [Math.floor(beat), beat % 1];
    const seed = i * 31 + n * 7.3;
    const x = wrap(dice(seed) * 1400 - camX, 1400) - 60;
    if (x > VIEW_W + 10) continue;
    const y = GROUND + 8 + dice(seed + 0.5) * (VIEW_H - GROUND - 10);
    const near = 0.6 + ((y - GROUND) / 146) * 0.7;
    ctx.strokeStyle = `rgba(190,208,228,${0.42 * (1 - k)})`;
    ctx.beginPath(); ctx.ellipse(x, y, (2 + k * 8) * near, (0.8 + k * 2.4) * near, 0, 0, 7); ctx.stroke();
    if (k < 0.35) { ctx.fillStyle = `rgba(214,226,240,${0.5 - k})`; ctx.fillRect(x - 0.7, y - (3 + k * 12) * near, 1.4, 3 * near); }
  }
}

/** Humo de una lumbre, que sube y se tuerce con el viento. */
export function smoke(ctx: Ctx, x: number, y: number, time: number, size = 1, alpha = 0.3): void {
  for (let i = 0; i < 5; i++) {
    const k = wrap(time * 0.11 + i / 5, 1);
    const s = (34 + k * 96) * size;
    ctx.globalAlpha = alpha * Math.min(1, k * 5) * (1 - k);
    stampAt(ctx, puff('soot', i % PUFFS), x + (k * k * 74 + Math.sin(time * 0.8 + i * 2) * 9 * k) * size, y - k * 190 * size, s, s);
  }
  ctx.globalAlpha = 1;
}

/** Algo pintado que se mece: una cortina, un toldo, el trigo. Coordenadas del nivel. */
export interface Sway { x: number; y: number; w: number; h: number; /** Por dónde está sujeto. */ held: 'top' | 'bottom' | 'both'; /** Cuánto se aparta el otro extremo. */ reach: number; pace?: number }

/** Recorta cada pieza del decorado ya pintado, con los bordes deshechos, y la vuelve a poner a franjas, un poco corrida. */
export function swaying(painted: Painted, pieces: readonly Sway[]): (ctx: Ctx, camX: number, time: number) => void {
  const cuts = new Map<Sway, HTMLCanvasElement>();
  const cutOf = (s: Sway): HTMLCanvasElement => {
    let c = cuts.get(s);
    if (c) return c;
    c = painted.cut(s.x, s.y, s.w, s.h);
    const ctx = c.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    const side = ctx.createLinearGradient(0, 0, c.width, 0);
    for (const [at, a] of [[0, 0], [0.12, 1], [0.88, 1], [1, 0]] as const) side.addColorStop(at, `rgba(0,0,0,${a})`);
    ctx.fillStyle = side; ctx.fillRect(0, 0, c.width, c.height);
    if (s.held === 'both') { cuts.set(s, c); return c; }
    const free = ctx.createLinearGradient(0, s.held === 'top' ? 0 : c.height, 0, s.held === 'top' ? c.height : 0);
    free.addColorStop(0, '#000'); free.addColorStop(0.88, '#000'); free.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = free; ctx.fillRect(0, 0, c.width, c.height);
    cuts.set(s, c);
    return c;
  };
  return (ctx, camX, time) => {
    for (const s of pieces) {
      const x = s.x - camX;
      if (x > VIEW_W || x + s.w < 0) continue;
      const c = cutOf(s);
      const n = Math.max(6, Math.min(16, Math.round(s.h / 14)));
      for (let i = 0; i < n; i++) {
        // Cuanto más lejos de donde se sujeta, más se va; con una onda que recorre la tela.
        const down = i / (n - 1);
        const loose = s.held === 'top' ? down : s.held === 'bottom' ? 1 - down : Math.sin(down * Math.PI) ** 0.5 * (i && i < n - 1 ? 1 : 0);
        const t = time * (s.pace ?? 1.3) + s.x * 0.013;
        const dx = loose * loose * s.reach * (0.65 * Math.sin(t) + 0.35 * Math.sin(t * 2.3 - loose * 3));
        ctx.drawImage(c, 0, (i * c.height) / n, c.width, c.height / n, x + dx, s.y + (i * s.h) / n, s.w, s.h / n + 0.5);
      }
    }
  };
}

/** Claridad que entra de lado y cruza la sala. `x`, en el nivel, donde toca el suelo. */
export function shaft(ctx: Ctx, x: number, time: number, color: Rgb, alpha: number, wide = 150, slant = 170): void {
  if (x < -wide - 40 || x - slant > VIEW_W + wide + 40) return;
  const g = ctx.createLinearGradient(0, 0, 0, GROUND + 60);
  const a = alpha * 0.55 * (0.88 + 0.12 * Math.sin(time * 0.7 + x * 0.01));
  g.addColorStop(0, rgba(color, a)); g.addColorStop(0.7, rgba(color, a * 0.5)); g.addColorStop(1, rgba(color, 0));
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  // Varias capas, cada una más estrecha: así el borde se deshace.
  for (const k of [1.25, 1, 0.75, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(x + slant - (wide * k) * 0.3, 0); ctx.lineTo(x + slant + (wide * k) * 0.3, 0); ctx.lineTo(x + (wide * k) / 2, GROUND + 60); ctx.lineTo(x - (wide * k) / 2, GROUND + 60);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Primer plano: bultos casi negros a los pies de la pantalla, por debajo de donde se pelea. Pasan más deprisa que el suelo. */
export type Clutter = 'jar' | 'barrel' | 'grass';
const bulks = new Map<Clutter, HTMLCanvasElement>();
function bulk(kind: Clutter): HTMLCanvasElement {
  const old = bulks.get(kind);
  if (old) return old;
  // Pequeño a propósito: al agrandarlo sale desenfocado, como lo que está pegado a la cámara.
  const [c, ctx] = makeCanvas(64, 48);
  ctx.fillStyle = '#0b080c';
  if (kind === 'jar') { ctx.beginPath(); ctx.moveTo(25, 10); ctx.quadraticCurveTo(31, 6, 38, 10); ctx.quadraticCurveTo(37, 15, 38, 17); ctx.bezierCurveTo(56, 22, 54, 42, 44, 48); ctx.lineTo(20, 48); ctx.bezierCurveTo(9, 42, 8, 22, 26, 17); ctx.quadraticCurveTo(26, 14, 25, 10); ctx.fill(); }
  if (kind === 'barrel') { ctx.beginPath(); ctx.moveTo(14, 8); ctx.quadraticCurveTo(32, 4, 50, 8); ctx.quadraticCurveTo(58, 28, 52, 48); ctx.lineTo(12, 48); ctx.quadraticCurveTo(6, 28, 14, 8); ctx.fill(); }
  if (kind === 'grass') { ctx.strokeStyle = '#120b0a'; for (let i = 0; i < 26; i++) { const x = 3 + dice(i) * 58; const h = 12 + dice(i + 0.3) * 28; const lean = (dice(i + 0.7) - 0.35) * 16; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, 48); ctx.quadraticCurveTo(x, 48 - h * 0.6, x + lean, 48 - h); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x + lean, 48 - h, 1.8, 4.2, lean * 0.04, 0, 7); ctx.fill(); } }
  ctx.globalCompositeOperation = 'source-atop';
  const lit = ctx.createLinearGradient(0, 4, 0, 26);
  lit.addColorStop(0, kind === 'grass' ? 'rgba(190,96,44,.5)' : 'rgba(96,120,150,.42)'); lit.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lit; ctx.fillRect(0, 0, 64, 48);
  bulks.set(kind, c);
  return c;
}
/** `at`: a cuánto del principio del nivel aparece cada uno, y su tamaño. */
export function clutter(ctx: Ctx, camX: number, time: number, all: readonly (readonly [Clutter, number, number])[], depth = 1.35): void {
  for (const [kind, at, size] of all) {
    const w = 128 * size;
    const x = at - camX * depth;
    if (x < -w || x > VIEW_W) continue;
    const h = 96 * size;
    // Nunca sube de la última fila en la que se pisa.
    const y = Math.max(GROUND + 118, VIEW_H - h * 0.62);
    if (kind !== 'grass') { ctx.drawImage(bulk(kind), x, y, w, h); continue; }
    const lean = Math.sin(time * 1.2 + at) * 0.07;
    ctx.save(); ctx.transform(1, 0, lean, 1, x - lean * (y + h), 0); ctx.drawImage(bulk(kind), 0, y, w, h); ctx.restore();
  }
}
