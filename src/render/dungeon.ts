import { VIEW_W } from '../sim/world';
import { LEVELS } from '../sim/levels';
import { art, type ArtName } from './art';
import { blaze, flicker, glow, type Hue } from './blaze';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, motes, VIEW_H, vignette, type Scene } from './scene';
import { inChunks } from './themes';

type Ctx = CanvasRenderingContext2D;

/** Un muro por tramo: cada lámina empieza y acaba en medio pilar, y dos seguidas hacen uno entero. */
const WALLS: readonly { art: ArtName; flip?: boolean }[] = [
  { art: 'celdas' }, { art: 'celdas-2' }, { art: 'celdas', flip: true }, { art: 'celdas-2', flip: true }, { art: 'templo' },
];
const TEMPLE = 4 * CHUNK;
const WALL_H = 400;
const WALL_Y = GROUND + 4 - WALL_H;

interface Fire { x: number; y: number; hue: Hue; size: number }
/** Antorchas y pebeteros, donde están pintados en cada muro. */
const FIRES: readonly Fire[] = WALLS.flatMap(({ art: name, flip }, i): Fire[] => {
  const spots: readonly Fire[] = name === 'templo'
    ? [{ x: 203, y: 267, hue: 'witch', size: 0.95 }, { x: 796, y: 267, hue: 'witch', size: 0.95 }]
    : [{ x: name === 'celdas' ? 500 : 698, y: 150, hue: 'fire', size: 0.46 }];
  return spots.map((s) => ({ ...s, x: i * CHUNK + (flip ? CHUNK - s.x : s.x) }));
});
/** Los ojos de la serpiente del relieve. */
const EYES = [{ x: TEMPLE + 454, y: 109 }, { x: TEMPLE + 495, y: 109 }];

export function paintDungeon(density: number): Scene {
  warmPuppets();
  const near = inChunks(LEVELS.mazmorras.width, density, (ctx, x0) => {
    const wall = WALLS[x0 / CHUNK]!;
    ctx.save();
    ctx.translate(wall.flip ? x0 + CHUNK : x0, WALL_Y);
    if (wall.flip) ctx.scale(-1, 1);
    ctx.drawImage(art(wall.art), 0, 0, CHUNK, WALL_H);
    ctx.restore();
    // En penumbra por arriba y a los pies: los personajes tienen que destacar.
    const dim = ctx.createLinearGradient(0, 0, 0, GROUND);
    dim.addColorStop(0, 'rgba(7,5,9,.72)');
    dim.addColorStop(0.3, 'rgba(9,7,11,.24)');
    dim.addColorStop(0.6, 'rgba(9,7,11,.28)');
    dim.addColorStop(1, 'rgba(7,5,9,.56)');
    ctx.fillStyle = dim;
    ctx.fillRect(x0, 0, CHUNK, GROUND + 4);
    paintFlags(ctx, x0);
    // La luz de las brujas ya se nota antes de llegar al templo.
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
  });
  return {
    stormy: false,
    painted: true,
    draw(ctx, camX, time) {
      near(ctx, camX);
      for (const f of FIRES) {
        const x = f.x - camX;
        if (x < -300 || x > VIEW_W + 300) continue;
        const t = time + f.x;
        const beat = flicker(t);
        glow(ctx, x, f.y - 14, 420, 400, 0.24 * beat, f.hue);
        glow(ctx, x, GROUND + 34, 460, 96, 0.17 * beat, f.hue);
        blaze(ctx, x, f.y, t, f.size, f.hue, f.hue === 'witch' ? 34 : 18);
      }
      for (const e of EYES) glow(ctx, e.x - camX, e.y, 34, 28, 0.45 + 0.3 * Math.sin(time * 1.7), 'witch');
    },
    front(ctx, camX, time) { motes(ctx, camX, time, camX > TEMPLE - 500 ? '#b6d8a0' : '#cfc0a4', 26, -9); vignette(ctx); },
  };
}

function paintFlags(ctx: Ctx, x0: number): void {
  const img = art('suelo-losas');
  const h = VIEW_H - GROUND - 4;
  const w = 940;
  for (let i = Math.floor(x0 / w); i * w < x0 + CHUNK; i++) ctx.drawImage(img, i * w, GROUND + 4, w + 0.5, h);
  const shade = ctx.createLinearGradient(0, GROUND + 2, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(7,5,8,.86)');
  shade.addColorStop(0.2, 'rgba(8,6,9,.36)');
  shade.addColorStop(1, 'rgba(8,6,9,.36)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, GROUND + 2, CHUNK, h + 2);
}
