import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { css, makeCanvas, mix, seeded, strokes, type RGB } from './paint';
import { CHUNK, drawFires, GROUND, motes, rain, skyOf, STORM_SKY, VIEW_H, vignette, type Scene, type SkyLook, type Torch } from './scene';
import { arch, deadTree, edge, hills, inChunks, masonry, pillar, slabs, tent, wagon } from './themes';

type Ctx = CanvasRenderingContext2D;

const HARVEST_SKY: SkyLook = {
  night: [58, 60, 74], storm: [138, 112, 98], bone: [255, 226, 162], ember: [238, 158, 78], horizon: [190, 104, 58], seed: 71,
};
const RIVER_SKY: SkyLook = {
  night: [50, 62, 72], storm: [112, 118, 118], bone: [238, 220, 184], ember: [198, 140, 98], horizon: [140, 104, 88], seed: 23,
};

/** Tierra pisada con hierba; cada mata se siembra por su sitio, así que los tramos casan. */
function earth(ctx: Ctx, x0: number, x1: number, back: string, mid: string, front: string, straw: RGB, grass: RGB): void {
  const g = ctx.createLinearGradient(0, GROUND, 0, VIEW_H);
  g.addColorStop(0, back); g.addColorStop(0.4, mid); g.addColorStop(1, front);
  ctx.save();
  ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, VIEW_H); ctx.clip();
  ctx.fillStyle = g;
  ctx.fillRect(x0, GROUND, x1 - x0, VIEW_H - GROUND);
  for (let i = Math.floor(x0 / 12) - 4; i < x1 / 12 + 4; i++) {
    const r = seeded(i * 6151 + 3);
    for (let n = 0; n < 5; n++) {
      const k = r();
      const y = GROUND + 4 + k * (VIEW_H - GROUND);
      ctx.strokeStyle = css(mix([44, 32, 28], straw, r() * (0.9 - k * 0.5)), 0.4);
      ctx.lineWidth = 1.5 + k * 5;
      ctx.beginPath(); ctx.moveTo(i * 12 + r() * 12, y); ctx.lineTo(i * 12 + 16 + r() * 34, y + (r() - 0.5) * 4); ctx.stroke();
    }
    if (r() < 0.34) {
      const k = r();
      const y = GROUND + 2 + k * 124;
      ctx.strokeStyle = css(mix(grass, [36, 30, 26], k));
      ctx.lineWidth = 1.6 + k;
      for (let b = -3; b <= 3; b++) { ctx.beginPath(); ctx.moveTo(i * 12, y); ctx.quadraticCurveTo(i * 12 + b * 2, y - 8 - k * 8, i * 12 + b * 5 + 4, y - 12 - k * 12 - r() * 6); ctx.stroke(); }
    }
  }
  ctx.restore();
}

interface Prop { x: number; w: number; draw: (c: Ctx) => void }
const place = (ctx: Ctx, x0: number, props: readonly Prop[]): void => {
  for (const p of props) if (p.x + p.w + 40 > x0 && p.x - 40 < x0 + CHUNK) p.draw(ctx);
};

/* ---------- La aldea: cosecha y tejados de paja ---------- */

function hut(ctx: Ctx, x: number, w: number, h: number, lit: boolean): void {
  const y = GROUND + 6;
  const rnd = seeded(x | 0);
  ctx.fillStyle = '#6b4c36'; ctx.fillRect(x, y - h, w, h);
  strokes(ctx, rnd, x, y - h, w, h, [[134, 98, 66], [78, 54, 42], [104, 74, 52]], Math.round(w * 1.1), 0.4, 0.2);
  ctx.fillStyle = '#2b1d19';
  for (const o of [0, 0.34, 0.68, 1]) ctx.fillRect(x + (w - 8) * o, y - h, 8, h);
  ctx.fillRect(x, y - h * 0.55, w, 6);
  const shade = ctx.createLinearGradient(x, 0, x + w, 0);
  shade.addColorStop(0, 'rgba(14,9,12,.6)'); shade.addColorStop(0.7, 'rgba(14,9,12,0)');
  ctx.fillStyle = shade; ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = '#120c0c'; ctx.fillRect(x + w * 0.42, y - h * 0.8, w * 0.2, h * 0.8);
  ctx.fillStyle = lit ? '#ffc772' : '#17100f'; ctx.fillRect(x + w * 0.75, y - h * 0.82, w * 0.12, h * 0.2);
  const roof = new Path2D();
  roof.moveTo(x - 26, y - h + 20); roof.quadraticCurveTo(x + w * 0.2, y - h * 1.2, x + w * 0.36, y - h * 1.95);
  roof.lineTo(x + w * 0.64, y - h * 1.95); roof.quadraticCurveTo(x + w * 0.8, y - h * 1.2, x + w + 26, y - h + 20); roof.closePath();
  ctx.fillStyle = '#8c6838'; ctx.fill(roof);
  ctx.save(); ctx.clip(roof);
  strokes(ctx, rnd, x - 30, y - h * 2, w + 60, h * 1.2, [[196, 148, 82], [96, 68, 42], [148, 108, 60]], Math.round(w * 1.8), 0.55, 1.35);
  ctx.fillStyle = shade; ctx.fillRect(x - 30, y - h * 2, w, h * 1.3);
  ctx.restore();
}

function fence(ctx: Ctx, x: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const h = 40 + ((i * 7) % 5) * 3;
    ctx.fillStyle = '#2c1e19'; ctx.fillRect(x + i * 34, GROUND + 6 - h, 7, h);
    ctx.fillStyle = 'rgba(248,190,116,.5)'; ctx.fillRect(x + i * 34 + 5, GROUND + 6 - h, 2, h);
  }
  ctx.strokeStyle = '#38271f'; ctx.lineWidth = 5;
  for (const o of [-14, -30]) { ctx.beginPath(); ctx.moveTo(x - 6, GROUND + 4 + o); ctx.lineTo(x + n * 34 - 20, GROUND + 6 + o); ctx.stroke(); }
}

function wheat(ctx: Ctx, x: number, w: number): void {
  const r = seeded(x + 5);
  for (let i = 0; i < w / 2.6; i++) {
    const px = x + r() * w;
    const h = 34 + r() * 26;
    ctx.strokeStyle = css(mix([112, 78, 40], [236, 184, 98], r()), 0.9);
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, GROUND + 6); ctx.quadraticCurveTo(px, GROUND - h * 0.6, px + 6, GROUND - h); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px + 5, GROUND - h + 8); ctx.lineTo(px + 7, GROUND - h - 3); ctx.stroke();
  }
}

export function paintVillage(density: number): Scene {
  const { width } = LEVELS.aldea;
  const sky = skyOf(HARVEST_SKY);
  const far = hills(1500, 260, 14, 150, 120, [178, 124, 84], [104, 78, 66]);
  const near = hills(2300, 260, 6, 196, 120, [140, 104, 60], [70, 54, 46]);
  const props: Prop[] = [];
  const put = (x: number, w: number, draw: (c: Ctx) => void): void => { props.push({ x, w, draw }); };
  for (const x of [120, 640, 1380, 1920]) put(x, 380, (c) => wheat(c, x, 380));
  for (const [x, n] of [[60, 8], [980, 6], [2180, 7], [3000, 9]] as const) put(x, n * 34, (c) => fence(c, x, n));
  for (const [x, w, h] of [[1130, 190, 96], [1560, 230, 108], [2000, 180, 90], [2350, 200, 100], [3010, 220, 104]] as const) put(x, w, (c) => hut(c, x, w, h, x % 20 === 0));
  put(470, 120, (c) => deadTree(c, 520, 84, 5));
  put(1810, 206, (c) => wagon(c, 1810, false));
  const ground = inChunks(width, density, (ctx, x0) => {
    place(ctx, x0, props);
    earth(ctx, x0, x0 + CHUNK, '#6a4a34', '#86603f', '#2c1f1a', [198, 146, 84], [140, 112, 58]);
    edge(ctx, x0, 18, 0.5);
  });
  const fires: Torch[] = [{ x: 1500, y: GROUND - 4 }, { x: 2280, y: GROUND - 4 }];
  return {
    stormy: false,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 20 + p * 210, 0, 960, 430, 0, 0, VIEW_W, 430);
      ctx.drawImage(far, p * 420, 0, 960, 260, 0, GROUND - 235, VIEW_W, 260);
      ctx.drawImage(near, p * 1200, 0, 960, 260, 0, GROUND - 220, VIEW_W, 260);
      ground(ctx, camX);
      drawFires(ctx, fires, camX, time, 'fire', 1.2);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#ffd890', 36, 12); vignette(ctx); },
  };
}

/* ---------- El puente ---------- */

const DECK: readonly [number, number] = [1260, 3140];
const SPLAY = 90;

export function paintBridge(density: number): Scene {
  const { width } = LEVELS.puente;
  const sky = skyOf(RIVER_SKY);
  const far = hills(1700, 300, 31, 170, 190, [128, 124, 118], [84, 88, 92]);
  const near = hills(2600, 260, 18, 176, 150, [98, 88, 76], [52, 54, 58]);
  const props: Prop[] = [];
  const put = (x: number, w: number, draw: (c: Ctx) => void): void => { props.push({ x, w, draw }); };
  for (const [x, w, h, dye] of [[90, 210, 150, '#2f4660'], [430, 230, 168, '#3a5270'], [820, 190, 140, '#2f4660'], [3420, 220, 160, '#6a4428'], [3760, 240, 172, '#7a4d2a'], [4060, 190, 142, '#5c3a26']] as const) put(x, w, (c) => tent(c, x, w, h, dye));
  for (const x of [380, 1090, 3340, 4010]) put(x, 90, (c) => deadTree(c, x, 70, x));
  const ground = inChunks(width, density, (ctx, x0) => {
    place(ctx, x0, props);
    const [a, b] = DECK;
    if (x0 < a) earth(ctx, x0, Math.min(a + 6, x0 + CHUNK), '#4a4438', '#665a46', '#231f1d', [150, 128, 96], [104, 108, 66]);
    if (x0 + CHUNK > b) earth(ctx, Math.max(b - 6, x0), x0 + CHUNK, '#4a4438', '#665a46', '#231f1d', [150, 128, 96], [104, 108, 66]);
    const l = Math.max(a - SPLAY, x0);
    const r = Math.min(b + SPLAY, x0 + CHUNK);
    if (r > l) {
      // El tablero se abre hacia quien mira, como todo lo que está en perspectiva.
      ctx.save(); ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(b, 0); ctx.lineTo(b, GROUND); ctx.lineTo(b + SPLAY, VIEW_H); ctx.lineTo(a - SPLAY, VIEW_H); ctx.lineTo(a, GROUND); ctx.clip();
      slabs(ctx, x0, [50, 48, 50], [142, 128, 112], 74, 'rgba(255,226,184,.22)');
      // Pretil del fondo, con mellas de otras guerras.
      for (let i = Math.floor(l / 58) - 1; i * 58 < r + 58; i++) {
        const q = seeded(i * 911 + 4);
        const x = i * 58;
        const h = q() < 0.14 ? 16 : 40 + q() * 5;
        ctx.fillStyle = css(mix([62, 58, 58], [128, 114, 100], q())); ctx.fillRect(x, GROUND + 2 - h, 57, h);
        ctx.fillStyle = 'rgba(255,220,176,.4)'; ctx.fillRect(x, GROUND + 2 - h, 57, 3);
        ctx.fillStyle = 'rgba(14,12,14,.5)'; ctx.fillRect(x, GROUND - h * 0.45, 57, 2);
      }
      ctx.restore();
    }
    for (const x of [a, 1880, 2500, b]) {
      if (x + 60 < x0 || x - 60 > x0 + CHUNK) continue;
      const g = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
      g.addColorStop(0, '#2c2a2e'); g.addColorStop(0.7, '#8a7a6a'); g.addColorStop(1, '#4a4342');
      ctx.fillStyle = g; ctx.fillRect(x - 40, GROUND - 168, 80, 176); ctx.fillRect(x - 50, GROUND - 180, 100, 20);
      ctx.fillStyle = 'rgba(12,10,12,.4)'; for (let y = 22; y < 170; y += 26) ctx.fillRect(x - 40, GROUND - y, 80, 2);
      const north = x <= 1880;
      ctx.fillStyle = north ? '#2f4d70' : '#8a4a20';
      ctx.beginPath(); ctx.moveTo(x - 20, GROUND - 158); ctx.lineTo(x + 20, GROUND - 158); ctx.lineTo(x + 20, GROUND - 62); ctx.lineTo(x, GROUND - 78); ctx.lineTo(x - 20, GROUND - 62); ctx.fill();
      ctx.strokeStyle = '#e2c48c'; ctx.lineWidth = 3; ctx.beginPath();
      if (north) { ctx.arc(x, GROUND - 118, 11, 0, 7); } else { ctx.moveTo(x - 11, GROUND - 106); ctx.lineTo(x + 11, GROUND - 132); ctx.moveTo(x + 11, GROUND - 106); ctx.lineTo(x - 11, GROUND - 132); }
      ctx.stroke();
    }
    edge(ctx, x0, 22, 0.6);
  });
  const [river, rctx] = makeCanvas(1400, 90);
  const g = rctx.createLinearGradient(0, 0, 0, 90);
  g.addColorStop(0, '#a89c8a'); g.addColorStop(0.4, '#5f6a70'); g.addColorStop(1, '#343d45');
  rctx.fillStyle = g; rctx.fillRect(0, 0, 1400, 90);
  strokes(rctx, seeded(77), 0, 0, 1400, 90, [[222, 206, 178], [70, 84, 92], [150, 146, 134]], 900, 0.35, 0);
  const fires: Torch[] = [{ x: 350, y: GROUND - 6 }, { x: 760, y: GROUND - 6 }, { x: 3690, y: GROUND - 6 }];
  return {
    stormy: false,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 20 + p * 210, 0, 960, 430, 0, 0, VIEW_W, 430);
      ctx.drawImage(far, p * 600, 0, 960, 300, 0, GROUND - 300, VIEW_W, 300);
      ctx.drawImage(near, p * 1500, 0, 960, 260, 0, GROUND - 236, VIEW_W, 260);
      // El río solo asoma donde el suelo se vuelve puente.
      const l = Math.max(0, DECK[0] - camX);
      const r = Math.min(VIEW_W, DECK[1] - camX);
      if (r > l) ctx.drawImage(river, 100 + Math.sin(time * 0.3) * 20 + l * 0.3, 0, r - l, 90, l, GROUND - 82, r - l, 90);
      ground(ctx, camX);
      drawFires(ctx, fires, camX, time, 'fire', 1.4);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#e6dcc8', 22, -6); vignette(ctx); },
  };
}

/* ---------- El foso ---------- */

export function paintPit(density: number): Scene {
  const sky = skyOf(STORM_SKY);
  const torches: Torch[] = [70, 330, 630, 890].map((x) => ({ x, y: 214 }));
  // Público en dos filas, para mecerlas a destiempo.
  const rows = [0, 1].map((row) => {
    const [c, ctx] = makeCanvas(1000, 120);
    const r = seeded(40 + row);
    for (let x = -10; x < 1010; x += 25 + r() * 9) {
      const y = 44 + r() * 14;
      const lit = css(mix([60, 38, 34], [150, 88, 54], r() * (row ? 1 : 0.5)));
      ctx.fillStyle = lit; ctx.beginPath(); ctx.arc(x + 2, y - 1, 10, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 2, y + 34, 17, 26, 0, 0, 7); ctx.fill();
      ctx.fillStyle = row ? '#1d1417' : '#130e12'; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y + 36, 17, 27, 0, 0, 7); ctx.fill();
      if (r() < 0.2) { ctx.strokeStyle = '#1d1417'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 8, y + 22); ctx.lineTo(x + 16, y - 18); ctx.stroke(); }
    }
    return c;
  });
  const ground = inChunks(LEVELS.foso.width, density, (ctx, x0) => {
    // Empalizada.
    for (let i = Math.floor(x0 / 30) - 1; i * 30 < x0 + CHUNK; i++) {
      const q = seeded(i * 313 + 9);
      const x = i * 30;
      const top = 196 + q() * 16;
      const g = ctx.createLinearGradient(x, 0, x + 30, 0);
      g.addColorStop(0, '#1c1415'); g.addColorStop(0.65, css(mix([82, 54, 40], [112, 74, 50], q()))); g.addColorStop(1, '#241918');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, GROUND + 6); ctx.lineTo(x, top + 18); ctx.lineTo(x + 15, top); ctx.lineTo(x + 29, top + 18); ctx.lineTo(x + 29, GROUND + 6); ctx.fill();
      strokes(ctx, q, x + 2, top + 20, 26, GROUND - top - 20, [[60, 40, 32], [128, 86, 56]], 12, 0.35, 1.57);
      if (q() < 0.2) { ctx.fillStyle = 'rgba(96,20,16,.4)'; ctx.beginPath(); ctx.ellipse(x + 14, 330 + q() * 30, 9, 20, 0, 0, 7); ctx.fill(); }
    }
    for (const y of [250, 344]) { ctx.fillStyle = '#1a1214'; ctx.fillRect(x0, y, CHUNK, 11); ctx.fillStyle = 'rgba(238,156,90,.4)'; ctx.fillRect(x0, y, CHUNK, 2); }
    // La reja por la que salen las fieras.
    if (x0 === 0) {
      arch(ctx, 400, 160, 232, GROUND + 4); ctx.fillStyle = '#070508'; ctx.fill();
      ctx.save(); ctx.clip(); for (let x = 410; x < 560; x += 22) { ctx.fillStyle = '#2b262b'; ctx.fillRect(x, 220, 8, 190); ctx.fillStyle = 'rgba(240,160,96,.5)'; ctx.fillRect(x + 6, 220, 2, 190); } ctx.fillStyle = '#2b262b'; ctx.fillRect(400, 300, 160, 9); ctx.restore();
      ctx.strokeStyle = '#3a2820'; ctx.lineWidth = 13; arch(ctx, 400, 160, 232, GROUND + 4); ctx.stroke();
      for (const { x } of torches) { ctx.fillStyle = '#150e10'; ctx.fillRect(x - 4, 216, 8, 60); }
    }
    earth(ctx, x0, x0 + CHUNK, '#54392a', '#8a6240', '#2a1b17', [206, 150, 94], [92, 62, 42]);
    for (const [x, y, w] of [[250, 440, 46], [610, 478, 62], [800, 424, 34]] as const) { ctx.fillStyle = 'rgba(70,14,12,.35)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.2, 0, 0, 7); ctx.fill(); }
    edge(ctx, x0, 30, 0.8);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      ctx.drawImage(sky, 90, 0, 960, 430, 0, 0, VIEW_W, 430);
      for (const [i, c] of rows.entries()) ctx.drawImage(c, -20 + Math.sin(time * 1.3 + i * 2) * 5, 112 + i * 34 + Math.abs(Math.sin(time * 4 + i)) * 4);
      ground(ctx, camX);
      drawFires(ctx, torches, camX, time, 'fire', 1.5);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#ffb060', 34, 30); vignette(ctx); },
  };
}

/* ---------- La fortaleza ---------- */

const GATE_X = 2750;

/** Silueta de la fortaleza vista desde el campo. */
function keep(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(700, 340);
  const block = (x: number, w: number, top: number): void => {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#1c1b22'); g.addColorStop(0.75, '#4c4344'); g.addColorStop(1, '#8a5a42');
    ctx.fillStyle = g; ctx.fillRect(x, top, w, 340 - top);
    ctx.fillStyle = '#2a262c';
    for (let i = 0; i < w; i += 18) ctx.fillRect(x + i, top - 12, 11, 14);
  };
  block(0, 700, 220); block(60, 84, 120); block(230, 200, 70); block(290, 74, 10); block(520, 96, 140);
  strokes(ctx, seeded(12), 0, 60, 700, 280, [[84, 68, 64], [34, 31, 38], [58, 48, 50]], 600, 0.22, 1.5);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffb45c';
  for (const [x, y] of [[98, 160], [262, 120], [320, 60], [330, 130], [392, 116], [562, 180], [300, 240], [470, 262]] as const) ctx.fillRect(x, y, 5, 13);
  return c;
}

function banner(ctx: Ctx, x: number, top: number): void {
  ctx.fillStyle = '#5f1614';
  ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 62, top); ctx.lineTo(x + 62, top + 176); ctx.lineTo(x + 31, top + 150); ctx.lineTo(x, top + 176); ctx.fill();
  ctx.fillStyle = 'rgba(8,5,8,.4)'; ctx.fillRect(x, top, 18, 164);
  // Cabeza de lobo de la Compañía.
  ctx.fillStyle = '#c9b796';
  ctx.beginPath(); ctx.moveTo(x + 14, top + 44); ctx.lineTo(x + 20, top + 62); ctx.lineTo(x + 42, top + 62); ctx.lineTo(x + 48, top + 44); ctx.lineTo(x + 50, top + 76); ctx.lineTo(x + 31, top + 104); ctx.lineTo(x + 12, top + 76); ctx.fill();
  ctx.fillStyle = '#5f1614'; ctx.fillRect(x + 21, top + 72, 6, 4); ctx.fillRect(x + 36, top + 72, 6, 4);
}

export function paintFortress(density: number): Scene {
  const { width } = LEVELS.fortaleza;
  const sky = skyOf(STORM_SKY);
  const far = hills(1500, 260, 44, 170, 130, [92, 62, 56], [42, 36, 44]);
  const castle = keep();
  const fires: Torch[] = [];
  const props: Prop[] = [];
  const put = (x: number, w: number, draw: (c: Ctx) => void): void => { props.push({ x, w, draw }); };
  for (const [x, w, h] of [[120, 210, 150], [560, 230, 166], [1240, 200, 148]] as const) { put(x, w, (c) => tent(c, x, w, h, '#4a2a26')); fires.push({ x: x + w + 40, y: GROUND - 6 }); }
  put(880, 206, (c) => wagon(c, 880, false));
  put(1700, 206, (c) => wagon(c, 1700, true));
  for (const x of [470, 1130, 2060]) put(x, 90, (c) => deadTree(c, x, 66, x));
  // Estacas delante de la muralla.
  for (const x of [1560, 2010, 2260]) put(x, 150, (c) => { for (let i = 0; i < 5; i++) { c.strokeStyle = i % 2 ? '#3c2a22' : '#241a18'; c.lineWidth = 9; c.beginPath(); c.moveTo(x + i * 28, GROUND + 6); c.lineTo(x + i * 28 + 34, GROUND - 58); c.stroke(); } });
  for (let x = GATE_X + 330; x < width; x += 460) fires.push({ x, y: 214 });
  const ground = inChunks(width, density, (ctx, x0) => {
    place(ctx, x0, props);
    const inside = GATE_X - 18;
    if (x0 < GATE_X + 90) earth(ctx, x0, Math.min(GATE_X + 90, x0 + CHUNK), '#3c2e2b', '#58423a', '#1c1517', [128, 88, 66], [70, 58, 44]);
    if (inside < x0 + CHUNK) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(inside, 0); ctx.lineTo(inside, GROUND); ctx.lineTo(inside + 84, VIEW_H); ctx.lineTo(x0 + CHUNK, VIEW_H); ctx.lineTo(x0 + CHUNK, 0); ctx.clip();
      masonry(ctx, x0, [26, 24, 30], [82, 70, 66], 53);
      for (let i = -1; i < 6; i++) {
        const x = GATE_X + 100 + i * 460;
        if (x > x0 + CHUNK + 40 || x + 460 < x0) continue;
        if (i % 2) { arch(ctx, x + 40, 150, 170, GROUND + 2); ctx.fillStyle = '#0b090c'; ctx.fill(); ctx.strokeStyle = '#514540'; ctx.lineWidth = 9; ctx.stroke(); } else banner(ctx, x + 84, 96);
        pillar(ctx, x + 204, 52, '#18161c', '#58493f', 'rgba(240,160,100,.5)');
        banner(ctx, x + 330, 96);
      }
      // Adarve.
      ctx.fillStyle = '#1b181e'; ctx.fillRect(x0, 44, CHUNK, 20); ctx.fillStyle = 'rgba(236,156,96,.3)'; ctx.fillRect(x0, 44, CHUNK, 2.5);
      const shade = ctx.createLinearGradient(0, 0, 0, 160); shade.addColorStop(0, 'rgba(6,5,8,.9)'); shade.addColorStop(1, 'rgba(6,5,8,0)');
      ctx.fillStyle = shade; ctx.fillRect(x0, 0, CHUNK, 160);
      slabs(ctx, x0, [28, 25, 29], [98, 80, 72], 78, 'rgba(240,170,112,.2)');
      ctx.restore();
    }
    edge(ctx, x0, 26, 0.75);
  });
  return {
    stormy: true,
    draw(ctx, camX, time, flash) {
      const p = Math.min(1, camX / (width - VIEW_W));
      if (camX < GATE_X) {
        ctx.drawImage(sky, 20 + p * 210, 0, 960, 430, 0, 0, VIEW_W, 430);
        if (flash > 0) { ctx.fillStyle = `rgba(206,216,232,${flash * 0.42})`; ctx.fillRect(0, 0, VIEW_W, 430); }
        const s = 0.55 + Math.min(1, camX / 1800) * 0.35;
        ctx.drawImage(castle, 700 - camX * 0.12 - 200 * s, GROUND - 60 - 330 * s, 700 * s, 340 * s);
        ctx.drawImage(far, p * 540, 0, 960, 260, 0, GROUND - 215, VIEW_W, 260);
      }
      ground(ctx, camX);
      drawFires(ctx, fires, camX, time, 'fire', 1.5);
    },
    front(ctx, camX, time) { rain(ctx, camX, time); vignette(ctx); },
  };
}
