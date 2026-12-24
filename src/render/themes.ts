import { VIEW_W } from '../sim/world';
import { css, fbm, makeCanvas, mix, seeded, strokes, type RGB } from './paint';
import { CHUNK, GROUND, VIEW_H } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Pinta el suelo y lo que toca el suelo en tramos, para no tener un lienzo gigante. */
export function inChunks(width: number, density: number, paint: (ctx: Ctx, x0: number, first: boolean) => void): (ctx: Ctx, camX: number) => void {
  const res = Math.min(2, Math.max(1, density));
  const chunks: HTMLCanvasElement[] = [];
  for (let i = 0; i * CHUNK < width; i++) {
    const [c, ctx] = makeCanvas(CHUNK * res, VIEW_H * res);
    ctx.scale(res, res);
    ctx.translate(-i * CHUNK, 0);
    paint(ctx, i * CHUNK, i === 0);
    chunks.push(c);
  }
  return (ctx, camX) => {
    for (let i = Math.max(0, Math.floor(camX / CHUNK)); i < chunks.length && i * CHUNK < camX + VIEW_W; i++) {
      ctx.drawImage(chunks[i]!, i * CHUNK - camX, 0, CHUNK, VIEW_H);
    }
  };
}

/** Losas en perspectiva; casan entre tramos porque se siembran por fila. */
export function slabs(ctx: Ctx, x0: number, dark: RGB, light: RGB, size: number, shine: string): void {
  let y = GROUND;
  let row = 0;
  while (y < VIEW_H) {
    const k = (y - GROUND) / (VIEW_H - GROUND);
    const w = size * (1 + k * 1.1);
    const h = size * (0.16 + k * 0.26);
    for (let i = Math.floor((x0 - w) / w); i <= Math.ceil((x0 + CHUNK) / w); i++) {
      const r = seeded(i * 7919 + row * 104729);
      const v = r();
      ctx.fillStyle = css(mix(dark, light, v * (0.85 - k * 0.45)));
      const x = i * w + (row % 2) * w * 0.5;
      ctx.fillRect(x + 1.5, y + 1.2, w - 3, h - 2.4);
      if (v > 0.6) { ctx.fillStyle = shine; ctx.fillRect(x + 4, y + 2, w * (0.3 + r() * 0.5), 1.6); }
      if (v < 0.16) {
        ctx.strokeStyle = 'rgba(6,5,7,.7)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, y); ctx.lineTo(x + w * 0.45, y + h * 0.5); ctx.lineTo(x + w * 0.38, y + h); ctx.stroke();
      }
    }
    y += h;
    row++;
  }
}

export function edge(ctx: Ctx, x0: number, depth = 26, a = 0.85): void {
  const g = ctx.createLinearGradient(0, GROUND - 2, 0, GROUND + depth);
  g.addColorStop(0, `rgba(8,6,9,${a})`);
  g.addColorStop(1, 'rgba(8,6,9,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, GROUND - 2, CHUNK, depth + 2);
}

/* ---------- La caravana: estepa al anochecer ---------- */

export function hills(w: number, h: number, seed: number, base: number, amp: number, lit: RGB, dark: RGB): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(w, h);
  const top = (x: number): number => base - fbm(x * 0.004 + seed, seed, 4) * amp;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, top(x));
  ctx.lineTo(w, h);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, base - amp * 0.7, 0, h);
  g.addColorStop(0, css(lit));
  g.addColorStop(0.5, css(dark));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  strokes(ctx, seeded(seed * 13 + 1), 0, base - amp, w, amp + 60, [lit, dark, mix(lit, dark, 0.5)], Math.round(w / 3), 0.35, 0.15);
  ctx.restore();
  return c;
}

export function tent(ctx: Ctx, x: number, w: number, h: number, dye: string): void {
  ctx.fillStyle = dye;
  ctx.beginPath();
  ctx.moveTo(x, GROUND + 4); ctx.quadraticCurveTo(x + w * 0.3, GROUND - h * 0.45, x + w * 0.46, GROUND - h);
  ctx.quadraticCurveTo(x + w * 0.7, GROUND - h * 0.4, x + w, GROUND + 4); ctx.fill();
  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(12,8,12,.65)'); g.addColorStop(0.45, 'rgba(12,8,12,.1)'); g.addColorStop(1, 'rgba(250,170,96,.32)');
  ctx.fillStyle = g; ctx.fillRect(x, GROUND - h, w, h + 6);
  strokes(ctx, seeded(x | 0), x, GROUND - h, w, h, [[90, 58, 44], [40, 28, 30], [140, 92, 60]], Math.round(w * 0.5), 0.25, 1.3);
  ctx.strokeStyle = 'rgba(10,7,10,.5)'; ctx.lineWidth = 2.5;
  for (const t of [0.2, 0.62, 0.8]) { ctx.beginPath(); ctx.moveTo(x + w * 0.46, GROUND - h); ctx.quadraticCurveTo(x + w * (0.46 + (t - 0.46) * 0.4), GROUND - h * 0.4, x + w * t, GROUND + 4); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#0f0a0d';
  ctx.beginPath(); ctx.moveTo(x + w * 0.46, GROUND - h * 0.62); ctx.lineTo(x + w * 0.62, GROUND + 4); ctx.lineTo(x + w * 0.34, GROUND + 4); ctx.fill();
  ctx.strokeStyle = '#1b1213'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + w * 0.42, GROUND - h - 20); ctx.lineTo(x + w * 0.5, GROUND - h + 12); ctx.moveTo(x + w * 0.52, GROUND - h - 18); ctx.lineTo(x + w * 0.42, GROUND - h + 12); ctx.stroke();
}

export function wagon(ctx: Ctx, x: number, covered: boolean): void {
  const wheel = (cx: number, r: number): void => {
    ctx.strokeStyle = '#120c0d'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx, GROUND - r + 6, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#7a4d31'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, GROUND - r + 6, r, 3.4, 6.4); ctx.stroke();
    ctx.strokeStyle = '#1c1213'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) { const a = i * 0.785 + 0.2; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * r, GROUND - r + 6 - Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * r, GROUND - r + 6 + Math.sin(a) * r); ctx.stroke(); }
  };
  if (covered) {
    const g = ctx.createLinearGradient(0, GROUND - 176, 0, GROUND - 74);
    g.addColorStop(0, '#a8764e'); g.addColorStop(1, '#4a3230');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x + 6, GROUND - 74); ctx.bezierCurveTo(x - 4, GROUND - 186, x + 214, GROUND - 190, x + 200, GROUND - 74); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,14,.55)'; ctx.lineWidth = 3;
    for (const o of [44, 92, 142, 182]) { ctx.beginPath(); ctx.moveTo(x + o, GROUND - 74); ctx.quadraticCurveTo(x + o - 6, GROUND - 130, x + o + 4, GROUND - 158); ctx.stroke(); }
  } else {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = ['#5a3b2a', '#43302a', '#6b4630', '#3a2826', '#553828'][i]!;
      ctx.fillRect(x + 12 + i * 37, GROUND - 100 - (i % 2) * 22, 34, 30 + (i % 2) * 22);
      ctx.fillStyle = 'rgba(238,160,96,.4)'; ctx.fillRect(x + 12 + i * 37, GROUND - 100 - (i % 2) * 22, 34, 3);
    }
  }
  ctx.fillStyle = '#33221e'; ctx.fillRect(x, GROUND - 76, 206, 34);
  ctx.fillStyle = 'rgba(238,150,86,.55)'; ctx.fillRect(x, GROUND - 76, 206, 3);
  ctx.fillStyle = 'rgba(10,7,9,.6)'; ctx.fillRect(x, GROUND - 60, 206, 2);
  ctx.strokeStyle = '#2a1c19'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, GROUND - 50); ctx.lineTo(x - 74, GROUND - 6); ctx.stroke();
  wheel(x + 44, 32); wheel(x + 166, 32);
}

export function deadTree(ctx: Ctx, x: number, h: number, seed: number): void {
  const rnd = seeded(seed);
  ctx.lineCap = 'round';
  const grow = (px: number, py: number, a: number, len: number, w: number): void => {
    if (len < 10) return;
    const qx = px + Math.cos(a) * len;
    const qy = py + Math.sin(a) * len;
    for (const [o, col, lw] of [[1.5, '#a06240', w], [0, '#170f12', w]] as const) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(px + o, py); ctx.lineTo(qx + o, qy); ctx.stroke();
    }
    grow(qx, qy, a - 0.25 - rnd() * 0.5, len * (0.62 + rnd() * 0.16), w * 0.66);
    grow(qx, qy, a + 0.2 + rnd() * 0.55, len * (0.55 + rnd() * 0.2), w * 0.62);
  };
  grow(x, GROUND + 6, -1.6 + (rnd() - 0.5) * 0.4, h, 13);
}

/* ---------- Bajo techo: mazmorras y torre ---------- */

export function masonry(ctx: Ctx, x0: number, dark: RGB, light: RGB, seed: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, css(mix(dark, [6, 5, 8], 0.8))); g.addColorStop(0.5, css(mix(dark, light, 0.3))); g.addColorStop(1, css(dark));
  ctx.fillStyle = g;
  ctx.fillRect(x0, 0, CHUNK, GROUND);
  for (let row = 0; row * 34 < GROUND; row++) {
    const y = row * 34;
    for (let i = Math.floor(x0 / 62) - 1; i <= (x0 + CHUNK) / 62 + 1; i++) {
      const r = seeded(i * 7919 + row * 3571 + seed);
      const v = r();
      const x = i * 62 + (row % 2) * 31;
      ctx.fillStyle = css(mix(dark, light, v), 0.42);
      ctx.fillRect(x + 1.5, y + 1.5, 59, 31);
      ctx.fillStyle = css(light, 0.12 + v * 0.18); ctx.fillRect(x + 3, y + 2, 40 * v + 10, 2);
      ctx.fillStyle = 'rgba(5,4,7,.55)'; ctx.fillRect(x, y, 1.6, 34);
      if (v > 0.8) { ctx.fillStyle = 'rgba(8,6,9,.35)'; ctx.beginPath(); ctx.ellipse(x + 20 + r() * 20, y + 17, 9 + r() * 9, 6, r(), 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = 'rgba(5,4,7,.6)'; ctx.fillRect(x0, y, CHUNK, 1.8);
  }
}

export const arch = (ctx: Ctx, x: number, w: number, top: number, bottom: number): void => {
  ctx.beginPath();
  ctx.moveTo(x, bottom); ctx.lineTo(x, top + w * 0.55);
  ctx.quadraticCurveTo(x + w * 0.04, top + w * 0.12, x + w / 2, top);
  ctx.quadraticCurveTo(x + w * 0.96, top + w * 0.12, x + w, top + w * 0.55);
  ctx.lineTo(x + w, bottom); ctx.closePath();
};

export function pillar(ctx: Ctx, x: number, w: number, dark: string, light: string, rim: string): void {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, dark); g.addColorStop(0.65, light); g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, w, GROUND + 6);
  ctx.fillRect(x - 10, 34, w + 20, 22);
  ctx.fillRect(x - 12, GROUND - 24, w + 24, 32);
  ctx.fillStyle = rim;
  ctx.fillRect(x + w - 5, 56, 2.5, GROUND - 80);
  ctx.fillRect(x - 12, GROUND - 24, w + 24, 2.5);
  ctx.fillRect(x - 10, 54, w + 20, 2);
}
