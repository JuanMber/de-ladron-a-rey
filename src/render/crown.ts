import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { distant } from './fortress';
import { paintHall, type Fire } from './hall';
import { dusk, hearth, paintTrail, prop, shadow, type Box } from './outdoor';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, inChunks, motes, type Scene, vignette } from './scene';
import type { Keep } from './village';

/** Los cuatro sitios de la etapa de rey, montados de momento con las láminas de las otras dos. */

type Ctx = CanvasRenderingContext2D;

const SALON: readonly Fire[] = [{ x: 500, y: 248, hue: 'fire', size: 0.95 }];
const CAMARA: readonly Fire[] = [{ x: 886, y: 246, hue: 'fire', size: 0.95 }];

/** Un velo de color sobre un tramo entero. */
const veil = (color: string, mode: GlobalCompositeOperation) => (ctx: Ctx, x0: number): void => {
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = color;
  ctx.fillRect(x0, 0, CHUNK, 540);
  ctx.restore();
};

/** El palacio de noche: casi a oscuras, con pocas luces. */
export const paintChamber = (density: number): Scene => paintHall(density, {
  level: 'alcoba',
  walls: [{ art: 'salon', flip: true }, { art: 'camara' }, { art: 'salon' }, { art: 'salon', flip: true }],
  wallH: 398,
  fires: { salon: SALON, camara: CAMARA },
  floor: 'suelo-torre',
  gloom: 0.7,
  tint: veil('rgba(58,74,128,.3)', 'soft-light'),
  front(ctx, camX, time) { motes(ctx, camX, time, '#a8b8e0', 18, 10); },
});

/** La sala del trono: todo encendido. */
export const paintThrone = (density: number): Scene => paintHall(density, {
  level: 'trono',
  walls: [{ art: 'salon' }, { art: 'salon', flip: true }, { art: 'salon' }, { art: 'camara' }, { art: 'salon', flip: true }],
  wallH: 398,
  fires: { salon: SALON, camara: CAMARA },
  floor: 'suelo-torre',
  gloom: 0.4,
  tint: veil('rgba(236,150,70,.34)', 'soft-light'),
  front(ctx, camX, time) { motes(ctx, camX, time, '#f0b870', 30, 20); },
});

/** Piezas sueltas de las láminas `asedio`, `ejercitos` y `campamento`. */
const SIEGE = {
  tent: [26, 70, 618, 424], catapult: [672, 184, 504, 302], wagon: [1212, 168, 558, 310], stakes: [80, 654, 520, 302], banner: [804, 512, 190, 462],
} as const satisfies Record<string, Box>;
const ARMY = { pavilion: [44, 50, 566, 446], tent: [634, 224, 586, 268], banner: [1396, 48, 170, 436], stone: [1338, 566, 322, 392] } as const satisfies Record<string, Box>;
const TREE: Box = [612, 464, 398, 392];

type Place<T> = readonly [piece: keyof T, x: number, size: number, flip?: boolean];
const place = <T extends Record<string, Box>>(ctx: Ctx, img: HTMLCanvasElement, pieces: T, all: readonly Place<T>[]): void => {
  for (const [name, x, size, flip] of all) prop(ctx, img, pieces[name]!, x, size, flip);
};

/** La muralla: hiladas del pretil, unas sobre otras, y almenas. */
const WALL: Box = [56, 88, 1488, 216];
const COURSE = 92;
const COURSES = 3;
const WALL_FROM = 2330;
function rampart(ctx: Ctx, stone: HTMLCanvasElement, x0: number, end: number): void {
  if (x0 + CHUNK < WALL_FROM) return;
  const w = (WALL[2] * COURSE) / WALL[3];
  const foot = GROUND + 6;
  for (let row = 0; row < COURSES; row++) {
    for (let i = -1; WALL_FROM + i * w < end; i++) {
      const x = WALL_FROM + i * w - (row % 2) * w * 0.4;
      ctx.save();
      ctx.beginPath(); ctx.rect(WALL_FROM, 0, end, foot); ctx.clip();
      ctx.drawImage(stone, ...WALL, x, foot - (row + 1) * COURSE, w + 0.6, COURSE + 0.6);
      ctx.restore();
    }
  }
  const top = foot - COURSES * COURSE;
  for (let x = WALL_FROM; x < end; x += 104) ctx.drawImage(stone, WALL[0] + ((x * 3) % 1100), WALL[1], 150, 104, x, top - 42, 62, 43);
  // Un torreón cierra la esquina.
  ctx.drawImage(art('porton'), ...POST, WALL_FROM - 62, top - 96, 124, foot - top + 100);
  // De noche la piedra se come la luz: más oscura arriba.
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, top - 96, 0, foot);
  g.addColorStop(0, 'rgba(14,12,20,.62)'); g.addColorStop(0.6, 'rgba(14,12,20,.3)'); g.addColorStop(1, 'rgba(10,8,14,.6)');
  ctx.fillStyle = g;
  ctx.fillRect(WALL_FROM - 62, top - 96, end - WALL_FROM + 62, foot - top + 100);
  ctx.restore();
}

const DOOR: Box = [67, 149, 338, 653];
const POST: Box = [864, 97, 208, 708];
let gate: Keep | null = null;
/** La puerta de Shamar: dos hojas entre dos pilares. */
export function gateKeep(): Keep {
  if (gate) return gate;
  const img = art('porton');
  const [c, ctx] = makeCanvas(860, 708);
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) { ctx.translate(860, 0); ctx.scale(-1, 1); }
    ctx.drawImage(img, ...DOOR, 92, 55, 338.5, 653);
    ctx.drawImage(img, ...POST, 0, 0, 170, 708);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, 0, 0, 708);
  g.addColorStop(0, 'rgba(14,10,16,.42)'); g.addColorStop(0.6, 'rgba(14,10,16,.16)'); g.addColorStop(1, 'rgba(10,7,12,.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 860, 708);
  return gate = { name: 'Puerta', image: c, w: 390, h: 321 };
}

export function paintGates(density: number): Scene {
  warmPuppets('shamar');
  const { width, ward } = LEVELS.shamar;
  const sky = art('cielo-frontera');
  const city = distant(art('castillo'), 'rgba(36,26,38,.3)', 'rgba(26,18,28,.6)');
  const fields = distant(art('campos'), 'rgba(30,20,30,.3)', 'rgba(16,12,18,.55)');
  const mud = art('suelo-aldea');
  const camp = dusk(art('asedio'), [[70, 494], [512, 974]], 0.75);
  const stone = dusk(art('pretil'), [[88, 304], [382, 862]], 0.4);
  const fieldsH = 270;
  const fieldsW = (fields.width * fieldsH) / fields.height;
  const near = inChunks(width, density, (ctx, x0) => {
    paintTrail(ctx, mud, x0);
    place(ctx, camp, SIEGE, [['tent', 30, 0.62], ['banner', 430, 0.6], ['wagon', 600, 0.6], ['stakes', 980, 0.44], ['catapult', 1240, 0.62], ['tent', 1580, 0.62, true], ['banner', 1990, 0.6], ['stakes', 2110, 0.44]]);
    for (const x of HEARTHS) shadow(ctx, x - 80, 160);
    rampart(ctx, stone, x0, width);
    shadow(ctx, ward! - 200, 400);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 20 + p * 230, 176, 1230, 400, 0, 0, VIEW_W, 250);
      const w = 420 + p * 380;
      const h = (w * city.height) / city.width;
      ctx.drawImage(city, 700 - p * 240 - w / 2, GROUND - 92 - h * 0.78, w, h);
      const off = (camX * 0.3) % fieldsW;
      for (let x = -off; x < VIEW_W; x += fieldsW) ctx.drawImage(fields, x, GROUND + 26 - fieldsH, fieldsW + 0.5, fieldsH);
      near(ctx, camX);
      for (const x of HEARTHS) hearth(ctx, x - camX, time + x);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#f0a060', 40, 34); vignette(ctx); },
  };
}
const HEARTHS = [900, 1530, 2470];

const PYRES = [560, 1580, 3300];
/** Una llanura abierta entre dos ejércitos, con el cielo ardiendo. */
export function paintPlain(density: number): Scene {
  warmPuppets('shamu');
  const { width } = LEVELS.shamu;
  const sky = art('cielo-estepa');
  const hills = distant(art('colinas'), 'rgba(40,18,24,.24)', 'rgba(20,12,16,.5)');
  const ground = art('suelo-estepa');
  const own = dusk(art('ejercitos'), [[50, 496], [538, 962]], 0.8);
  const theirs = dusk(art('asedio'), [[70, 494], [512, 974]], 0.8);
  const wild = dusk(art('campamento'), [[76, 440], [464, 856]]);
  const hillsH = 226;
  const hillsW = (hills.width * hillsH) / hills.height;
  const near = inChunks(width, density, (ctx, x0) => {
    paintTrail(ctx, ground, x0);
    place(ctx, own, ARMY, [['pavilion', 40, 0.62], ['banner', 400, 0.62], ['tent', 640, 0.62], ['banner', 1040, 0.62], ['stone', 2060, 0.56], ['stone', 2900, 0.5, true]]);
    prop(ctx, wild, TREE, 1240, 0.7);
    prop(ctx, wild, TREE, 2520, 0.74, true);
    place(ctx, theirs, SIEGE, [['stakes', 1720, 0.44], ['stakes', 2290, 0.44, true], ['banner', 3080, 0.6], ['catapult', 3390, 0.62, true], ['tent', 3730, 0.62, true], ['banner', 4140, 0.6]]);
    for (const x of PYRES) shadow(ctx, x - 80, 160);
  });
  return {
    stormy: true,
    draw(ctx, camX, time, flash) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 250 - p * 230, 60, 1230, sky.height - 60, 0, 0, VIEW_W, 268);
      if (flash > 0) { ctx.fillStyle = `rgba(200,230,190,${flash * 0.3})`; ctx.fillRect(0, 0, VIEW_W, 268); }
      const off = (camX * 0.3) % hillsW;
      for (let x = -off; x < VIEW_W; x += hillsW) ctx.drawImage(hills, x, GROUND + 34 - hillsH, hillsW + 0.5, hillsH);
      near(ctx, camX);
      for (const x of PYRES) hearth(ctx, x - camX, time + x);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#e8a070', 36, 40); vignette(ctx); },
  };
}
