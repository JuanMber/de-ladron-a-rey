import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { dusk, hearth, paintTrail, prop, shadow, type Box } from './outdoor';
import { warmPuppets } from './puppet';
import { GROUND, motes, vignette, type Scene } from './scene';
import { inChunks } from './themes';

const LEVEL_W = LEVELS.caravana.width;

/** Piezas de `campamento`, en las coordenadas de la lámina guardada. */
const PROPS = {
  yurt: [46, 76, 488, 356],
  tent: [562, 122, 490, 312],
  covered: [1056, 102, 540, 326],
  loaded: [70, 552, 532, 296],
  tree: [612, 464, 398, 392],
} as const satisfies Record<string, Box>;
/** Todas las piezas comparten escala: un carro cubierto levanta más que un hombre. */
const SIZE = 0.68;

/** Qué hay en cada sitio, de izquierda a derecha. `true`: volteado. */
const CAMP: readonly (readonly [keyof typeof PROPS, number, boolean?])[] = [
  ['tree', 60], ['covered', 420], ['yurt', 830], ['tent', 1290], ['loaded', 1660, true],
  ['covered', 2150, true], ['tree', 2500, true], ['yurt', 2790, true], ['tent', 3240, true], ['tree', 3570],
  ['loaded', 3790], ['covered', 4130, true], ['loaded', 4590], ['yurt', 4910],
];
const HEARTHS = [1225, 2085, 3185, 4540];

export function paintSteppe(density: number): Scene {
  warmPuppets('caravana');
  const sky = art('cielo-estepa');
  const hills = art('colinas');
  const ground = art('suelo-estepa');
  const props = dusk(art('campamento'), [[76, 440], [464, 856]]);
  const hillsH = 246;
  const hillsW = (hills.width * hillsH) / hills.height;
  const near = inChunks(LEVEL_W, density, (ctx, x0) => {
    paintTrail(ctx, ground, x0);
    for (const [name, x, flip] of CAMP) prop(ctx, props, PROPS[name], x, SIZE, flip);
    for (const x of HEARTHS) shadow(ctx, x - 80, 160);
  });
  return {
    stormy: false,
    painted: true,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (LEVEL_W - VIEW_W));
      ctx.drawImage(sky, 20 + p * 230, 96, 1230, sky.height - 96, 0, 0, VIEW_W, 258);
      const off = (camX * 0.3) % hillsW;
      for (let x = -off; x < VIEW_W; x += hillsW) ctx.drawImage(hills, x, GROUND + 34 - hillsH, hillsW + 0.5, hillsH);
      near(ctx, camX);
      for (const x of HEARTHS) hearth(ctx, x - camX, time + x);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#f0b070', 34, 26); vignette(ctx); },
  };
}
