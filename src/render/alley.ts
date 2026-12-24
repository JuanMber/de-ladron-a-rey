import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { CHUNK, drawFires, GROUND, rain, VIEW_H, vignette, type Scene, type Torch } from './scene';

const LEVEL_W = LEVELS.callejon.width;
/** Tamaño de los muros en pantalla: las puertas quedan a la altura de un hombre. */
const WALL = 0.6625;

/** Faroles pintados en el muro: aquí solo se les pone la luz. */
const LANTERNS: Torch[] = [{ x: 321, y: 240 }, { x: 1169, y: 242 }];

export function paintAlley(density: number): Scene {
  warmPuppets('callejon');
  const sky = art('cielo');
  const tower = art('torre');
  const ground = art('suelo');
  const walls = [[art('muro1'), 0], [art('muro2'), LEVEL_W - art('muro2').width * WALL]] as const;
  const res = Math.min(2, Math.max(1, density));
  const chunks: HTMLCanvasElement[] = [];
  for (let i = 0; i * CHUNK < LEVEL_W; i++) {
    const [c, ctx] = makeCanvas(CHUNK * res, VIEW_H * res);
    ctx.scale(res, res);
    ctx.translate(-i * CHUNK, 0);
    for (const [img, x] of walls) ctx.drawImage(img, x, GROUND + 2 - img.height * WALL, img.width * WALL, img.height * WALL);
    // Abajo, en penumbra: los personajes tienen que destacar.
    ctx.globalCompositeOperation = 'source-atop';
    const dusk = ctx.createLinearGradient(0, GROUND - 330, 0, GROUND);
    dusk.addColorStop(0, 'rgba(20,24,34,.2)');
    dusk.addColorStop(0.5, 'rgba(18,16,22,.42)');
    dusk.addColorStop(1, 'rgba(12,9,13,.66)');
    ctx.fillStyle = dusk;
    ctx.fillRect(i * CHUNK, 0, CHUNK, VIEW_H);
    ctx.globalCompositeOperation = 'source-over';
    paintStreet(ctx, ground, i * CHUNK);
    chunks.push(c);
  }
  return {
    stormy: true,
    painted: true,
    front(ctx, camX, time) { rain(ctx, camX, time); vignette(ctx); },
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
      for (let i = Math.max(0, Math.floor(camX / CHUNK)); i < chunks.length && i * CHUNK < camX + VIEW_W; i++) {
        ctx.drawImage(chunks[i]!, i * CHUNK - camX, 0, CHUNK, VIEW_H);
      }
      drawFires(ctx, LANTERNS, camX, time, 'fire', 0.5);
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
