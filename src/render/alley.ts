import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { clutter, mist, splashes, swaying, type Clutter, type Sway } from './air';
import { flicker, glow, lamp } from './blaze';
import { detail } from './look';
import { warmPuppets } from './puppet';
import { CHUNK, drawFires, GROUND, inChunks, rain, VIEW_H, vignette, type Scene, type Torch } from './scene';

const LEVEL_W = LEVELS.callejon.width;
/** Tamaño de los muros en pantalla: las puertas quedan a la altura de un hombre. */
const WALL = 0.6625;

/** Faroles pintados en el muro: aquí solo se les pone la luz. */
const LANTERNS: Torch[] = [{ x: 321, y: 240 }, { x: 1169, y: 242 }];

/** Ventanas con luz dentro. */
const WINDOWS: Torch[] = [{ x: 66, y: 283 }, { x: 542, y: 156 }, { x: 622, y: 297 }, { x: 1688, y: 283 }];
/** Dónde empieza el segundo muro. */
const EAST = LEVEL_W - 3182 * WALL;
/** Toldos, trapos y las palmeras del jardín, que el viento mueve. */
const CLOTH: readonly Sway[] = [
  { x: 1207, y: 206, w: 232, h: 86, held: 'top', reach: 3 }, { x: 1846, y: 92, w: 108, h: 146, held: 'top', reach: 6 },
  { x: EAST + 950, y: 222, w: 254, h: 68, held: 'top', reach: 3 }, { x: EAST + 1294, y: 172, w: 66, h: 82, held: 'top', reach: 3 },
  { x: EAST + 1430, y: 62, w: 300, h: 178, held: 'bottom', reach: 3 }, { x: EAST + 1728, y: 66, w: 136, h: 164, held: 'bottom', reach: 6, pace: 1.7 },
];
const CLUTTER: readonly (readonly [Clutter, number, number])[] = [
  ['barrel', 140, 0.8], ['jar', 236, 0.62], ['jar', 1420, 0.74], ['barrel', 2380, 0.86], ['jar', 2482, 0.6], ['jar', 3560, 0.7], ['barrel', 4700, 0.8], ['jar', 5600, 0.72], ['jar', 5690, 0.56],
];

export function paintAlley(density: number): Scene {
  warmPuppets('callejon');
  const sky = art('cielo');
  const tower = art('torre');
  const ground = art('suelo');
  const walls = [[art('muro1'), 0], [art('muro2'), LEVEL_W - art('muro2').width * WALL]] as const;
  const near = inChunks(LEVEL_W, density, (ctx, x0) => {
    for (const [img, x] of walls) ctx.drawImage(img, x, GROUND + 2 - img.height * WALL, img.width * WALL, img.height * WALL);
    // Abajo, en penumbra: los personajes tienen que destacar.
    ctx.globalCompositeOperation = 'source-atop';
    const dusk = ctx.createLinearGradient(0, GROUND - 330, 0, GROUND);
    dusk.addColorStop(0, 'rgba(20,28,44,.2)');
    dusk.addColorStop(0.5, 'rgba(17,20,32,.42)');
    dusk.addColorStop(1, 'rgba(11,11,18,.64)');
    ctx.fillStyle = dusk;
    ctx.fillRect(x0, 0, CHUNK, VIEW_H);
    ctx.globalCompositeOperation = 'source-over';
    paintStreet(ctx, ground, x0);
  });
  const cloth = swaying(near, CLOTH);
  return {
    stormy: true,
    front(ctx, camX, time) {
      if (detail.fine) clutter(ctx, camX, time, CLUTTER);
      rain(ctx, camX, time);
      vignette(ctx);
    },
    draw(ctx, camX, time, flash) {
      const p = Math.min(1, camX / (LEVEL_W - VIEW_W));
      ctx.drawImage(sky, 20 + p * 260, 0, 1200, 537, 0, 0, VIEW_W, 430);
      if (flash > 0) {
        ctx.fillStyle = `rgba(206,216,232,${flash * 0.42})`;
        ctx.fillRect(0, 0, VIEW_W, 430);
      }
      // La torre del Elefante: se ve desde el principio y crece al acercarse.
      const h = 300 + p * p * 140;
      const w = (h * tower.width) / tower.height * 1.1;
      ctx.drawImage(tower, 700 - p * 190 - w / 2, 64 - p * 34, w, h);
      if (detail.fine) mist(ctx, camX, time, [96, 118, 146], 250, 190, 0.2, 0.25, 14);
      near(ctx, camX);
      if (detail.fine) {
        cloth(ctx, camX, time);
        rain(ctx, camX, time, false);
      }
      for (const { x, y } of WINDOWS) {
        const at = x - camX;
        if (at < -120 || at > VIEW_W + 120) continue;
        const beat = flicker(time * 0.4 + x);
        lamp(at, y, 170, 'fire', 0.34 * beat);
        glow(ctx, at, y, 130, 120, 0.2 * beat);
      }
      drawFires(ctx, LANTERNS, camX, time, 0.5);
      // Las losas mojadas devuelven la claridad del cielo, y más con un relámpago.
      const wet = ctx.createLinearGradient(0, GROUND, 0, VIEW_H);
      wet.addColorStop(0, `rgba(128,156,190,${0.1 + flash * 0.3})`); wet.addColorStop(0.55, `rgba(110,136,172,${0.045 + flash * 0.16})`); wet.addColorStop(1, 'rgba(90,110,140,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = wet; ctx.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND); ctx.globalCompositeOperation = 'source-over';
      if (detail.fine) { splashes(ctx, camX, time); mist(ctx, camX, time, [104, 124, 150], GROUND - 4, 74, 0.13, 1, 16); }
    },
  };
}

function paintStreet(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x0: number): void {
  const h = VIEW_H - GROUND;
  const w = (img.width * h) / img.height;
  for (let i = Math.floor(x0 / w); i * w < x0 + CHUNK; i++) ctx.drawImage(img, i * w, GROUND, w + 0.5, h);
  const shade = ctx.createLinearGradient(0, GROUND - 2, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(8,6,9,.85)');
  shade.addColorStop(0.2, 'rgba(8,6,9,.3)');
  shade.addColorStop(1, 'rgba(8,6,9,.25)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, GROUND - 2, CHUNK, h + 2);
}
