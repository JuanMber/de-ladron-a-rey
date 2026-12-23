import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { css, fbm, makeCanvas, mix, seeded, strokes, type RGB } from './paint';

export const VIEW_H = 540;
/** Altura en pantalla de la línea del fondo del callejón. */
export const GROUND = 394;
export const CHUNK = 1000;
const LEVEL_W = LEVELS.callejon.width;
const TOWER_X = 4480;

export interface SkyLook { night: RGB; storm: RGB; bone: RGB; ember: RGB; horizon: RGB; seed: number }
export const STORM_SKY: SkyLook = {
  night: [20, 24, 33], storm: [62, 72, 82], bone: [226, 196, 150], ember: [206, 104, 44], horizon: [112, 38, 28], seed: 0,
};

export interface Torch { x: number; y: number }

export interface Scene {
  /** Con relámpagos y truenos. */
  stormy: boolean;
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

interface House { x: number; w: number; h: number; seed: number }

function planHouses(): House[] {
  const rnd = seeded(303);
  const out: House[] = [];
  let x = -80;
  while (x < LEVEL_W + 100) {
    const w = 170 + rnd() * 190;
    const h = 96 + rnd() * 150;
    // Hueco para que se vea la torre al final.
    if (x + w > TOWER_X - 90 && x < TOWER_X + 420) { x = TOWER_X + 430; continue; }
    out.push({ x, w, h, seed: (rnd() * 1e9) | 0 });
    x += w + (rnd() < 0.55 ? 20 + rnd() * 90 : -6);
  }
  return out;
}

function paintHouse(ctx: CanvasRenderingContext2D, b: House, torches: Torch[] | null): void {
  const rnd = seeded(b.seed);
  const top = GROUND - b.h;
  const roof = rnd();
  const shape = (): void => {
    ctx.beginPath();
    ctx.moveTo(b.x, GROUND + 2);
    ctx.lineTo(b.x + 3, top);
    if (roof < 0.45) { ctx.lineTo(b.x - 10, top); ctx.lineTo(b.x + b.w * 0.5, top - 42 - rnd() * 0); ctx.lineTo(b.x + b.w + 10, top); }
    else if (roof < 0.8) {
      const n = Math.floor(b.w / 34);
      for (let i = 0; i < n; i++) {
        const x0 = b.x + 3 + (i * (b.w - 6)) / n;
        const s = (b.w - 6) / n;
        ctx.lineTo(x0, top - 14); ctx.lineTo(x0 + s * 0.55, top - 14); ctx.lineTo(x0 + s * 0.55, top); ctx.lineTo(x0 + s, top);
      }
    }
    ctx.lineTo(b.x + b.w - 3, top);
    ctx.lineTo(b.x + b.w, GROUND + 2);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, top - 40, 0, GROUND);
  g.addColorStop(0, '#4a3029');
  g.addColorStop(0.45, '#2e2122');
  g.addColorStop(1, '#171317');
  shape();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  shape();
  ctx.clip();
  strokes(ctx, rnd, b.x - 10, top - 44, b.w + 20, b.h + 46, [[70, 46, 36], [34, 26, 28], [52, 37, 34], [24, 20, 24]], Math.round((b.w * b.h) / 95), 0.4);
  // Hiladas de sillares.
  ctx.strokeStyle = 'rgba(12,9,12,.4)';
  ctx.lineWidth = 1.5;
  for (let y = top + 18; y < GROUND; y += 22) {
    ctx.beginPath();
    ctx.moveTo(b.x, y + rnd() * 3);
    ctx.lineTo(b.x + b.w, y + rnd() * 3);
    ctx.stroke();
    for (let x = b.x + rnd() * 30; x < b.x + b.w; x += 30 + rnd() * 26) {
      if (rnd() < 0.55) continue;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 22); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(224,140,80,.6)';
  ctx.lineWidth = 5;
  shape();
  ctx.stroke();
  const fade = ctx.createLinearGradient(0, top + 10, 0, top + 70);
  fade.addColorStop(0, 'rgba(24,18,20,0)');
  fade.addColorStop(1, 'rgba(24,18,20,.55)');
  ctx.fillStyle = fade;
  ctx.fillRect(b.x - 10, top + 10, b.w + 20, b.h);
  ctx.restore();

  // Puerta en arco.
  const dw = 46 + rnd() * 16;
  const dx = b.x + 24 + rnd() * Math.max(1, b.w - dw - 48);
  const dh = Math.min(b.h - 14, 98);
  ctx.beginPath();
  ctx.moveTo(dx, GROUND);
  ctx.lineTo(dx, GROUND - dh * 0.62);
  ctx.quadraticCurveTo(dx + dw / 2, GROUND - dh * 1.2, dx + dw, GROUND - dh * 0.62);
  ctx.lineTo(dx + dw, GROUND);
  ctx.fillStyle = '#0d0a0d';
  ctx.fill();
  ctx.strokeStyle = '#57392c';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Ventanas.
  if (b.h > 150) {
    for (let x = b.x + 26; x < b.x + b.w - 34; x += 58 + rnd() * 30) {
      const lit = rnd() < 0.35;
      const y = top + 24;
      if (lit) {
        const r = ctx.createRadialGradient(x + 8, y + 13, 2, x + 8, y + 13, 46);
        r.addColorStop(0, 'rgba(240,150,64,.5)');
        r.addColorStop(1, 'rgba(240,150,64,0)');
        ctx.fillStyle = r;
        ctx.fillRect(x - 40, y - 34, 96, 96);
      }
      ctx.fillStyle = lit ? '#f0a955' : '#0f0c10';
      ctx.fillRect(x, y, 17, 26);
      ctx.fillStyle = '#1b1315';
      ctx.fillRect(x + 7, y, 3, 26);
    }
  }
  const extra = rnd();
  if (extra < 0.55) {
    const side = dx + dw / 2 > b.x + b.w / 2 ? b.x + 14 : b.x + b.w - 22;
    const ty = GROUND - Math.min(b.h - 22, 104);
    ctx.fillStyle = '#1c1214';
    ctx.fillRect(side - 2, ty, 5, 34);
    ctx.fillRect(side - 7, ty - 3, 15, 6);
    torches?.push({ x: side, y: ty - 8 });
  } else if (extra < 0.8) {
    // Pendón descolorido.
    const px = dx + dw / 2 > b.x + b.w / 2 ? b.x + 22 : b.x + b.w - 54;
    const len = Math.min(b.h - 40, 92);
    ctx.fillStyle = '#5a1d1a';
    ctx.beginPath();
    ctx.moveTo(px, top + 18); ctx.lineTo(px + 32, top + 18);
    ctx.lineTo(px + 30, top + 18 + len); ctx.lineTo(px + 16, top + len + 4); ctx.lineTo(px + 1, top + 20 + len);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,6,8,.35)';
    ctx.fillRect(px + 20, top + 18, 11, len - 4);
  }
  if (rnd() < 0.5) {
    // Toneles.
    const bx = b.x + b.w * (0.2 + rnd() * 0.6);
    for (let i = 0; i < 2; i++) {
      const x = bx + i * 30;
      ctx.fillStyle = i ? '#2c1d17' : '#38251b';
      ctx.beginPath();
      ctx.ellipse(x, GROUND - 18, 17, 23, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#6b4a33';
      ctx.lineWidth = 2;
      for (const o of [-9, 9]) { ctx.beginPath(); ctx.moveTo(x - 15, GROUND - 18 + o); ctx.lineTo(x + 15, GROUND - 18 + o); ctx.stroke(); }
    }
  }
}

function paintGround(ctx: CanvasRenderingContext2D, x0: number): void {
  const g = ctx.createLinearGradient(0, GROUND, 0, VIEW_H);
  g.addColorStop(0, '#2a1f20');
  g.addColorStop(0.35, '#3a2a27');
  g.addColorStop(1, '#151116');
  ctx.fillStyle = g;
  ctx.fillRect(x0, GROUND, CHUNK, VIEW_H - GROUND);
  // Adoquines: crecen hacia el espectador. Se siembran por fila para que casen entre tramos.
  let y = GROUND + 4;
  let row = 0;
  while (y < VIEW_H) {
    const k = (y - GROUND) / (VIEW_H - GROUND);
    const w = 20 + k * 34;
    const h = 5 + k * 11;
    const from = Math.floor((x0 - 60) / w);
    const to = Math.ceil((x0 + CHUNK + 60) / w);
    for (let i = from; i < to; i++) {
      const r = seeded(i * 7919 + row * 104729);
      const v = r();
      const c = mix([30, 23, 26], [92, 62, 48], v * 0.75 * (1 - k * 0.45));
      ctx.fillStyle = css(c, 0.75);
      ctx.beginPath();
      ctx.ellipse(i * w + (row % 2) * w * 0.5 + r() * 4, y + h / 2, w * 0.46, h * 0.44, 0, 0, 7);
      ctx.fill();
      if (v > 0.72) {
        ctx.fillStyle = css([214, 130, 78], 0.22);
        ctx.beginPath();
        ctx.ellipse(i * w + (row % 2) * w * 0.5 + 2, y + h * 0.32, w * 0.28, h * 0.14, 0, 0, 7);
        ctx.fill();
      }
    }
    y += h;
    row++;
  }
  // Charcos que devuelven el cielo.
  for (let i = Math.floor(x0 / 430) - 1; i <= Math.ceil((x0 + CHUNK) / 430); i++) {
    const r = seeded(i * 31337 + 5);
    const px = i * 430 + r() * 300;
    const py = GROUND + 26 + r() * 96;
    const pw = 50 + r() * 70;
    const pg = ctx.createLinearGradient(px - pw, 0, px + pw, 0);
    pg.addColorStop(0, 'rgba(70,62,68,.35)');
    pg.addColorStop(0.6, 'rgba(206,120,66,.5)');
    pg.addColorStop(1, 'rgba(60,50,56,.3)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, pw, 7 + r() * 6, 0, 0, 7);
    ctx.fill();
  }
  const edge = ctx.createLinearGradient(0, GROUND - 2, 0, GROUND + 26);
  edge.addColorStop(0, 'rgba(8,6,9,.85)');
  edge.addColorStop(1, 'rgba(8,6,9,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(x0, GROUND - 2, CHUNK, 28);
}

export function paintAlley(density: number): Scene {
  const sky = skyOf(STORM_SKY);
  const city = paintCity();
  const tower = paintTower();
  const houses = planHouses();
  const torches: Torch[] = [];
  const res = Math.min(2, Math.max(1, density));
  const chunks: HTMLCanvasElement[] = [];
  for (let i = 0; i * CHUNK < LEVEL_W; i++) {
    const [c, ctx] = makeCanvas(CHUNK * res, VIEW_H * res);
    ctx.scale(res, res);
    ctx.translate(-i * CHUNK, 0);
    for (const b of houses) {
      if (b.x + b.w + 20 < i * CHUNK || b.x - 20 > (i + 1) * CHUNK) continue;
      paintHouse(ctx, b, b.x >= i * CHUNK || i === 0 ? torches : null);
    }
    paintGround(ctx, i * CHUNK);
    chunks.push(c);
  }
  return {
    stormy: true,
    front(ctx, camX, time) { rain(ctx, camX, time); vignette(ctx); },
    draw(ctx, camX, time, flash) {
      const p = Math.min(1, camX / (LEVEL_W - VIEW_W));
      ctx.drawImage(sky, 20 + p * 210, 0, 960, 430, 0, 0, VIEW_W, 430);
      if (flash > 0) {
        ctx.fillStyle = `rgba(206,216,232,${flash * 0.42})`;
        ctx.fillRect(0, 0, VIEW_W, 430);
      }
      ctx.drawImage(city, camX * 0.28, 0, 960, 260, 0, GROUND - 225, VIEW_W, 260);
      const s = 0.3 + p * p * 0.34;
      const tx = 700 + (TOWER_X + 210 - (LEVEL_W - VIEW_W) - 700) * p;
      ctx.drawImage(tower, tx - 210 * s, GROUND + 6 - 620 * s - (1 - p) * 40, 420 * s, 620 * s);
      const first = Math.max(0, Math.floor(camX / CHUNK));
      for (let i = first; i < chunks.length && i * CHUNK < camX + VIEW_W; i++) {
        ctx.drawImage(chunks[i]!, i * CHUNK - camX, 0, CHUNK, VIEW_H);
      }
      drawFires(ctx, torches, camX, time);
    },
  };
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
