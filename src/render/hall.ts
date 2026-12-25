import { LEVELS, type LevelId } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art, type ArtName } from './art';
import { blaze, flicker, glow, type Hue } from './blaze';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, inChunks, type Scene, VIEW_H, vignette } from './scene';

type Ctx = CanvasRenderingContext2D;

export interface Wall { art: ArtName; flip?: boolean }
export interface Fire { x: number; y: number; hue: Hue; size: number }

interface Hall {
  level: LevelId;
  /** Un muro por tramo: cada lámina empieza y acaba en medio pilar, y dos seguidas hacen uno entero. */
  walls: readonly Wall[];
  /** Alto del muro en pantalla, que apoya justo en el suelo. */
  wallH: number;
  /** Dónde está pintado cada fuego dentro de su lámina. */
  fires: Partial<Record<ArtName, readonly Fire[]>>;
  floor: ArtName;
  /** Cuánto se apaga la pintura: 1 en las mazmorras, menos si ya viene oscura. */
  gloom: number;
  /** Luz que se pinta sobre un tramo ya terminado. */
  tint?: (ctx: Ctx, x0: number) => void;
  /** Lo que se mueve en la pared, además del fuego. */
  alive?: (ctx: Ctx, camX: number, time: number) => void;
  front: (ctx: Ctx, camX: number, time: number) => void;
}

/** Interior pintado: muros encadenados, losas y fuegos encendidos. */
export function paintHall(density: number, hall: Hall): Scene {
  warmPuppets(hall.level);
  const { walls, wallH } = hall;
  const top = GROUND + 4 - wallH;
  const fires = walls.flatMap(({ art: name, flip }, i) =>
    (hall.fires[name] ?? []).map((f) => ({ ...f, x: i * CHUNK + (flip ? CHUNK - f.x : f.x), y: top + f.y })));
  const near = inChunks(LEVELS[hall.level].width, density, (ctx, x0) => {
    const wall = walls[x0 / CHUNK]!;
    ctx.save();
    ctx.translate(wall.flip ? x0 + CHUNK : x0, top);
    if (wall.flip) ctx.scale(-1, 1);
    ctx.drawImage(art(wall.art), 0, 0, CHUNK, wallH);
    ctx.restore();
    dimWall(ctx, x0, hall.gloom);
    paintFlags(ctx, x0, hall.floor, hall.gloom);
    hall.tint?.(ctx, x0);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      near(ctx, camX);
      burn(ctx, fires, camX, time);
      hall.alive?.(ctx, camX, time);
    },
    front(ctx, camX, time) { hall.front(ctx, camX, time); vignette(ctx); },
  };
}

/** En penumbra por arriba y a los pies: los personajes tienen que destacar. */
export function dimWall(ctx: Ctx, x0: number, gloom: number): void {
  ctx.globalAlpha = gloom;
  const dim = ctx.createLinearGradient(0, 0, 0, GROUND);
  dim.addColorStop(0, 'rgba(7,5,9,.72)');
  dim.addColorStop(0.3, 'rgba(9,7,11,.24)');
  dim.addColorStop(0.6, 'rgba(9,7,11,.28)');
  dim.addColorStop(1, 'rgba(7,5,9,.56)');
  ctx.fillStyle = dim;
  ctx.fillRect(x0, 0, CHUNK, GROUND + 4);
  ctx.globalAlpha = 1;
}

/** Los fuegos de un nivel, con la luz que echan en la pared y en el suelo. */
export function burn(ctx: Ctx, fires: readonly Fire[], camX: number, time: number): void {
  for (const f of fires) {
    const x = f.x - camX;
    if (x < -300 || x > VIEW_W + 300) continue;
    const t = time + f.x;
    const beat = flicker(t);
    glow(ctx, x, f.y - 14, 420, 400, 0.24 * beat, f.hue);
    glow(ctx, x, GROUND + 34, 460, 96, 0.17 * beat, f.hue);
    blaze(ctx, x, f.y, t, f.size, f.hue, f.size > 0.6 ? 34 : 18);
  }
}

export function paintFlags(ctx: Ctx, x0: number, floor: ArtName, gloom: number): void {
  ctx.globalAlpha = 1;
  const img = art(floor);
  const h = VIEW_H - GROUND - 4;
  const w = 940;
  for (let i = Math.floor(x0 / w); i * w < x0 + CHUNK; i++) ctx.drawImage(img, i * w, GROUND + 4, w + 0.5, h);
  ctx.globalAlpha = gloom;
  const shade = ctx.createLinearGradient(0, GROUND + 2, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(7,5,8,.86)');
  shade.addColorStop(0.2, 'rgba(8,6,9,.36)');
  shade.addColorStop(1, 'rgba(8,6,9,.36)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, GROUND + 2, CHUNK, h + 2);
  ctx.globalAlpha = 1;
}
