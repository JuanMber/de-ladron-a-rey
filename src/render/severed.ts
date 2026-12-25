import type { Fighter } from '../sim/types';
import { ember, glow } from './blaze';
import { drawTell } from './figure';
import { shaded } from './puppet';
import { RIGS } from './rigs';

/** La cabeza de Tsotha-lanti por su cuenta: la pieza de su lámina, con fuego de brujo donde tenía el cuello. */
const SIZE = 0.2;
/** En la lámina: el centro del cráneo, el corte del cuello y el ojo. */
const MID = [172, 186] as const;
const CUT = [172, 300] as const;
const EYE = [226, 150] as const;

export function drawSevered(ctx: CanvasRenderingContext2D, f: Fighter, lift: number, s: { flash: number; tell: number; time: number }): void {
  const { sheet, head: { box: [x, y, w, h] } } = RIGS.warlock!;
  const base = ctx.globalAlpha;
  const dead = f.state === 'dead';
  const diving = f.attack === 'swoop';
  const tilt = dead || f.state === 'down' ? -1.45 : f.state === 'stagger' ? -0.7 : diving ? 0.5 : Math.sin(s.time * 1.7) * 0.09;
  ctx.save();
  ctx.translate(0, -lift - (dead || f.state === 'down' ? 15 : 24));
  ctx.rotate(tilt);
  ctx.scale(SIZE, SIZE);
  if (!dead) {
    // Lo que le cuelga del cuello se queda atrás cuando avanza.
    const drag = diving ? 1.5 : f.state === 'walk' ? 0.7 : 0.25;
    ctx.globalCompositeOperation = 'lighter';
    const img = ember('witch');
    for (let i = 0; i < 26; i++) {
      const k = (s.time * 1.1 + i * 0.381) % 1;
      const size = (150 - (i % 5) * 16) * (1 - k * 0.72);
      const lane = ((i % 5) - 2) * 26 * (1 - k * 0.5);
      ctx.globalAlpha = base * (1 - k) * 0.5;
      ctx.drawImage(img, CUT[0] - MID[0] + lane - drag * k * 250 + Math.sin(s.time * 6 + i * 2) * 26 * k - size / 2, CUT[1] - MID[1] - 30 + k * 250 - size / 2, size, size);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = base;
  }
  const stamp = (shade: 'plain' | 'flash'): void => {
    const img = shaded(sheet, shade);
    const k = img.width / 1024;
    ctx.drawImage(img, x * k, y * k, w * k, h * k, x - MID[0], y - MID[1], w, h);
  };
  stamp('plain');
  if (s.flash > 0 || s.tell > 0) { ctx.globalAlpha = base * Math.max(s.flash * 0.55, s.tell * 0.5); stamp('flash'); ctx.globalAlpha = base; }
  if (!dead) {
    const [ex, ey] = [EYE[0] - MID[0], EYE[1] - MID[1]];
    glow(ctx, ex, ey, 110, 70, base * (0.8 + s.tell * 0.2), 'witch');
    glow(ctx, ex, ey, 40, 26, base, 'witch');
    ctx.globalAlpha = base;
    if (s.tell > 0) { ctx.save(); ctx.translate(ex, ey); ctx.scale(1 / SIZE, 1 / SIZE); drawTell(ctx, 0, s.tell, '176,255,120', s.time); ctx.restore(); }
  }
  ctx.restore();
}
