import { VIEW_W } from '../sim/world';
import { css, fbm, makeCanvas, mix, seeded, strokes, type RGB } from './paint';
import { drawFires, paintCity, paintTower, rain, skyOf, STORM_SKY, VIEW_H, vignette, type SkyLook, type Torch } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Una loma pintada de lado a lado. */
function ridge(ctx: Ctx, base: number, amp: number, seed: number, lit: RGB, dark: RGB, density: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 5) ctx.lineTo(x, base - (fbm(x * 0.0055 + seed, seed, 4) - 0.45) * amp);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, base - amp * 0.4, 0, base + amp * 1.4);
  g.addColorStop(0, css(lit));
  g.addColorStop(1, css(dark));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  strokes(ctx, seeded(seed * 31), 0, base - amp, VIEW_W, VIEW_H - base + amp, [lit, dark, mix(lit, dark, 0.6)], density, 0.34, 0.12);
  ctx.restore();
}

function road(ctx: Ctx, pts: readonly (readonly [number, number, number])[]): void {
  for (const [grow, col] of [[4, 'rgba(20,14,16,.6)'], [0, '#84583e'], [-3, 'rgba(214,150,96,.35)']] as const) {
    ctx.fillStyle = col;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0, w0] = pts[i - 1]!;
      const [x1, y1, w1] = pts[i]!;
      const n = 90;
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const e = t * t * (3 - 2 * t);
        const w = Math.max(1, w0 + (w1 - w0) * t + grow);
        ctx.beginPath(); ctx.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * e, w, w * 0.36, 0, 0, 7); ctx.fill();
      }
    }
  }
}

function camp(ctx: Ctx, x: number, y: number): void {
  for (const [dx, w, h, c] of [[-46, 44, 34, '#5c3428'], [4, 54, 42, '#6e4732'], [54, 40, 30, '#4c2c28']] as const) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x + dx - w / 2, y); ctx.lineTo(x + dx, y - h); ctx.lineTo(x + dx + w / 2, y); ctx.fill();
    ctx.fillStyle = 'rgba(248,176,104,.4)';
    ctx.beginPath(); ctx.moveTo(x + dx, y - h); ctx.lineTo(x + dx + w / 2, y); ctx.lineTo(x + dx + w / 2 - 7, y); ctx.lineTo(x + dx - 2, y - h + 5); ctx.fill();
    ctx.fillStyle = '#120b0d';
    ctx.beginPath(); ctx.moveTo(x + dx, y - h * 0.55); ctx.lineTo(x + dx + 6, y); ctx.lineTo(x + dx - 6, y); ctx.fill();
  }
}

/** Boca del templo en la roca: la entrada a las mazmorras. */
function temple(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = '#171419';
  ctx.beginPath(); ctx.moveTo(x - 104, y + 40); ctx.quadraticCurveTo(x - 88, y - 64, x - 34, y - 84); ctx.lineTo(x + 40, y - 88); ctx.quadraticCurveTo(x + 98, y - 60, x + 112, y + 40); ctx.fill();
  ctx.save(); ctx.clip();
  strokes(ctx, seeded(61), x - 110, y - 92, 224, 136, [[58, 48, 48], [30, 26, 31], [88, 62, 52]], 220, 0.5, 1.1);
  ctx.restore();
  const g = ctx.createRadialGradient(x, y - 8, 4, x, y - 8, 74);
  g.addColorStop(0, 'rgba(150,232,110,.6)'); g.addColorStop(1, 'rgba(80,160,70,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 80, y - 82, 160, 130);
  ctx.fillStyle = '#0a0b0a';
  ctx.beginPath(); ctx.moveTo(x - 24, y + 24); ctx.lineTo(x - 20, y - 26); ctx.quadraticCurveTo(x, y - 48, x + 20, y - 26); ctx.lineTo(x + 24, y + 24); ctx.fill();
  ctx.fillStyle = 'rgba(160,240,120,.5)';
  ctx.beginPath(); ctx.moveTo(x - 13, y + 24); ctx.lineTo(x - 10, y - 14); ctx.quadraticCurveTo(x, y - 26, x + 10, y - 14); ctx.lineTo(x + 13, y + 24); ctx.fill();
  for (const s of [-1, 1]) { ctx.fillStyle = '#2c282c'; ctx.fillRect(x + s * 33 - 6, y - 50, 12, 76); ctx.fillStyle = 'rgba(180,236,140,.55)'; ctx.fillRect(x + s * 33 - s * 6 - 1, y - 50, 2.4, 76); }
  ctx.fillStyle = '#38323a'; ctx.fillRect(x - 46, y - 60, 92, 12);
}

/** La ciudad de los ladrones y su comarca de noche, en un solo cuadro. */
export function paintMap(): (ctx: Ctx, time: number) => void {
  const [c, ctx] = makeCanvas(VIEW_W * 2, VIEW_H * 2);
  ctx.scale(2, 2);
  ctx.drawImage(skyOf(STORM_SKY), 120, 0, 1040, 400, 0, 0, VIEW_W, 372);
  ridge(ctx, 262, 130, 4, [96, 60, 56], [48, 36, 44], 500);
  // La torre manda en el cuadro.
  ctx.drawImage(paintTower(), 392, 56, 180, 266);
  ridge(ctx, 306, 96, 12, [72, 48, 45], [34, 27, 33], 620);
  camp(ctx, 134, 262);
  const city = paintCity();
  ctx.drawImage(city, 0, 0, 1250, 260, 196, 270, 470, 98);
  ctx.save();
  ctx.translate(208, 312);
  ctx.scale(0.42, 0.42);
  ctx.drawImage(city, 700, 0, 1000, 260, 0, 0, 1000, 260);
  ctx.restore();
  const rnd = seeded(17);
  for (let i = 0; i < 70; i++) {
    const x = 214 + rnd() * 400;
    const y = 336 + rnd() * 62;
    ctx.fillStyle = rnd() < 0.8 ? 'rgba(248,176,92,.85)' : 'rgba(255,226,160,.9)';
    ctx.fillRect(x, y, 2, 3);
  }
  // Muralla.
  ctx.fillStyle = '#231a1d';
  ctx.beginPath(); ctx.moveTo(180, 440); ctx.lineTo(188, 384); ctx.quadraticCurveTo(410, 420, 648, 378); ctx.lineTo(660, 440); ctx.fill();
  ctx.save(); ctx.clip(); strokes(ctx, seeded(8), 180, 376, 480, 70, [[88, 60, 50], [38, 28, 30], [58, 42, 40]], 260, 0.45); ctx.restore();
  ctx.fillStyle = '#231a1d';
  for (let i = 0; i < 30; i++) { const t = i / 29; const x = 190 + t * 456; ctx.fillRect(x, 378 + Math.sin(t * Math.PI) * 18 - 4 + t * -3, 8, 12); }
  for (const x of [190, 318, 420, 540, 640]) { ctx.fillStyle = '#2c2124'; ctx.fillRect(x - 11, 364, 22, 74); ctx.fillStyle = 'rgba(236,154,92,.55)'; ctx.fillRect(x + 8, 364, 3, 70); ctx.fillStyle = '#2c2124'; ctx.fillRect(x - 14, 358, 28, 9); }
  ctx.fillStyle = '#0c090b';
  ctx.beginPath(); ctx.moveTo(306, 438); ctx.lineTo(306, 408); ctx.quadraticCurveTo(318, 392, 330, 408); ctx.lineTo(330, 438); ctx.fill();
  ridge(ctx, 446, 54, 21, [74, 50, 42], [20, 16, 21], 700);
  road(ctx, [[134, 268, 3], [92, 318, 4], [150, 372, 7], [212, 432, 10], [318, 440, 11]]);
  road(ctx, [[318, 440, 11], [420, 478, 17], [392, 540, 26]]);
  road(ctx, [[318, 440, 10], [286, 474, 11], [236, 482, 10]]);
  temple(ctx, 230, 462);

  const fires: Torch[] = [{ x: 112, y: 264 }, { x: 300, y: 402 }, { x: 336, y: 402 }];
  return (out, time) => {
    out.drawImage(c, 0, 0, VIEW_W, VIEW_H);
    drawFires(out, fires, 0, time, 'fire', 0.42);
    drawFires(out, [{ x: 197, y: 414 }, { x: 263, y: 414 }], 0, time, 'witch', 0.42);
    if (time > 0) rain(out, 0, time * 0.6);
    vignette(out);
  };
}

const FRONTIER_SKY: SkyLook = {
  night: [46, 50, 62], storm: [120, 104, 98], bone: [250, 218, 160], ember: [226, 142, 74], horizon: [168, 86, 54], seed: 9,
};

/** La frontera al atardecer: colinas en guerra, un río y una fortaleza que manda sobre todo. */
export function paintFrontier(): (ctx: Ctx, time: number) => void {
  const [c, ctx] = makeCanvas(VIEW_W * 2, VIEW_H * 2);
  ctx.scale(2, 2);
  ctx.drawImage(skyOf(FRONTIER_SKY), 60, 0, 1040, 400, 0, 0, VIEW_W, 372);
  ridge(ctx, 200, 170, 33, [150, 108, 88], [92, 72, 74], 420);
  // La peña y la fortaleza.
  ctx.fillStyle = '#3a2c2e';
  ctx.beginPath(); ctx.moveTo(330, 300); ctx.quadraticCurveTo(372, 190, 398, 152); ctx.lineTo(566, 148); ctx.quadraticCurveTo(596, 210, 650, 300); ctx.fill();
  ctx.save(); ctx.clip(); strokes(ctx, seeded(3), 330, 146, 320, 154, [[120, 82, 66], [52, 40, 42], [84, 60, 54]], 380, 0.45, 1.2); ctx.restore();
  const tower = (x: number, w: number, top: number, bottom: number): void => {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#1d191f'); g.addColorStop(0.7, '#54423e'); g.addColorStop(1, '#c07c50');
    ctx.fillStyle = g; ctx.fillRect(x, top, w, bottom - top);
    ctx.fillStyle = '#2a2226'; for (let i = 0; i < w - 3; i += 8) ctx.fillRect(x + i, top - 5, 5, 6);
  };
  tower(398, 172, 116, 156); tower(404, 26, 84, 156); tower(460, 56, 62, 156); tower(478, 20, 26, 90); tower(538, 28, 92, 156);
  ctx.fillStyle = '#ffba62'; for (const [x, y] of [[415, 102], [474, 84], [496, 100], [486, 44], [550, 110], [440, 134], [522, 132]] as const) ctx.fillRect(x, y, 3, 6);
  ctx.fillStyle = '#8c1f18'; ctx.beginPath(); ctx.moveTo(488, 22); ctx.lineTo(488, 2); ctx.lineTo(518, 9); ctx.lineTo(488, 16); ctx.fill();
  ridge(ctx, 268, 96, 27, [128, 94, 62], [70, 54, 48], 560);
  ridge(ctx, 330, 80, 41, [116, 84, 54], [54, 42, 40], 560);
  // Campos de trigo junto a la aldea.
  for (const [x, y, w, h] of [[30, 370, 120, 20], [150, 392, 100, 16], [20, 404, 110, 18]] as const) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(x + w / 2, y, w / 2, h, -0.06, 0, 7); ctx.clip();
    ctx.fillStyle = '#b1803f'; ctx.fillRect(x, y - h, w, h * 2);
    strokes(ctx, seeded(x + 2), x, y - h, w, h * 2, [[222, 170, 92], [138, 96, 52]], 90, 0.6, 1.4); ctx.restore();
  }
  // El río baja de la peña y pasa bajo el puente.
  const river = [[640, 250, 3], [520, 272, 6], [400, 292, 10], [345, 330, 16], [400, 392, 24], [520, 440, 34], [560, 540, 52]] as const;
  for (const [grow, col] of [[5, 'rgba(28,20,20,.6)'], [0, '#6f7b80'], [-6, 'rgba(206,186,156,.05)']] as const) {
    ctx.fillStyle = col;
    for (let i = 1; i < river.length; i++) {
      const [x0, y0, w0] = river[i - 1]!;
      const [x1, y1, w1] = river[i]!;
      for (let k = 0; k <= 80; k++) { const t = k / 80; const e = t * t * (3 - 2 * t); const w = Math.max(1, w0 + (w1 - w0) * t + grow); ctx.beginPath(); ctx.ellipse(x0 + (x1 - x0) * e, y0 + (y1 - y0) * t, w, w * 0.4, 0, 0, 7); ctx.fill(); }
    }
  }
  road(ctx, [[120, 352, 6], [210, 330, 6], [300, 306, 7]]);
  road(ctx, [[372, 288, 6], [440, 252, 5], [420, 200, 3], [470, 160, 3]]);
  road(ctx, [[210, 330, 6], [236, 400, 9], [290, 470, 12], [330, 540, 20]]);
  // Puente de tres ojos.
  ctx.fillStyle = '#4a3d3a'; ctx.beginPath(); ctx.moveTo(290, 312); ctx.quadraticCurveTo(336, 270, 386, 290); ctx.lineTo(386, 312); ctx.lineTo(290, 332); ctx.fill();
  ctx.strokeStyle = '#e0a874'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(290, 311); ctx.quadraticCurveTo(336, 269, 386, 289); ctx.stroke();
  ctx.fillStyle = '#201a1e'; for (const [x, y] of [[312, 318], [338, 309], [364, 306]] as const) { ctx.beginPath(); ctx.arc(x, y, 9, Math.PI, 0); ctx.lineTo(x + 9, y + 12); ctx.lineTo(x - 9, y + 12); ctx.fill(); }
  // Dos ejércitos que se miran, uno a cada lado.
  for (const [x, y, dye] of [[222, 284, '#38587c'], [246, 278, '#2c4866'], [264, 288, '#38587c'], [402, 262, '#9a5a2a'], [426, 268, '#7c4622'], [448, 260, '#9a5a2a']] as const) {
    ctx.fillStyle = dye; ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x, y - 17); ctx.lineTo(x + 11, y); ctx.fill();
    ctx.fillStyle = 'rgba(255,206,140,.45)'; ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(x + 11, y); ctx.lineTo(x + 6, y); ctx.fill();
  }
  // La aldea.
  for (const [x, y, w] of [[70, 338, 30], [104, 346, 38], [146, 340, 28], [92, 366, 32], [166, 358, 30]] as const) {
    ctx.fillStyle = '#5a3f2e'; ctx.fillRect(x, y - w * 0.4, w, w * 0.4);
    ctx.fillStyle = '#c08c4a'; ctx.beginPath(); ctx.moveTo(x - 5, y - w * 0.36); ctx.lineTo(x + w * 0.35, y - w * 0.95); ctx.lineTo(x + w * 0.65, y - w * 0.95); ctx.lineTo(x + w + 5, y - w * 0.36); ctx.fill();
    ctx.fillStyle = 'rgba(40,24,20,.45)'; ctx.beginPath(); ctx.moveTo(x - 5, y - w * 0.36); ctx.lineTo(x + w * 0.35, y - w * 0.95); ctx.lineTo(x + w * 0.4, y - w * 0.36); ctx.fill();
    ctx.fillStyle = '#ffc870'; ctx.fillRect(x + w * 0.62, y - w * 0.26, 4, 5);
  }
  ridge(ctx, 512, 40, 52, [84, 60, 44], [26, 20, 22], 420);
  // El foso: un anillo de estacas con arena dentro.
  const [px, py] = [276, 458];
  ctx.fillStyle = '#2a1c1a'; ctx.beginPath(); ctx.ellipse(px, py + 6, 92, 38, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#b98650'; ctx.beginPath(); ctx.ellipse(px, py, 74, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(96,24,18,.4)'; ctx.beginPath(); ctx.ellipse(px + 20, py + 6, 20, 6, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 - Math.PI / 2;
    const x = px + Math.cos(a) * 83;
    const y = py + Math.sin(a) * 32;
    const h = 22;
    ctx.fillStyle = i % 2 ? '#5a3c2b' : '#442c23'; ctx.beginPath(); ctx.moveTo(x - 5, y + 6); ctx.lineTo(x - 5, y - h + 6); ctx.lineTo(x, y - h - 1); ctx.lineTo(x + 5, y - h + 6); ctx.lineTo(x + 5, y + 6); ctx.fill();
    ctx.fillStyle = 'rgba(250,176,104,.4)'; ctx.fillRect(x + 3, y - h + 5, 2, h);
  }
  const fires: Torch[] = [{ x: 194, y: 442 }, { x: 358, y: 442 }, { x: 236, y: 290 }, { x: 414, y: 274 }];
  return (out, time) => {
    out.drawImage(c, 0, 0, VIEW_W, VIEW_H);
    drawFires(out, fires, 0, time, 'fire', 0.42);
    vignette(out);
  };
}
