import { VIEW_W } from '../sim/world';
import { css, fbm, makeCanvas, mix, seeded, strokes, type RGB } from './paint';

export const VIEW_H = 540;
/** Altura en pantalla de la línea del fondo del callejón. */
export const GROUND = 394;
export const CHUNK = 1000;

export interface SkyLook { night: RGB; storm: RGB; bone: RGB; ember: RGB; horizon: RGB; seed: number }
export const STORM_SKY: SkyLook = {
  night: [20, 24, 33], storm: [62, 72, 82], bone: [226, 196, 150], ember: [206, 104, 44], horizon: [112, 38, 28], seed: 0,
};

export interface Torch { x: number; y: number }

export interface Scene {
  /** Con relámpagos y truenos. */
  stormy: boolean;
  /** Decorado al óleo: los personajes se pintan con sus láminas. */
  painted?: boolean;
  draw(ctx: CanvasRenderingContext2D, camX: number, time: number, flash: number): void;
  /** Lluvia, polvo y viñeta: por encima de los personajes. */
  front(ctx: CanvasRenderingContext2D, camX: number, time: number): void;
}

/** Cielo de tormenta: nubes iluminadas desde el horizonte y repintadas a pinceladas. */
const skies = new Map<SkyLook, HTMLCanvasElement>();
export function skyOf(look: SkyLook): HTMLCanvasElement {
  let c = skies.get(look);
  if (!c) { c = paintSky(look); skies.set(look, c); }
  return c;
}

function paintSky(look: SkyLook): HTMLCanvasElement {
  const { night: NIGHT, storm: STORM, bone: BONE, ember: EMBER, horizon: BLOODSKY, seed } = look;
  const W = 1200;
  const H = 440;
  const sw = W / 4;
  const sh = H / 4;
  const field = new Float32Array(sw * sh * 3);
  const lightX = sw * 0.62;
  const lightY = sh * 0.86;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const v = y / sh;
      const wx = fbm(x * 0.018 + seed, y * 0.03, 3) * 2.2;
      const d = fbm(x * 0.022 + wx + seed, y * 0.045 + wx * 0.6);
      const toL = Math.atan2(lightY - y, lightX - x);
      const lx = x + Math.cos(toL) * 5;
      const ly = y + Math.sin(toL) * 5;
      const d2 = fbm(lx * 0.022 + wx + seed, ly * 0.045 + wx * 0.6);
      const dist = Math.hypot((x - lightX) / sw, (y - lightY) / sh);
      const glow = Math.max(0, 1 - dist * 1.25);
      let c = mix(NIGHT, BLOODSKY, v * v * 0.9);
      c = mix(c, EMBER, glow * glow * 0.95);
      const cloud = Math.min(1, Math.max(0, (d - 0.4) * 5));
      const lit = Math.min(1, Math.max(0, 0.32 + (d - d2) * 7));
      const lightCol = mix(STORM, mix(EMBER, BONE, glow), Math.min(1, glow * 1.5));
      c = mix(c, mix([15, 17, 24], lightCol, lit), cloud * 0.93);
      const i = (y * sw + x) * 3;
      field[i] = c[0]; field[i + 1] = c[1]; field[i + 2] = c[2];
    }
  }
  const sample = (x: number, y: number): RGB => {
    const xi = Math.min(sw - 1, Math.max(0, (x / 4) | 0));
    const yi = Math.min(sh - 1, Math.max(0, (y / 4) | 0));
    const i = (yi * sw + xi) * 3;
    return [field[i]!, field[i + 1]!, field[i + 2]!];
  };
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = css(NIGHT);
  ctx.fillRect(0, 0, W, H);
  ctx.lineCap = 'round';
  const rnd = seeded(5);
  // Tres pasadas, de brocha gorda a pincel fino.
  for (const [n, size, len] of [[2600, 24, 40], [6000, 11, 26], [9000, 5, 15]] as const) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const a = (fbm(x * 0.006, y * 0.01, 3) - 0.45) * 5;
      const k = 0.92 + rnd() * 0.18;
      const s = sample(x, y);
      ctx.strokeStyle = css([Math.min(255, s[0] * k), Math.min(255, s[1] * k), Math.min(255, s[2] * k)], 0.85);
      ctx.lineWidth = size * (0.5 + rnd() * 0.7);
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * len * 0.5, y - Math.sin(a) * len * 0.5);
      ctx.quadraticCurveTo(x, y - 3, x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5);
      ctx.stroke();
    }
  }
  return c;
}

/** Tejados lejanos, a contraluz. */
export function paintCity(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(2300, 260);
  const rnd = seeded(21);
  for (const [base, col, hMin, hMax] of [[120, [70, 42, 38], 30, 90], [175, [38, 27, 30], 30, 100]] as const) {
    ctx.fillStyle = css(col as unknown as RGB);
    let x = -20;
    while (x < 2300) {
      const w = 46 + rnd() * 90;
      const h = hMin + rnd() * (hMax - hMin);
      const top = base - h + 60;
      const kind = rnd();
      ctx.beginPath();
      ctx.moveTo(x, 260);
      ctx.lineTo(x, top);
      if (kind < 0.35) ctx.lineTo(x + w / 2, top - 34);
      else if (kind < 0.6) ctx.quadraticCurveTo(x + w / 2, top - w * 0.75, x + w, top);
      else if (kind < 0.7) { ctx.lineTo(x + w * 0.4, top); ctx.lineTo(x + w * 0.45, top - 80); ctx.lineTo(x + w * 0.5, top - 96); ctx.lineTo(x + w * 0.55, top - 80); ctx.lineTo(x + w * 0.6, top); }
      ctx.lineTo(x + w, top);
      ctx.lineTo(x + w, 260);
      ctx.fill();
      x += w - 4;
    }
  }
  return c;
}

/** La torre del hechicero: se ve desde el principio y crece al acercarse. */
export function paintTower(): HTMLCanvasElement {
  const W = 420;
  const H = 620;
  const [c, ctx] = makeCanvas(W, H);
  const rnd = seeded(77);
  const body = (): void => {
    ctx.beginPath();
    ctx.moveTo(60, H);
    ctx.quadraticCurveTo(118, 420, 122, 150);
    ctx.lineTo(96, 126); ctx.lineTo(92, 84);
    ctx.lineTo(120, 84); ctx.lineTo(120, 102); ctx.lineTo(150, 102); ctx.lineTo(150, 80);
    ctx.quadraticCurveTo(196, 58, 206, 0);
    ctx.quadraticCurveTo(222, 60, 264, 80);
    ctx.lineTo(264, 102); ctx.lineTo(294, 102); ctx.lineTo(294, 84); ctx.lineTo(322, 84);
    ctx.lineTo(318, 126); ctx.lineTo(292, 150);
    ctx.quadraticCurveTo(300, 420, 362, H);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(60, 0, 360, 0);
  g.addColorStop(0, '#17161c');
  g.addColorStop(0.6, '#2b2527');
  g.addColorStop(1, '#6b4030');
  body();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  strokes(ctx, rnd, 40, 0, 200, H, [[16, 15, 20], [40, 34, 36], [28, 26, 32]], 700, 0.5);
  strokes(ctx, rnd, 220, 0, 160, H, [[60, 40, 34], [104, 62, 42], [44, 32, 32]], 520, 0.45);
  ctx.strokeStyle = 'rgba(236,160,96,.75)';
  ctx.lineWidth = 5;
  body();
  ctx.translate(-3, 2);
  ctx.stroke();
  ctx.restore();
  // Borra el filo de luz del lado en sombra.
  ctx.save();
  body();
  ctx.clip();
  const sh = ctx.createLinearGradient(60, 0, 250, 0);
  sh.addColorStop(0, 'rgba(14,13,18,.95)');
  sh.addColorStop(1, 'rgba(14,13,18,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, 250, H);
  ctx.restore();
  // La única luz antinatural de la escena.
  for (const [x, y, w, h] of [[196, 112, 22, 40], [172, 250, 13, 26], [236, 196, 13, 26]] as const) {
    const r = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, h * 1.8);
    r.addColorStop(0, 'rgba(150,214,140,.55)');
    r.addColorStop(1, 'rgba(150,214,140,0)');
    ctx.fillStyle = r;
    ctx.fillRect(x - 70, y - 60, w + 140, h + 120);
    ctx.fillStyle = '#c4eeb0';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.35);
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.2, x + w, y + h * 0.35);
    ctx.lineTo(x + w, y + h);
    ctx.fill();
  }
  // Portón.
  ctx.fillStyle = '#0c0a0c';
  ctx.beginPath();
  ctx.moveTo(158, H);
  ctx.lineTo(158, 410);
  ctx.quadraticCurveTo(210, 300, 262, 410);
  ctx.lineTo(262, H);
  ctx.fill();
  ctx.strokeStyle = '#8a5638';
  ctx.lineWidth = 6;
  ctx.stroke();
  return c;
}

const FLAMES = {
  fire: { glow: ['rgba(255,170,80,.55)', 'rgba(230,110,40,.2)', 'rgba(230,110,40,0)'], tongues: ['#c4491c', '#f09a3a', '#fff0c0'] },
  witch: { glow: ['rgba(150,240,120,.5)', 'rgba(70,160,70,.2)', 'rgba(60,150,60,0)'], tongues: ['#2f7a34', '#7fd45c', '#eaffd0'] },
} as const;
export type Flame = keyof typeof FLAMES;
const glows = new Map<Flame, HTMLCanvasElement>();

function glowOf(kind: Flame): HTMLCanvasElement {
  let c = glows.get(kind);
  if (c) return c;
  const [canvas, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  FLAMES[kind].glow.forEach((col, i) => g.addColorStop([0, 0.35, 1][i]!, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  c = canvas;
  glows.set(kind, c);
  return c;
}

export function drawFires(ctx: CanvasRenderingContext2D, fires: readonly Torch[], camX: number, time: number, kind: Flame = 'fire', size = 1): void {
  const glow = glowOf(kind);
  const [a, b, c] = FLAMES[kind].tongues;
  for (const t of fires) {
    const x = t.x - camX;
    if (x < -160 || x > VIEW_W + 160) continue;
    const f = 0.85 + 0.15 * Math.sin(time * 11 + t.x) * Math.sin(time * 7.3 + t.x * 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = f;
    ctx.drawImage(glow, x - 130 * size, t.y - 130 * size, 260 * size, 260 * size);
    ctx.globalAlpha = f * 0.6;
    ctx.drawImage(glow, x - 120 * size, GROUND - 14, 240 * size, 70);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (const [w0, h0, col] of [[9, 25, a], [6, 17, b], [3, 9, c]] as const) {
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
    g.addColorStop(1, 'rgba(8,6,10,.72)');
    v.fillStyle = g;
    v.fillRect(0, 0, VIEW_W, VIEW_H);
    vig = c;
  }
  ctx.drawImage(vig, 0, 0, VIEW_W, VIEW_H);
}

export function rain(ctx: CanvasRenderingContext2D, camX: number, time: number): void {
  ctx.strokeStyle = 'rgba(206,196,190,.16)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const speed = 900 + (i % 7) * 90;
    const y = ((i * 97.3 + time * speed) % (VIEW_H + 60)) - 40;
    const x = ((((i * 173.7 - time * 210 - camX * 0.9) % (VIEW_W + 60)) + VIEW_W + 60) % (VIEW_W + 60)) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 24);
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
