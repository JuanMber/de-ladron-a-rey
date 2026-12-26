import { LEVELS, type LevelId } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art, type ArtName } from './art';
import { blaze, flicker, glow, lamp, type Hue } from './blaze';
import { swaying, type Sway } from './air';
import { detail } from './look';
import { makeCanvas } from './paint';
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
  /** Estandartes y cortinas de cada lámina, que se mecen. Coordenadas del muro. */
  cloth?: Partial<Record<ArtName, readonly Sway[]>>;
  floor: ArtName;
  /** Cuánto se apaga la pintura: 1 en las mazmorras, menos si ya viene oscura. */
  gloom: number;
  /** Luz que se pinta sobre un tramo ya terminado. */
  tint?: (ctx: Ctx, x0: number) => void;
  /** Lo que se mueve en la pared, además del fuego. */
  alive?: (ctx: Ctx, camX: number, time: number, done: (spot: string) => boolean) => void;
  front: (ctx: Ctx, camX: number, time: number) => void;
  /** Cómo queda la pared donde ya se ha hecho algo: una reja abierta, una mesa vacía. */
  swaps?: readonly Swap[];
}

/** Un trozo de pared que cambia. Coordenadas de su lámina, a tamaño de pantalla; `paint` pinta encima de ella antes de apagarla. `until`: solo se ve hasta que se hace. */
export interface Swap { spot: string; until?: true; chunk: number; box: readonly [x: number, y: number, w: number, h: number]; paint: (ctx: Ctx, art: HTMLImageElement | HTMLCanvasElement | ImageBitmap) => void }

/** Interior pintado: muros encadenados, losas y fuegos encendidos. */
export function paintHall(density: number, hall: Hall): Scene {
  warmPuppets(hall.level);
  const { walls, wallH } = hall;
  const top = GROUND + 4 - wallH;
  const fires = walls.flatMap(({ art: name, flip }, i) =>
    (hall.fires[name] ?? []).map((f) => ({ ...f, x: i * CHUNK + (flip ? CHUNK - f.x : f.x), y: top + f.y })));
  const spots = LEVELS[hall.level].spots?.filter((s) => s.kind === 'fire') ?? [];
  const nameOf = fires.map((f) => spots.find((s) => Math.abs(s.x - f.x) < 30)?.id);
  // Los que no se tocan se apagan solos con el último de los demás.
  const out = (is: (spot: string) => boolean, name?: string): boolean => spots.length > 0 && (name ? is(name) : spots.every((s) => is(s.id)));
  const paint = (ctx: Ctx, x0: number, swap?: Swap): void => {
    const wall = walls[x0 / CHUNK]!;
    ctx.save();
    ctx.translate(wall.flip ? x0 + CHUNK : x0, top);
    if (wall.flip) ctx.scale(-1, 1);
    ctx.drawImage(art(wall.art), 0, 0, CHUNK, wallH);
    swap?.paint(ctx, art(wall.art));
    ctx.restore();
    dimWall(ctx, x0, hall.gloom);
    paintFlags(ctx, x0, hall.floor, hall.gloom);
    hall.tint?.(ctx, x0);
  };
  const near = inChunks(LEVELS[hall.level].width, density, paint);
  const drapes = swaying(near, walls.flatMap(({ art: name, flip }, i) =>
    (hall.cloth?.[name] ?? []).map((s) => ({ ...s, x: i * CHUNK + (flip ? CHUNK - s.x - s.w : s.x), y: top + s.y }))));
  // Cada trozo cambiado se pinta una vez, la primera que hace falta.
  const res = Math.min(2, Math.max(1, density));
  const done = new Map<Swap, HTMLCanvasElement>();
  const swapped = (s: Swap): HTMLCanvasElement => {
    let c = done.get(s);
    if (c) return c;
    const [canvas, ctx] = makeCanvas(s.box[2] * res, s.box[3] * res);
    ctx.scale(res, res);
    ctx.translate(-placeOf(s), -top - s.box[1]);
    paint(ctx, s.chunk * CHUNK, s);
    done.set(s, c = canvas);
    return c;
  };
  const placeOf = (s: Swap): number => s.chunk * CHUNK + (walls[s.chunk]!.flip ? CHUNK - s.box[0] - s.box[2] : s.box[0]);
  return {
    stormy: false,
    draw(ctx, camX, time, _flash, _cheer, is = () => false) {
      near(ctx, camX);
      if (detail.fine) drapes(ctx, camX, time);
      for (const s of hall.swaps ?? []) {
        const x = placeOf(s) - camX;
        if (x < VIEW_W && x + s.box[2] > 0 && is(s.spot) !== (s.until ?? false)) ctx.drawImage(swapped(s), x, top + s.box[1], s.box[2], s.box[3]);
      }
      burn(ctx, fires.filter((_, i) => !out(is, nameOf[i])), camX, time);
      hall.alive?.(ctx, camX, time, is);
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
    lamp(x, f.y, 250 + 130 * f.size, f.hue, (0.62 + 0.5 * f.size) * beat);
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
