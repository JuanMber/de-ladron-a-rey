import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { blaze, flicker, glow } from './blaze';
import { burn, dimWall, paintFlags, type Fire } from './hall';
import { dusk, paintTrail, prop, type Box } from './outdoor';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, inChunks, rain, type Scene, VIEW_H, vignette } from './scene';
import { GATE_X } from './siege';

type Ctx = CanvasRenderingContext2D;

const LEVEL_W = LEVELS.fortaleza.width;

/** Piezas de `asedio`, en las coordenadas de la lámina guardada. */
const PROPS = {
  tent: [26, 70, 618, 424],
  catapult: [672, 184, 504, 302],
  wagon: [1212, 168, 558, 310],
  stakes: [80, 654, 520, 302],
  banner: [804, 512, 190, 462],
  brazier: [1378, 588, 166, 370],
} as const satisfies Record<string, Box>;
const SIZE: Record<keyof typeof PROPS, number> = { tent: 0.62, catapult: 0.62, wagon: 0.6, stakes: 0.44, banner: 0.6, brazier: 0.4 };

/** El campo de asedio; lo de después tapa a lo de antes. `true`: volteado. */
const CAMP: readonly (readonly [keyof typeof PROPS, number, boolean?])[] = [
  ['tent', 40], ['banner', 440], ['catapult', 590], ['wagon', 1040], ['stakes', 1400],
  ['banner', 1650], ['tent', 1770, true], ['catapult', 2190], ['stakes', 2480],
];
const BRAZIERS = [960, 1610, 2170];
/** De dónde sale la llama, desde arriba de la pieza. */
const BASKET = 106;

/** Dentro de la muralla: dos láminas, y donde empiezan, media columna que se completa con su reflejo. */
const INSIDE = GATE_X - 18;
const WALL_W = (LEVEL_W - INSIDE) / 2;
const WALL_H = 404;
const COLUMN = 101;
/** El fuste, más estrecho que el capitel y la basa, que acaban y empiezan en estas filas. */
const SHAFT = { w: 74, top: 74, bottom: 450 };
/** Los hacheros y la vela, en las láminas de 1500 de ancho. */
const SCONCES = [[607, 222], [893, 222], [2001, 222], [2485, 222]] as const;
const CANDLE = [2571, 431] as const;
const onWall = ([x, y]: readonly [number, number]): { x: number; y: number } => ({ x: INSIDE + (x / 1500) * WALL_W, y: (y / 600) * WALL_H });

/** Lo lejano, más frío y más oscuro que lo que se pisa. */
export function distant(img: HTMLImageElement, top: string, bottom: string, dye?: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  if (dye) {
    ctx.globalCompositeOperation = 'color';
    ctx.fillStyle = dye;
    ctx.fillRect(0, 0, img.width, img.height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(img, 0, 0);
  }
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, 0, 0, img.height);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, img.width, img.height);
  return c;
}

/** El patio y la torre del general, de la puerta en adelante. */
function courtyard(ctx: Ctx, x0: number): void {
  if (INSIDE - 70 > x0 + CHUNK) return;
  const column = (COLUMN / 1500) * WALL_W;
  ctx.save();
  const shaft = (SHAFT.w / 1500) * WALL_W;
  const [neck, foot] = [(SHAFT.top / 600) * WALL_H, (SHAFT.bottom / 600) * WALL_H];
  ctx.beginPath();
  ctx.rect(INSIDE, 0, LEVEL_W, GROUND + 4);
  ctx.moveTo(INSIDE, 0); ctx.lineTo(INSIDE - column, 0); ctx.lineTo(INSIDE - column + 4, neck * 0.55); ctx.lineTo(INSIDE - shaft, neck);
  ctx.lineTo(INSIDE - shaft, foot); ctx.lineTo(INSIDE - column + 4, foot + 34); ctx.lineTo(INSIDE - column, GROUND + 4); ctx.lineTo(INSIDE, GROUND + 4);
  ctx.closePath(); ctx.clip();
  ctx.save();
  ctx.translate(INSIDE, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(art('patio'), 0, 0, COLUMN, 600, -0.5, 0, column + 0.5, WALL_H);
  ctx.restore();
  ctx.drawImage(art('patio'), INSIDE, 0, WALL_W + 0.5, WALL_H);
  ctx.drawImage(art('patio-2'), INSIDE + WALL_W, 0, WALL_W, WALL_H);
  dimWall(ctx, x0, 0.6);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(INSIDE, GROUND - 4); ctx.lineTo(INSIDE + 90, VIEW_H); ctx.lineTo(LEVEL_W, VIEW_H); ctx.lineTo(LEVEL_W, GROUND - 4); ctx.clip();
  paintFlags(ctx, x0, 'suelo-losas', 0.6);
  ctx.restore();
}

export function paintFortress(density: number): Scene {
  warmPuppets('fortaleza');
  const sky = art('cielo');
  const castle = distant(art('castillo'), 'rgba(28,32,46,.34)', 'rgba(24,24,34,.66)');
  const hills = distant(art('colinas'), 'rgba(30,36,46,.34)', 'rgba(16,16,22,.6)', '#4c5348');
  const mud = art('suelo-aldea');
  const camp = dusk(art('asedio'), [[70, 494], [512, 974]], 0.7);
  const hillsH = 220;
  const hillsW = (hills.width * hillsH) / hills.height;
  const near = inChunks(LEVEL_W, density, (ctx, x0) => {
    if (x0 < INSIDE + 90) {
      paintTrail(ctx, mud, x0);
      // Barro de noche: más frío que el camino de la aldea.
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(22,24,36,.4)';
      ctx.fillRect(x0, GROUND - 14, CHUNK, VIEW_H);
      ctx.globalCompositeOperation = 'source-over';
      for (const [name, x, flip] of CAMP) prop(ctx, camp, PROPS[name], x, SIZE[name], flip);
      for (const x of BRAZIERS) prop(ctx, camp, PROPS.brazier, x - (PROPS.brazier[2] * SIZE.brazier) / 2, SIZE.brazier);
    }
    courtyard(ctx, x0);
  });
  const fires: Fire[] = [
    ...BRAZIERS.map((x) => ({ x, y: GROUND + 9 - (PROPS.brazier[3] - BASKET) * SIZE.brazier, hue: 'fire' as const, size: 0.8 })),
    ...SCONCES.map((at) => ({ ...onWall(at), hue: 'fire' as const, size: 0.46 })),
  ];
  const candle = onWall(CANDLE);
  return {
    stormy: true,
    draw(ctx, camX, time, flash) {
      if (camX < INSIDE) {
        const p = Math.min(1, camX / GATE_X);
        ctx.drawImage(sky, 40 + p * 300, 0, 1130, 460, 0, 0, VIEW_W, 390);
        if (flash > 0) { ctx.fillStyle = `rgba(206,216,232,${flash * 0.42})`; ctx.fillRect(0, 0, VIEW_W, 390); }
        const w = 400 + p * 330;
        const h = (w * castle.height) / castle.width;
        ctx.drawImage(castle, 690 - p * 330 - w / 2, GROUND - 92 - h * 0.8, w, h);
        const off = (camX * 0.3) % hillsW;
        for (let x = -off; x < VIEW_W; x += hillsW) ctx.drawImage(hills, x, GROUND + 40 - hillsH, hillsW + 0.5, hillsH);
      }
      near(ctx, camX);
      burn(ctx, fires, camX, time);
      const x = candle.x - camX;
      if (x < VIEW_W + 60) {
        glow(ctx, x, candle.y, 110, 90, 0.3 * flicker(time * 0.6));
        blaze(ctx, x, candle.y + 3, time, 0.1, 'fire', 8);
      }
    },
    front(ctx, camX, time) { rain(ctx, camX, time); vignette(ctx); },
  };
}
