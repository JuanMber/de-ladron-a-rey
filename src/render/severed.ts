import type { Fighter } from '../sim/types';
import { ember, glow } from './blaze';
import { drawTell } from './figure';
import { shaded } from './puppet';
import { RIGS } from './rigs';
import { blow, recoil, type Beat, type Breed, type Life } from './wild';

/** La cabeza de Tsotha-lanti por su cuenta: la pieza de su lámina, con fuego de brujo donde tenía el cuello. */
const SIZE = 0.2;
/** En la lámina: el centro del cráneo, el corte del cuello y el ojo. */
const MID = [172, 186] as const;
const CUT = [172, 300] as const;
const EYE = [226, 150] as const;

export function drawSevered(ctx: CanvasRenderingContext2D, f: Fighter, lift: number, s: { flash: number; tell: number; time: number; life?: Life }): void {
  const { life } = s;
  const { sheet, head: { box: [x, y, w, h] } } = RIGS.warlock!;
  const base = ctx.globalAlpha;
  const dead = f.state === 'dead';
  const diving = f.attack === 'swoop';
  const q = life?.q as Shape | undefined;
  const tilt = q ? q.tilt - life!.drag.x * 0.12 : dead || f.state === 'down' ? -1.45 : f.state === 'stagger' ? -0.7 : diving ? 0.5 : Math.sin(s.time * 1.7) * 0.09;
  ctx.save();
  ctx.translate(q ? q.x - life!.drag.x * 4 : 0, q ? -lift - 24 + q.y : -lift - (dead || f.state === 'down' ? 15 : 24));
  ctx.rotate(tilt);
  ctx.scale(SIZE, SIZE);
  if (!dead) {
    // Lo que le cuelga del cuello se queda atrás cuando avanza.
    const drag = life ? 0.22 + life.speed * 0.13 : diving ? 1.5 : f.state === 'walk' ? 0.7 : 0.25;
    const fire = q?.fire ?? 1;
    ctx.globalCompositeOperation = 'lighter';
    const img = ember('witch');
    for (let i = 0; i < 26; i++) {
      const k = (s.time * 1.1 + i * 0.381) % 1;
      const size = (150 - (i % 5) * 16) * (1 - k * 0.72) * fire;
      const lane = ((i % 5) - 2) * 26 * (1 - k * 0.5);
      ctx.globalAlpha = base * (1 - k) * 0.5;
      ctx.drawImage(img, CUT[0] - MID[0] + lane - drag * k * 250 + Math.sin(s.time * 6 + i * 2) * 26 * k - size / 2, CUT[1] - MID[1] - 30 + k * 250 * fire - size / 2, size, size);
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

/** `fire`: cuánto le sale del cuello. */
const REST = { x: 0, y: 0, tilt: 0, fire: 1 };
type Shape = typeof REST;
const as = (o: Partial<Shape>): Shape => ({ ...REST, ...o });
const at = (when: number, o: Partial<Shape>): Beat<Shape> => ({ at: when, pose: as(o) });
/** Toma aire echándose atrás y escupe el conjuro, que la empuja. */
const SPIT = [at(0.5, { x: -8, y: -4, tilt: -0.3, fire: 0.7 }), at(0.94, { x: -15, y: -8, tilt: -0.52, fire: 1.35 }), at(1, { x: 13, y: 2, tilt: 0.34, fire: 1.5 }), at(2, { x: 11, y: 2, tilt: 0.3, fire: 1.4 }), at(2.35, { x: -8, y: -3, tilt: -0.2 }), at(2.7, { x: 2, tilt: 0.08 }), at(3, {})];
/** Se echa atrás, se lanza de frente y frena dando cabezadas. */
const SWOOP = [at(0.5, { x: -12, y: -10, tilt: -0.46, fire: 0.8 }), at(0.93, { x: -21, y: -13, tilt: -0.66, fire: 1.3 }), at(1.06, { x: 6, y: 0, tilt: 0.5, fire: 1.4 }), at(1.9, { x: 8, y: 2, tilt: 0.56, fire: 1.3 }), at(2.1, { x: 16, y: 0, tilt: -0.4, fire: 0.8 }), at(2.32, { x: -4, y: 5, tilt: 0.24, fire: 0.6 }), at(2.55, { y: 2, tilt: -0.13, fire: 0.7 }), at(2.8, { tilt: 0.05, fire: 0.9 }), at(3, {})];
const REELS = [at(0.8, { x: -13, y: -7, tilt: -1.05, fire: 0.45 }), at(1.5, { x: -5, y: 3, tilt: 0.36, fire: 0.6 }), at(2.1, { tilt: -0.16, fire: 0.85 }), at(3, {})];
/** Cae, bota y rueda hasta quedarse de lado. */
const TUMBLE = [at(0.3, { x: -6, y: -8, tilt: -0.6, fire: 0.6 }), at(0.62, { x: -12, y: 8, tilt: -1.9, fire: 0.3 }), at(0.74, { x: -18, y: -8, tilt: -2.5, fire: 0.2 }), at(0.86, { x: -23, y: 9, tilt: -2.9, fire: 0.1 }), at(0.93, { x: -20, y: 9, tilt: -2.4, fire: 0 }), at(1, { x: -14, y: 9, tilt: -1.45, fire: 0 }), at(2, { x: -14, y: 9, tilt: -1.45, fire: 0 }), at(3, {})];

/** Da vueltas mientras cae, dure lo que dure la caída, y bota cuando toca el suelo. */
function tumbling(f: Fighter, was: number): number {
  if (f.state === 'down' && f.t > f.duration - 24) return 3 - (f.duration - f.t) / 24;
  return f.lift > 6 ? (0.62 * f.t) / (f.t + f.lift / 7) : Math.min(1, Math.max(0.62, was) + 0.017);
}

export const SEVERED: Breed<Shape> = {
  rest: REST, paws: [], slack: 0, quick: 0,
  doing(f, c) {
    switch (f.state) {
      case 'attack': return { keys: f.attack === 'swoop' ? SWOOP : SPIT, phase: blow(f, c) };
      case 'stagger': return { keys: REELS, phase: recoil(f) };
      case 'dead': case 'down': case 'finished': case 'out': return { keys: TUMBLE, phase: tumbling(f, c.life.phase) };
      // Se inclina hacia donde va.
      default: return { to: as({ x: Math.sin(c.time * 1.1) * 3, y: Math.sin(c.time * 2.3) * 3, tilt: Math.sin(c.time * 1.7) * 0.07 + c.speed * 0.07, fire: 1 + Math.sin(c.time * 9) * 0.05 }), rate: 0.14 };
    }
  },
};
