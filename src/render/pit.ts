import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { blaze, flicker, glow, lamp } from './blaze';
import { dusk, paintTrail } from './outdoor';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, inChunks, motes, type Scene, vignette } from './scene';

type Ctx = CanvasRenderingContext2D;

/** La empalizada, en pantalla: algo más ancha que la vista, para que la sacudida no enseñe el canto. */
const FENCE_X = -20;
const FENCE_W = 1000;
/** Fila de la lámina donde los troncos tocan el suelo. */
const FENCE_FOOT = 458;
/** Los cuatro braseros, en la lámina `empalizada`: centro y caja de la cesta. */
const BASKETS = [203, 591, 1109, 1497];
const BASKET = { w: 76, top: 6, h: 92 };

/** Lámina `publico`: cada grada, de las cabezas a su barandilla; y la barandilla, que no se mueve. */
const TIERS = [
  { people: [0, 122], rail: [106, 134] },
  { people: [122, 226], rail: [215, 246] },
  { people: [238, 344], rail: [346, 373] },
] as const;
const CROWD_W = 860;
const CROWD_Y = 24;
const SLICE = 20;

/** El gentío, más oscuro cuanto más arriba y más lejos de los braseros. */
function gloom(img: HTMLImageElement): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, 0, 0, img.height);
  g.addColorStop(0, 'rgba(14,9,16,.62)');
  g.addColorStop(1, 'rgba(18,10,12,.3)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Tres gradas que botan en ola, cada una a su aire, detrás de sus barandillas. */
function drawCrowd(ctx: Ctx, img: HTMLCanvasElement, camX: number, time: number, cheer: number): void {
  const k = CROWD_W / img.width;
  const wide = SLICE / k;
  const strip = ([y0, y1]: readonly [number, number], x: number, sx: number, sw: number, dy: number): void =>
    ctx.drawImage(img, sx, y0, sw, y1 - y0, x, CROWD_Y + y0 * k + dy, sw * k + 0.4, (y1 - y0) * k);
  for (let x = -30 - camX * 0.6; x < VIEW_W + 10; x += CROWD_W) {
    strip([TIERS[0].rail[0] + 8, img.height], x, 0, img.width, 0);
    for (const [row, { people, rail }] of TIERS.entries()) {
      for (let i = 0; i * SLICE < CROWD_W; i++) {
        const at = x + i * SLICE;
        if (at < -SLICE - 10 || at > VIEW_W + 10) continue;
        const beat = 0.5 + 0.5 * Math.sin(time * 5 + at * 0.021 + row * 2.1) * Math.sin(time * 0.9 + row + at * 0.004);
        strip(people, at, i * wide, Math.min(wide, img.width - i * wide), -beat * (2.4 + row) * (0.5 + cheer * 1.7));
      }
      strip(rail, x, 0, img.width, 0);
    }
  }
}

export function paintPit(density: number): Scene {
  warmPuppets('foso');
  const sky = art('cielo');
  const crowd = gloom(art('publico'));
  const fence = dusk(art('empalizada'), [[70, 492]], 0.62);
  const sand = art('suelo-arena');
  const k = FENCE_W / fence.width;
  const fenceY = GROUND + 1 - FENCE_FOOT * k;
  const near = inChunks(LEVELS.foso.width, density, (ctx, x0) => {
    paintTrail(ctx, sand, x0);
    // Manchas de otras noches.
    for (const [x, y, w] of [[250, 440, 46], [610, 478, 62], [800, 424, 34]] as const) {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
      g.addColorStop(0, 'rgba(64,14,10,.5)'); g.addColorStop(0.7, 'rgba(64,14,10,.28)'); g.addColorStop(1, 'rgba(64,14,10,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.2); ctx.fillStyle = g; ctx.fillRect(-w, -w, w * 2, w * 2); ctx.restore();
    }
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(fence, FENCE_X, fenceY, FENCE_W, fence.height * k);
    ctx.globalCompositeOperation = 'source-over';
    // Al pie de los troncos no llega la luz.
    const g = ctx.createLinearGradient(0, GROUND - 40, 0, GROUND + 26);
    g.addColorStop(0, 'rgba(10,6,8,0)'); g.addColorStop(0.6, 'rgba(10,6,8,.5)'); g.addColorStop(1, 'rgba(10,6,8,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, GROUND - 40, CHUNK, 66);
  });
  return {
    stormy: false,
    draw(ctx, camX, time, _flash, cheer = 0.3) {
      ctx.drawImage(sky, 200, 60, 960, 220, 0, 0, VIEW_W, 220);
      drawCrowd(ctx, crowd, camX, time, cheer);
      for (const [i, bx] of BASKETS.entries()) glow(ctx, FENCE_X + bx * k - camX, fenceY + 10, 360, 260, 0.3 * flicker(time + i * 3));
      near(ctx, camX);
      for (const [i, bx] of BASKETS.entries()) {
        const x = FENCE_X + bx * k - camX;
        const t = time + i * 3.7;
        const beat = flicker(t);
        lamp(x, fenceY + 40, 380, 'fire', beat);
        blaze(ctx, x, fenceY + (BASKET.top + 62) * k, t, 1.15, 'fire', 20);
        // Los hierros de la cesta, a contraluz por delante.
        ctx.globalAlpha = 0.55;
        ctx.drawImage(fence, bx - BASKET.w / 2, BASKET.top, BASKET.w, BASKET.h, x - (BASKET.w * k) / 2, fenceY + BASKET.top * k, BASKET.w * k, BASKET.h * k);
        ctx.globalAlpha = 1;
        glow(ctx, x, fenceY + 96, 250, 190, 0.2 * beat);
        glow(ctx, x, GROUND + 52, 420, 120, 0.17 * beat);
      }
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#ffb060', 34, 30); vignette(ctx); },
  };
}
