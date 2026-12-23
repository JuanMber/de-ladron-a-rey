import { LEVELS, type LevelId } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { css, fbm, makeCanvas, mix, seeded, strokes, type RGB } from './paint';
import {
  CHUNK, drawFires, GROUND, motes, paintAlley, paintCity, paintTower, rain, skyOf, STORM_SKY, VIEW_H, vignette,
  type Scene, type SkyLook, type Torch,
} from './scene';

type Ctx = CanvasRenderingContext2D;

export const DUSK_SKY: SkyLook = {
  night: [44, 38, 58], storm: [104, 84, 92], bone: [248, 214, 160], ember: [232, 128, 60], horizon: [156, 66, 44], seed: 40,
};

/** Pinta el suelo y lo que toca el suelo en tramos, para no tener un lienzo gigante. */
function inChunks(width: number, density: number, paint: (ctx: Ctx, x0: number, first: boolean) => void): (ctx: Ctx, camX: number) => void {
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
function slabs(ctx: Ctx, x0: number, dark: RGB, light: RGB, size: number, shine: string): void {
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

function edge(ctx: Ctx, x0: number, depth = 26, a = 0.85): void {
  const g = ctx.createLinearGradient(0, GROUND - 2, 0, GROUND + depth);
  g.addColorStop(0, `rgba(8,6,9,${a})`);
  g.addColorStop(1, 'rgba(8,6,9,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, GROUND - 2, CHUNK, depth + 2);
}

/* ---------- La caravana: estepa al anochecer ---------- */

function hills(w: number, h: number, seed: number, base: number, amp: number, lit: RGB, dark: RGB): HTMLCanvasElement {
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

function tent(ctx: Ctx, x: number, w: number, h: number, dye: string): void {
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

function wagon(ctx: Ctx, x: number, covered: boolean): void {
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

function deadTree(ctx: Ctx, x: number, h: number, seed: number): void {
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

function paintSteppe(density: number): Scene {
  const { width } = LEVELS.caravana;
  const sky = skyOf(DUSK_SKY);
  const far = hills(1700, 260, 3, 150, 130, [122, 74, 66], [62, 44, 54]);
  const near = hills(2900, 260, 9, 190, 150, [86, 54, 48], [36, 27, 34]);
  const tower = paintTower();
  const fires: Torch[] = [];
  // Lo que hay en cada sitio, según la escena que toca ahí.
  const props: { x: number; draw: (c: Ctx) => void }[] = [];
  const put = (x: number, draw: (c: Ctx) => void): void => { props.push({ x, draw }); };
  const rnd = seeded(88);
  for (const cx of [1080, 2960]) {
    put(cx - 260, (c) => tent(c, cx - 260, 200, 150, '#6a3a2a'));
    put(cx + 60, (c) => tent(c, cx + 60, 240, 178, '#54402e'));
    put(cx + 380, (c) => tent(c, cx + 380, 190, 140, '#5d2e2a'));
    fires.push({ x: cx - 12, y: GROUND - 6 }, { x: cx + 340, y: GROUND - 6 });
  }
  for (const [x, c] of [[560, true], [1760, false], [2060, true], [3560, false], [3830, true], [4330, false], [4640, true], [4900, false]] as const) put(x, (g) => wagon(g, x, c));
  for (const x of [180, 1560, 2420, 3380, 4180]) put(x, (c) => deadTree(c, x, 62 + rnd() * 26, x));
  fires.push({ x: 1720, y: GROUND - 6 }, { x: 4560, y: GROUND - 6 });
  const near2 = inChunks(width, density, (ctx, x0) => {
    for (const p of props) if (p.x > x0 - 340 && p.x < x0 + CHUNK + 120) p.draw(ctx);
    const g = ctx.createLinearGradient(0, GROUND, 0, VIEW_H);
    g.addColorStop(0, '#4b332c'); g.addColorStop(0.4, '#6a4634'); g.addColorStop(1, '#221818');
    ctx.fillStyle = g;
    ctx.fillRect(x0, GROUND, CHUNK, VIEW_H - GROUND);
    // Cada tramo se siembra igual que su vecino en los bordes para no dejar costuras.
    for (let i = Math.floor(x0 / 12) - 4; i < (x0 + CHUNK) / 12 + 4; i++) {
      const r = seeded(i * 6151 + 3);
      for (let n = 0; n < 5; n++) {
        const k = r();
        const y = GROUND + 4 + k * (VIEW_H - GROUND);
        ctx.strokeStyle = css(mix([44, 30, 28], [150, 98, 64], r() * (0.9 - k * 0.5)), 0.4);
        ctx.lineWidth = 1.5 + k * 5;
        ctx.beginPath(); ctx.moveTo(i * 12 + r() * 12, y); ctx.lineTo(i * 12 + 16 + r() * 34, y + (r() - 0.5) * 4); ctx.stroke();
      }
      if (r() < 0.3) {
        const k = r();
        const y = GROUND + 2 + k * 120;
        ctx.strokeStyle = css(mix([120, 84, 52], [40, 30, 26], k));
        ctx.lineWidth = 1.6 + k;
        for (let b = -3; b <= 3; b++) { ctx.beginPath(); ctx.moveTo(i * 12, y); ctx.quadraticCurveTo(i * 12 + b * 2, y - 8 - k * 8, i * 12 + b * 5 + 4, y - 12 - k * 12 - r() * 6); ctx.stroke(); }
      }
    }
    for (const y of [GROUND + 38, GROUND + 74]) { ctx.fillStyle = 'rgba(18,12,14,.4)'; ctx.fillRect(x0, y, CHUNK, 5); ctx.fillStyle = 'rgba(230,150,96,.14)'; ctx.fillRect(x0, y + 5, CHUNK, 2); }
    edge(ctx, x0, 20, 0.6);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 20 + p * 210, 0, 960, 430, 0, 0, VIEW_W, 430);
      ctx.drawImage(tower, 640 - p * 120, GROUND - 176, 62, 92);
      ctx.drawImage(far, p * 700, 0, 960, 260, 0, GROUND - 235, VIEW_W, 260);
      ctx.drawImage(near, p * 1900, 0, 960, 260, 0, GROUND - 215, VIEW_W, 260);
      near2(ctx, camX);
      drawFires(ctx, fires, camX, time, 'fire', 1.7);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#f0b070', 34, 26); vignette(ctx); },
  };
}

/* ---------- Bajo techo: mazmorras y torre ---------- */

function masonry(ctx: Ctx, x0: number, dark: RGB, light: RGB, seed: number): void {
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

const arch = (ctx: Ctx, x: number, w: number, top: number, bottom: number): void => {
  ctx.beginPath();
  ctx.moveTo(x, bottom); ctx.lineTo(x, top + w * 0.55);
  ctx.quadraticCurveTo(x + w * 0.04, top + w * 0.12, x + w / 2, top);
  ctx.quadraticCurveTo(x + w * 0.96, top + w * 0.12, x + w, top + w * 0.55);
  ctx.lineTo(x + w, bottom); ctx.closePath();
};

function pillar(ctx: Ctx, x: number, w: number, dark: string, light: string, rim: string): void {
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

/** Relieve de serpiente enroscada en la pared. */
function serpentRelief(ctx: Ctx, x: number, y: number, s: number, light: string): void {
  ctx.lineCap = 'round';
  for (const [o, col, w] of [[3, 'rgba(4,4,6,.75)', 17], [0, light, 13], [-2, 'rgba(230,240,190,.18)', 4]] as const) {
    ctx.strokeStyle = col; ctx.lineWidth = w * s;
    ctx.beginPath(); ctx.moveTo(x - 60 * s + o, y + 70 * s + o);
    ctx.bezierCurveTo(x + 90 * s + o, y + 74 * s + o, x + 70 * s + o, y + 6 * s + o, x + o, y + 14 * s + o);
    ctx.bezierCurveTo(x - 80 * s + o, y + 22 * s + o, x - 60 * s + o, y - 66 * s + o, x + 22 * s + o, y - 56 * s + o); ctx.stroke();
  }
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.ellipse(x + 34 * s, y - 54 * s, 21 * s, 12 * s, 0.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#d8f09a';
  ctx.beginPath(); ctx.arc(x + 38 * s, y - 58 * s, 3 * s, 0, 7); ctx.fill();
}

function chain(ctx: Ctx, x: number, len: number, hook: boolean): void {
  ctx.lineWidth = 2.6;
  for (let y = 0; y < len; y += 11) {
    ctx.strokeStyle = y % 22 ? '#0e0c10' : '#5d5550';
    ctx.beginPath(); ctx.ellipse(x, y + 6, y % 22 ? 1.6 : 4, 7, 0, 0, 7); ctx.stroke();
  }
  if (hook) { ctx.strokeStyle = '#6d625a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 7, len + 8, 9, 3.1, 7.4); ctx.stroke(); }
}

function paintDungeon(density: number): Scene {
  const { width } = LEVELS.mazmorras;
  const torches: Torch[] = [];
  const witch: Torch[] = [];
  for (let i = 0; i * 420 < width; i++) (i * 420 > 3900 ? witch : torches).push({ x: i * 420 + 34, y: 214 });
  const walls = inChunks(width, density, (ctx, x0) => {
    masonry(ctx, x0, [24, 22, 27], [70, 62, 60], 11);
    for (let i = Math.floor(x0 / 420) - 1; i * 420 < x0 + CHUNK + 60; i++) {
      const x = i * 420;
      const r = seeded(i * 97 + 7);
      const temple = x > 3700;
      // Celda, o nicho con serpiente ya cerca del templo.
      arch(ctx, x + 120, 220, 118, GROUND + 2);
      ctx.fillStyle = '#08070a'; ctx.fill();
      ctx.save(); ctx.clip();
      const g = ctx.createRadialGradient(x + 230, GROUND, 10, x + 230, GROUND, 220);
      g.addColorStop(0, temple ? 'rgba(80,130,60,.4)' : 'rgba(110,60,36,.35)'); g.addColorStop(1, 'rgba(8,7,10,0)');
      ctx.fillStyle = g; ctx.fillRect(x + 120, 100, 220, 300);
      if (temple) serpentRelief(ctx, x + 226, 258, 1.25, '#3f5636');
      else {
        // Paja y, a veces, quien no salió.
        ctx.strokeStyle = 'rgba(150,110,62,.5)'; ctx.lineWidth = 2;
        for (let n = 0; n < 40; n++) { const sx = x + 130 + r() * 200; const sy = GROUND - 2 - r() * 14; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 14 - r() * 28, sy - 6 + r() * 8); ctx.stroke(); }
        if (r() < 0.5) { ctx.fillStyle = '#8a846c'; ctx.beginPath(); ctx.arc(x + 200, GROUND - 18, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#0c0a0b'; ctx.beginPath(); ctx.arc(x + 204, GROUND - 19, 3, 0, 7); ctx.arc(x + 196, GROUND - 19, 3, 0, 7); ctx.fill(); }
      }
      ctx.restore();
      ctx.strokeStyle = temple ? '#5b6e44' : '#5a4a42'; ctx.lineWidth = 8; arch(ctx, x + 120, 220, 118, GROUND + 2); ctx.stroke();
      if (!temple) {
        const open = r() < 0.3;
        ctx.save(); arch(ctx, x + 120, 220, 118, GROUND + 2); ctx.clip();
        for (let b = 0; b < 8; b++) { const bx = x + 134 + b * 27; if (open && b > 2 && b < 6) continue; ctx.fillStyle = '#17141a'; ctx.fillRect(bx, 110, 7, 290); ctx.fillStyle = 'rgba(224,150,96,.5)'; ctx.fillRect(bx, 110, 1.8, 290); }
        for (const by of [210, 310]) { ctx.fillStyle = '#17141a'; ctx.fillRect(x + 120, by, open ? 82 : 220, 8); }
        ctx.restore();
      }
      pillar(ctx, x + 8, 54, '#17151b', temple ? '#46503c' : '#54453f', temple ? 'rgba(170,220,130,.5)' : 'rgba(236,156,96,.55)');
      ctx.fillStyle = '#1c1214'; ctx.fillRect(x + 31, 222, 6, 34); ctx.fillRect(x + 25, 218, 18, 7);
      if (r() < 0.7) chain(ctx, x + 88 + r() * 16, 70 + r() * 90, r() < 0.5);
      if (r() < 0.5) chain(ctx, x + 372, 50 + r() * 70, false);
    }
    const shade = ctx.createLinearGradient(0, 0, 0, 210);
    shade.addColorStop(0, 'rgba(6,5,8,.95)'); shade.addColorStop(1, 'rgba(6,5,8,0)');
    ctx.fillStyle = shade; ctx.fillRect(x0, 0, CHUNK, 210);
    slabs(ctx, x0, [22, 20, 25], [84, 70, 64], 64, 'rgba(232,160,104,.2)');
    edge(ctx, x0, 30);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      walls(ctx, camX);
      drawFires(ctx, torches, camX, time, 'fire', 1.25);
      drawFires(ctx, witch, camX, time, 'witch', 1.35);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#cfc0a4', 26, -9); vignette(ctx); },
  };
}

function paintTowerHall(density: number): Scene {
  const { width } = LEVELS.torre;
  const sky = skyOf(STORM_SKY);
  const city = paintCity();
  const braziers: Torch[] = [];
  const STEP = 520;
  for (let i = 0; i * STEP < width; i++) braziers.push({ x: i * STEP + 96, y: GROUND - 74 });
  const walls = inChunks(width, density, (ctx, x0) => {
    masonry(ctx, x0, [22, 24, 30], [64, 66, 72], 29);
    for (let i = Math.floor(x0 / STEP) - 1; i * STEP < x0 + CHUNK + 60; i++) {
      const x = i * STEP;
      const shrine = i % 3 === 1;
      if (shrine) {
        arch(ctx, x + 190, 240, 92, GROUND + 2);
        ctx.fillStyle = '#0b0d10'; ctx.fill();
        ctx.save(); ctx.clip();
        const g = ctx.createRadialGradient(x + 310, 260, 10, x + 310, 260, 180);
        g.addColorStop(0, 'rgba(110,190,90,.38)'); g.addColorStop(1, 'rgba(10,14,12,0)');
        ctx.fillStyle = g; ctx.fillRect(x + 190, 80, 240, 320);
        serpentRelief(ctx, x + 304, 250, 1.6, '#4a6440');
        ctx.restore();
      } else {
        // Ventanal: se recorta para ver la tormenta detrás.
        arch(ctx, x + 180, 260, 74, 318);
        ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fill(); ctx.restore();
        ctx.fillStyle = '#14141a';
        for (const o of [80, 172]) ctx.fillRect(x + 180 + o, 74, 8, 246);
        ctx.fillRect(x + 180, 196, 260, 7);
        ctx.fillStyle = '#2a2a32'; ctx.fillRect(x + 164, 316, 292, 16);
        ctx.fillStyle = 'rgba(236,166,110,.5)'; ctx.fillRect(x + 164, 316, 292, 2.5);
      }
      ctx.strokeStyle = '#4a4a50'; ctx.lineWidth = 9;
      if (shrine) arch(ctx, x + 190, 240, 92, GROUND + 2); else arch(ctx, x + 180, 260, 74, 318);
      ctx.stroke();
      pillar(ctx, x + 20, 60, '#14151b', '#4b4f54', 'rgba(170,226,140,.5)');
      // Colgadura.
      ctx.fillStyle = '#26402c';
      ctx.beginPath(); ctx.moveTo(x + 474, 40); ctx.lineTo(x + 516, 40); ctx.lineTo(x + 516, 236); ctx.lineTo(x + 495, 214); ctx.lineTo(x + 474, 240); ctx.fill();
      ctx.fillStyle = 'rgba(6,8,8,.45)'; ctx.fillRect(x + 500, 40, 16, 180);
      ctx.strokeStyle = '#a7b46a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 488, 150); ctx.bezierCurveTo(x + 508, 140, x + 482, 118, x + 500, 104); ctx.stroke();
      // Brasero.
      ctx.fillStyle = '#15131a';
      ctx.beginPath(); ctx.moveTo(x + 72, GROUND - 72); ctx.lineTo(x + 120, GROUND - 72); ctx.lineTo(x + 108, GROUND - 52); ctx.lineTo(x + 84, GROUND - 52); ctx.fill();
      ctx.fillRect(x + 92, GROUND - 54, 8, 52); ctx.fillRect(x + 80, GROUND - 6, 32, 8);
      ctx.fillStyle = 'rgba(180,236,140,.6)'; ctx.fillRect(x + 72, GROUND - 73, 48, 2.5);
    }
    const shade = ctx.createLinearGradient(0, 0, 0, 150);
    shade.addColorStop(0, 'rgba(6,6,9,.95)'); shade.addColorStop(1, 'rgba(6,6,9,0)');
    ctx.fillStyle = shade; ctx.fillRect(x0, 0, CHUNK, 150);
    slabs(ctx, x0, [22, 26, 28], [78, 84, 78], 84, 'rgba(176,230,140,.2)');
    // Alfombra gastada por el centro de la sala.
    ctx.fillStyle = 'rgba(62,22,24,.72)'; ctx.fillRect(x0, GROUND + 44, CHUNK, 54);
    ctx.fillStyle = 'rgba(190,150,84,.45)'; ctx.fillRect(x0, GROUND + 47, CHUNK, 2.5); ctx.fillRect(x0, GROUND + 92, CHUNK, 3);
    edge(ctx, x0, 30);
  });
  return {
    stormy: true,
    draw(ctx, camX, time, flash) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 20 + p * 210, 0, 960, 430, 0, 0, VIEW_W, 430);
      if (flash > 0) { ctx.fillStyle = `rgba(206,216,232,${flash * 0.42})`; ctx.fillRect(0, 0, VIEW_W, 430); }
      ctx.drawImage(city, 200 + camX * 0.2, 0, 960, 260, 0, 236, VIEW_W, 260);
      rain(ctx, camX, time);
      walls(ctx, camX);
      drawFires(ctx, braziers, camX, time, 'witch', 1.5);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#b8f090', 30, 20); vignette(ctx); },
  };
}

export function paintLevel(id: LevelId, density: number): Scene {
  switch (id) {
    case 'callejon': return paintAlley(density);
    case 'caravana': return paintSteppe(density);
    case 'mazmorras': return paintDungeon(density);
    case 'torre': return paintTowerHall(density);
  }
}
