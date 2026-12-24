import { glow } from './blaze';
import { paintHall } from './hall';
import { CHUNK, GROUND, motes, VIEW_H, type Scene } from './scene';

const TEMPLE = 4 * CHUNK;
/** Los ojos de la serpiente del relieve. */
const EYES = [{ x: TEMPLE + 454, y: 109 }, { x: TEMPLE + 495, y: 109 }];

export const paintDungeon = (density: number): Scene => paintHall(density, {
  level: 'mazmorras',
  walls: [{ art: 'celdas' }, { art: 'celdas-2' }, { art: 'celdas', flip: true }, { art: 'celdas-2', flip: true }, { art: 'templo' }],
  wallH: 400,
  fires: {
    celdas: [{ x: 500, y: 152, hue: 'fire', size: 0.46 }],
    'celdas-2': [{ x: 698, y: 152, hue: 'fire', size: 0.46 }],
    templo: [{ x: 203, y: 269, hue: 'witch', size: 0.95 }, { x: 796, y: 269, hue: 'witch', size: 0.95 }],
  },
  floor: 'suelo-losas',
  gloom: 1,
  // La luz de las brujas ya se nota antes de llegar al templo.
  tint(ctx, x0) {
    const eerie = (to: number, end: number): CanvasGradient => {
      const g = ctx.createLinearGradient(TEMPLE - 420, 0, to, 0);
      g.addColorStop(0, 'rgba(20,58,44,0)');
      g.addColorStop(420 / (to - TEMPLE + 420), 'rgba(20,58,44,.34)');
      g.addColorStop(1, `rgba(20,58,44,${end})`);
      return g;
    };
    ctx.fillStyle = eerie(TEMPLE + 360, 0);
    ctx.fillRect(x0, 0, CHUNK, GROUND + 4);
    ctx.fillStyle = eerie(TEMPLE + 361, 0.34);
    ctx.fillRect(x0, GROUND + 4, CHUNK, VIEW_H);
  },
  alive(ctx, camX, time) {
    for (const e of EYES) glow(ctx, e.x - camX, e.y, 34, 28, 0.45 + 0.3 * Math.sin(time * 1.7), 'witch');
  },
  front(ctx, camX, time) { motes(ctx, camX, time, camX > TEMPLE - 500 ? '#b6d8a0' : '#cfc0a4', 26, -9); },
});
