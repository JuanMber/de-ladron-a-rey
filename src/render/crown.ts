import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { flicker, blaze, glow, lamp } from './blaze';
import { mist, shaft, type Sway } from './air';
import { distant } from './fortress';
import { detail, rgba, type Rgb } from './look';
import { paintHall, type Fire, type Swap } from './hall';
import { dusk, hearth, paintTrail, prop, shadow, type Box } from './outdoor';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, inChunks, motes, type Scene, vignette } from './scene';
import type { Keep } from './village';

/** Los cuatro sitios de la etapa de rey: el palacio, la alcoba y el trono por dentro; Shamar y Shamu a cielo abierto. */

type Ctx = CanvasRenderingContext2D;

/** Los hacheros y la chimenea, donde están pintados en cada lámina. */
const FIRES = {
  palacio: [{ x: 388, y: 227, hue: 'fire', size: 0.72 }, { x: 616, y: 227, hue: 'fire', size: 0.72 }],
  trono: [{ x: 304, y: 227, hue: 'fire', size: 0.72 }, { x: 695, y: 227, hue: 'fire', size: 0.72 }],
  alcoba: [{ x: 772, y: 357, hue: 'fire', size: 0.5 }],
} as const satisfies Record<string, readonly Fire[]>;

/** Los estandartes del león y la cortina de la cama. */
const CLOTH = {
  palacio: [{ x: 438, y: 52, w: 124, h: 258, held: 'top', reach: 4, pace: 0.9 }],
  trono: [{ x: 144, y: 52, w: 122, h: 258, held: 'top', reach: 4, pace: 0.9 }, { x: 732, y: 52, w: 122, h: 258, held: 'top', reach: 4, pace: 0.8 }],
  alcoba: [{ x: 284, y: 0, w: 164, h: 236, held: 'both', reach: 5, pace: 0.8 }],
} as const satisfies Partial<Record<string, readonly Sway[]>>;
/** Claridad que entra por ventanas altas: dónde da en el suelo. */
const beams = (color: Rgb, alpha: number, at: readonly number[]) => (ctx: Ctx, camX: number, time: number): void => {
  if (!detail.fine) return;
  for (const x of at) {
    shaft(ctx, x - camX, time, color, alpha);
    if (x - camX > -200 && x - camX < VIEW_W + 200) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(color, alpha * 0.55); ctx.beginPath(); ctx.ellipse(x - camX - 8, GROUND + 62, 104, 20, 0, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  }
};

/** Un velo de color sobre un tramo entero. */
const veil = (color: string, mode: GlobalCompositeOperation) => (ctx: Ctx, x0: number): void => {
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = color;
  ctx.fillRect(x0, 0, CHUNK, 540);
  ctx.restore();
};

/** Las dos hojas de la puerta, y un tablón de ellas, que tumbado hace de tranca. */
const LEAVES = [144, 133, 163, 239] as const;
const PLANK = [286, 175, 17, 170] as const;
/** La tranca, cruzada sobre sus dos hierros. */
const barred = (spot: string, chunk: number, until?: true): Swap => ({
  spot, chunk, ...(until && { until }), box: [122, 216, 208, 62],
  paint(ctx, img) {
    const k = [img.width / CHUNK, img.height / 398] as const;
    const [x, y, w, h] = PLANK;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
    ctx.fillStyle = '#1a1210';
    ctx.fillRect(128, 233, 196, 27);
    ctx.shadowColor = 'transparent';
    ctx.translate(130, 258); ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, x * k[0], y * k[1], w * k[0], h * k[1], 0, 0, 23, 192);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,206,150,.16)'; ctx.fillRect(130, 235, 192, 4);
    for (const at of [156, 282]) {
      ctx.fillStyle = '#17130f'; ctx.fillRect(at - 1, 226, 15, 41);
      ctx.fillStyle = '#5c4a36'; ctx.fillRect(at + 1, 228, 11, 37);
      ctx.fillStyle = '#8d7452'; ctx.fillRect(at + 1, 228, 3, 37);
    }
  },
});
/** Abierta: las hojas hacia dentro, de canto, y al fondo una luz. */
const opened = (spot: string, chunk: number): Swap => ({
  spot, chunk, box: [140, 128, 172, 250],
  paint(ctx, img) {
    const k = [img.width / CHUNK, img.height / 398] as const;
    const [x, y, w, h] = LEAVES;
    const dark = ctx.createRadialGradient(x + w / 2, y + h, 10, x + w / 2, y + h, h);
    dark.addColorStop(0, '#5a3a22'); dark.addColorStop(0.5, '#22160f'); dark.addColorStop(1, '#070506');
    ctx.fillStyle = dark;
    ctx.fillRect(x, y, w, h);
    for (const [from, at] of [[x, x], [x + w / 2, x + w - 26]] as const) {
      ctx.drawImage(img, from * k[0], y * k[1], (w / 2) * k[0], h * k[1], at, y, 26, h);
      ctx.fillStyle = 'rgba(6,4,6,.5)'; ctx.fillRect(at, y, 26, h);
    }
  },
});
/** La percha, vacía: el muro de al lado tapa el hueco y queda el palo. */
const undressed: Swap = {
  spot: 'arnes', chunk: 2, box: [124, 164, 114, 184],
  paint(ctx, img) {
    const k = [img.width / CHUNK, img.height / 398] as const;
    const copy = (x: number, y: number, w: number, h: number, dx: number, dy: number, dw: number, dh: number, flip = false): void => {
      ctx.save(); ctx.translate(flip ? dx + dw : dx, dy); if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, x * k[0], y * k[1], w * k[0], h * k[1], 0, 0, dw + 0.5, dh); ctx.restore();
    };
    copy(56, 205, 46, 136, 127, 205, 54, 136); copy(56, 205, 46, 136, 180, 205, 53, 136, true);
    copy(56, 150, 46, 38, 164, 164, 40, 24);
    copy(206, 187, 14, 19, 143, 187, 66, 19);
    ctx.fillStyle = '#120d0b'; ctx.fillRect(176, 204, 14, 140); ctx.fillRect(150, 214, 66, 12);
    ctx.fillStyle = '#4a3323'; ctx.fillRect(178, 204, 10, 140); ctx.fillRect(152, 216, 62, 8);
    ctx.fillStyle = 'rgba(214,160,110,.22)'; ctx.fillRect(178, 204, 3, 140); ctx.fillRect(152, 216, 62, 2);
  },
};
const outline = (ctx: Ctx): void => { ctx.beginPath(); for (const [x, y] of [[863, 306], [889, 302], [913, 307], [917, 338], [912, 362], [897, 388], [882, 377], [869, 358], [863, 336]] as const) ctx.lineTo(x, y); ctx.closePath(); };
/** El escudo, sin el paño: el bronce entero, pulido. */
const bared: Swap = {
  spot: 'espejo', chunk: 3, box: [742, 290, 186, 104],
  paint(ctx, img) {
    const k = [img.width / CHUNK, img.height / 398] as const;
    const copy = (x: number, y: number, w: number, h: number, dx: number, dy: number, flip = false, wide = w): void => {
      ctx.save(); ctx.translate(flip ? dx + wide : dx, dy); if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, x * k[0], y * k[1], w * k[0], h * k[1], 0, 0, wide + 0.5, h); ctx.restore();
    };
    // El muro vuelve donde caía el paño, que se queda hecho un ovillo en el suelo.
    ctx.save();
    ctx.beginPath(); ctx.moveTo(802, 292); ctx.lineTo(890, 292); ctx.lineTo(884, 330); ctx.lineTo(868, 372);
    for (const [x, y] of [[858, 371], [846, 376], [832, 370], [818, 374], [804, 368]] as const) ctx.lineTo(x, y);
    ctx.closePath(); ctx.clip();
    copy(774, 292, 48, 36, 822, 292, true, 68); copy(738, 328, 58, 50, 802, 328, false, 66);
    ctx.restore();
    // La esquina que tapaba es como la otra.
    ctx.save(); outline(ctx); ctx.clip(); copy(889, 300, 28, 34, 861, 300, true); ctx.restore();
    ctx.strokeStyle = 'rgba(20,14,12,.8)'; ctx.lineWidth = 1.6; outline(ctx); ctx.stroke();
    const shine = ctx.createLinearGradient(862, 300, 922, 388);
    shine.addColorStop(0, 'rgba(255,240,206,.8)'); shine.addColorStop(0.45, 'rgba(255,214,140,.3)'); shine.addColorStop(0.55, 'rgba(255,246,224,.8)'); shine.addColorStop(1, 'rgba(200,140,70,.25)');
    ctx.save();
    outline(ctx); ctx.clip();
    ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = shine; ctx.fillRect(850, 290, 80, 104);
    ctx.restore();
  },
};

/** El palacio de noche: casi a oscuras, con pocas luces. */
export const paintChamber = (density: number): Scene => paintHall(density, {
  level: 'alcoba',
  walls: [{ art: 'palacio' }, { art: 'palacio', flip: true }, { art: 'alcoba' }, { art: 'palacio' }],
  wallH: 398,
  fires: FIRES,
  floor: 'suelo-torre',
  gloom: 0.5,
  swaps: [barred('puerta1', 0), barred('puerta2', 1), undressed],
  tint: veil('rgba(58,74,128,.3)', 'soft-light'),
  cloth: CLOTH,
  alive: beams([112, 146, 226], 0.13, [240, 1060, 1720, 2480, 3300, 3860]),
  front(ctx, camX, time) { motes(ctx, camX, time, '#a8b8e0', 18, 10); },
});

/** La sala del trono: todo encendido. */
export const paintThrone = (density: number): Scene => paintHall(density, {
  level: 'trono',
  walls: [{ art: 'palacio' }, { art: 'palacio', flip: true }, { art: 'palacio' }, { art: 'trono' }, { art: 'palacio', flip: true }],
  wallH: 398,
  fires: FIRES,
  floor: 'suelo-torre',
  gloom: 0.25,
  swaps: [barred('leal1', 1, true), opened('leal1', 1), barred('leal2', 2, true), opened('leal2', 2), bared],
  tint: veil('rgba(236,160,90,.2)', 'soft-light'),
  cloth: CLOTH,
  alive: beams([255, 206, 130], 0.12, [420, 1480, 2560, 3520, 4300]),
  front(ctx, camX, time) { motes(ctx, camX, time, '#f0b870', 30, 20); },
});

/** Piezas sueltas de cada lámina, en las coordenadas de la guardada. */
const KOTH = {
  tent: [42, 58, 584, 433], ram: [669, 161, 518, 319], wagon: [1192, 204, 544, 279],
  banner: [250, 531, 166, 435], rack: [721, 567, 358, 399], brazier: [1300, 745, 338, 219],
} as const satisfies Record<string, Box>;
const DEAD = {
  stones: [38, 80, 584, 412], altar: [647, 206, 505, 270], cart: [1214, 171, 541, 337],
  mound: [38, 622, 620, 338], tree: [705, 540, 451, 418], grave: [1138, 751, 619, 210],
} as const satisfies Record<string, Box>;
const ARMY = { pavilion: [44, 50, 566, 446], tent: [634, 224, 586, 268], banner: [1396, 48, 170, 436] } as const satisfies Record<string, Box>;
const kothCamp = (): HTMLCanvasElement => dusk(art('campamento-koth'), [[58, 491], [531, 966]], 0.7);

/** Los braseros de Koth: la pieza y la lumbre sobre las ascuas. `x`, su centro. */
const PAN = 0.42;
const pan = (x: number): Place<typeof KOTH> => ['brazier', x - (KOTH.brazier[2] * PAN) / 2, PAN];
function embers(ctx: Ctx, x: number, time: number): void {
  if (x < -240 || x > VIEW_W + 240) return;
  const y = GROUND + 9 - (KOTH.brazier[3] - 62) * PAN;
  const beat = flicker(time);
  lamp(x, y, 300, 'fire', beat);
  glow(ctx, x, y - 10, 300, 260, 0.2 * beat);
  glow(ctx, x, GROUND + 26, 320, 66, 0.2 * beat);
  blaze(ctx, x, y, time, 0.72, 'fire', 26);
}

type Place<T> = readonly [piece: keyof T, x: number, size: number, flip?: boolean];
const place = <T extends Record<string, Box>>(ctx: Ctx, img: HTMLCanvasElement, pieces: T, all: readonly Place<T>[]): void => {
  for (const [name, x, size, flip] of all) prop(ctx, img, pieces[name]!, x, size, flip);
};

/** Piezas de `muralla`. El lienzo empieza y acaba en media almena, y así se repite. */
const RAMPART = { wall: [133, 141, 934, 345], tower: [1264, 45, 311, 443], gate: [131, 550, 638, 440], broken: [1030, 550, 639, 440] } as const satisfies Record<string, Box>;
const STONE = 0.7;
const WALL_FROM = 2150;
/** La esquina de la ciudad y la torre del otro lado de la puerta. */
const TOWERS = [WALL_FROM - 20, 3080];
let city: HTMLCanvasElement | null = null;
/** De noche la piedra se come la luz: más oscura arriba y al pie. */
const stones = (): HTMLCanvasElement => city ??= dusk(art('muralla'), [[45, 488], [550, 990]], 0.62);
function rampart(ctx: Ctx, x0: number, end: number): void {
  if (x0 + CHUNK < WALL_FROM - 40) return;
  const foot = GROUND + 6;
  const [w, h] = [RAMPART.wall[2] * STONE, RAMPART.wall[3] * STONE];
  shadow(ctx, WALL_FROM - 60, end - WALL_FROM + 200);
  for (let x = WALL_FROM + 60; x < end; x += w) ctx.drawImage(stones(), ...RAMPART.wall, x, foot - h, w + 0.6, h);
  for (const x of TOWERS) {
    const [tw, th] = [RAMPART.tower[2] * STONE, RAMPART.tower[3] * STONE];
    ctx.drawImage(stones(), ...RAMPART.tower, x, foot + 3 - th, tw, th);
  }
}

/** Prende la madera, y acaba saliendo por entre las almenas. */
const KINDLING = [
  [-86, -10, 1.3], [84, -12, 1.3], [-20, -6, 1.5], [44, -92, 1.4], [-70, -96, 1.5], [98, -118, 1.2], [4, -130, 1.6], [-104, -170, 1.2], [60, -176, 1.5], [-30, -236, 1.5],
] as const;
let gate: Keep | null = null;
/** La puerta de Shamar, entera y reventada. */
export function gateKeep(): Keep {
  if (gate) return gate;
  const piece = ([x, y, w, h]: Box): HTMLCanvasElement => {
    const [c, ctx] = makeCanvas(w, h);
    ctx.drawImage(stones(), x, y, w, h, 0, 0, w, h);
    return c;
  };
  return gate = { name: 'Puerta', image: piece(RAMPART.gate), ruin: piece(RAMPART.broken), spots: KINDLING, w: RAMPART.gate[2] * STONE, h: RAMPART.gate[3] * STONE };
}

export function paintGates(density: number): Scene {
  warmPuppets('shamar');
  const { width, ward } = LEVELS.shamar;
  const sky = art('cielo-frontera');
  const city = distant(art('shamar'), 'rgba(36,26,38,.3)', 'rgba(26,18,28,.6)');
  const fields = distant(art('campos'), 'rgba(30,20,30,.3)', 'rgba(16,12,18,.55)');
  const mud = art('suelo-aldea');
  const camp = kothCamp();
  const fieldsH = 270;
  const fieldsW = (fields.width * fieldsH) / fields.height;
  const near = inChunks(width, density, (ctx, x0) => {
    paintTrail(ctx, mud, x0);
    place(ctx, camp, KOTH, [['tent', 40, 0.66], ['banner', 440, 0.62], ['rack', 570, 0.56], pan(PANS[0]!), ['wagon', 980, 0.62], ['tent', 1345, 0.66, true], pan(PANS[1]!), ['ram', 1790, 0.68], ['banner', 1700, 0.62]]);
    for (const x of HEARTHS) shadow(ctx, x - 80, 160);
    rampart(ctx, x0, width);
    shadow(ctx, ward! - 230, 460);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 20 + p * 230, 176, 1230, 400, 0, 0, VIEW_W, 250);
      const w = 600 + p * 420;
      const h = (w * city.height) / city.width;
      ctx.drawImage(city, 640 - p * 200 - w / 2, GROUND - 92 - h * 0.8, w, h);
      const off = (camX * 0.3) % fieldsW;
      for (let x = -off; x < VIEW_W; x += fieldsW) ctx.drawImage(fields, x, GROUND + 26 - fieldsH, fieldsW + 0.5, fieldsH);
      near(ctx, camX);
      for (const x of HEARTHS) hearth(ctx, x - camX, time + x);
      for (const x of PANS) embers(ctx, x - camX, time + x);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#f0a060', 40, 34); vignette(ctx); },
  };
}
const HEARTHS = [890, 2440];
const PANS = [800, 1260];

const PYRES = [560, 1990];
const COALS = [3130, 4010];
/** El cuenco del altar humea verde. */
const BOWL = { x: 3640 + 252 * 0.62, y: GROUND + 9 - 258 * 0.62 };
/** La fosa: dónde está su boca, y la losa que la tapa. */
const PIT = { x: 2390 + 262 * 0.54, y: GROUND + 9 - 118 * 0.54 };
const SLAB = [1236, 755, 232, 92] as const;
const SLAB_EDGE = [[0, 54], [147, 1], [223, 18], [223, 49], [82, 90], [0, 74]] as const;
/** Una llanura abierta entre dos ejércitos, con el cielo ardiendo. */
export function paintPlain(density: number): Scene {
  warmPuppets('shamu');
  const { width } = LEVELS.shamu;
  const sky = art('cielo-estepa');
  const hills = distant(art('colinas'), 'rgba(40,18,24,.24)', 'rgba(20,12,16,.5)');
  const ground = art('suelo-estepa');
  const own = dusk(art('ejercitos'), [[50, 496], [538, 962]], 0.8);
  const theirs = kothCamp();
  const dead = dusk(art('campo-muertos'), [[80, 508], [540, 961]], 0.7);
  const hillsH = 226;
  const hillsW = (hills.width * hillsH) / hills.height;
  const near = inChunks(width, density, (ctx, x0) => {
    paintTrail(ctx, ground, x0);
    place(ctx, own, ARMY, [['pavilion', 40, 0.62], ['banner', 400, 0.62], ['tent', 640, 0.62], ['banner', 1040, 0.62]]);
    place(ctx, dead, DEAD, [['mound', 1190, 0.56], ['cart', 1570, 0.6], ['tree', 2090, 0.74], ['grave', 2390, 0.54], ['mound', 2720, 0.56, true], ['stones', 3230, 0.7], ['altar', 3640, 0.62]]);
    place(ctx, theirs, KOTH, [['banner', 3085, 0.62], pan(COALS[0]!), ['tent', 3960, 0.62, true], ['banner', 3930, 0.62], pan(COALS[1]!)]);
    for (const x of PYRES) shadow(ctx, x - 80, 160);
  });
  return {
    stormy: true,
    draw(ctx, camX, time, flash, _cheer, is = () => false) {
      const p = Math.min(1, camX / (width - VIEW_W));
      ctx.drawImage(sky, 250 - p * 230, 60, 1230, sky.height - 60, 0, 0, VIEW_W, 268);
      if (flash > 0) { ctx.fillStyle = `rgba(200,230,190,${flash * 0.3})`; ctx.fillRect(0, 0, VIEW_W, 268); }
      const off = (camX * 0.3) % hillsW;
      for (let x = -off; x < VIEW_W; x += hillsW) ctx.drawImage(hills, x, GROUND + 34 - hillsH, hillsW + 0.5, hillsH);
      near(ctx, camX);
      for (const x of PYRES) hearth(ctx, x - camX, time + x);
      for (const x of COALS) embers(ctx, x - camX, time + x);
      const pit = PIT.x - camX;
      if (Math.abs(pit - VIEW_W / 2) < VIEW_W) {
        if (is('losa')) {
          ctx.save();
          ctx.translate(pit - 92, PIT.y - 36);
          ctx.scale(200 / SLAB[2], 72 / SLAB[3]);
          ctx.beginPath();
          for (const [x, y] of SLAB_EDGE) ctx.lineTo(x, y);
          ctx.closePath(); ctx.clip();
          ctx.drawImage(dead, ...SLAB, 0, 0, SLAB[2], SLAB[3]);
          ctx.restore();
        } else { lamp(pit, PIT.y - 10, 260, 'witch', 0.9 * flicker(time * 0.6)); glow(ctx, pit, PIT.y - 6, 250, 120, 0.5 * flicker(time * 0.6), 'witch'); glow(ctx, pit, PIT.y - 50, 130, 190, 0.25 * flicker(time * 0.9), 'witch'); }
      }
      if (!is('altar') && Math.abs(BOWL.x - camX - VIEW_W / 2) < VIEW_W) {
        lamp(BOWL.x - camX, BOWL.y, 280, 'witch', flicker(time * 0.7));
        glow(ctx, BOWL.x - camX, BOWL.y, 260, 220, 0.3 * flicker(time * 0.7), 'witch');
        blaze(ctx, BOWL.x - camX, BOWL.y + 8, time, 0.6, 'witch', 22);
      }
    },
    front(ctx, camX, time) {
      if (detail.fine) mist(ctx, camX, time, [104, 86, 110], GROUND + 128, 60, 0.2, 1.2, 12);
      motes(ctx, camX, time, '#e8a070', 36, 40);
      vignette(ctx);
    },
  };
}
