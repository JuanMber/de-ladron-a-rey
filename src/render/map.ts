import { VIEW_W } from '../sim/world';
import { css, fbm, makeCanvas, mix, seeded, strokes, type RGB } from './paint';
import { drawFires, paintCity, paintTower, rain, skyOf, STORM_SKY, VIEW_H, vignette, type Torch } from './scene';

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

/** Karsum y su comarca de noche, en un solo cuadro. */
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
