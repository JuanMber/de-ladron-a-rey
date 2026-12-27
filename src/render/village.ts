import { LEVELS } from '../sim/levels';
import type { Ward } from '../sim/types';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { blaze, flicker, glow, lamp } from './blaze';
import { distant } from './fortress';
import { puff, PUFFS, stampAt } from './brush';
import { foreground, mist, swaying, type Sway } from './air';
import { detail, FONT, INK } from './look';
import { dusk, hearth, paintTrail, prop, shadow, type Box } from './outdoor';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { GROUND, inChunks, motes, regrade, type Scene, VIEW_H, vignette } from './scene';

type Ctx = CanvasRenderingContext2D;

const LEVEL_W = LEVELS.aldea.width;

/** Piezas de `aldea`, en las coordenadas de la lámina guardada. */
const PROPS = {
  hut: [636, 184, 528, 300],
  long: [1184, 164, 584, 324],
  wheat: [52, 656, 538, 278],
  fence: [632, 726, 534, 202],
  cart: [1230, 612, 516, 320],
} as const satisfies Record<string, Box>;
const BARN: Box = [44, 76, 566, 408];
const BARN_SIZE = 0.82;
const SIZE: Record<keyof typeof PROPS, number> = { hut: 0.86, long: 0.86, wheat: 0.42, fence: 0.42, cart: 0.56 };

/** Qué hay en cada sitio; lo de después tapa a lo de antes. `true`: volteado. */
const PLACES: readonly (readonly [keyof typeof PROPS, number, boolean?])[] = [
  ['wheat', -60], ['wheat', 130, true], ['wheat', 320], ['fence', -20], ['fence', 190],
  ['cart', 520], ['wheat', 800], ['wheat', 990, true], ['fence', 860],
  ['hut', 1140], ['long', 1660], ['cart', 2190, true], ['fence', 2060],
  ['hut', 3010, true],
];
const HEARTHS = [1625, 2470];

/** Con el mismo anochecer para las casas y para el granero. */
let pieces: HTMLCanvasElement | null = null;
const village = (): HTMLCanvasElement => pieces ??= dusk(art('aldea'), [[76, 486], [612, 934]], 0.78);

/** Las espigas, que el viento peina. Donde hay valla delante, solo lo que asoma por encima. */
const EARS: readonly Sway[] = PLACES.filter(([name]) => name === 'wheat').map(([, x]) => ({ x, y: GROUND - 108, w: 226, h: x === 320 ? 92 : 34, held: 'bottom', reach: 6, pace: 1.6 }));
const GRASS: readonly (readonly [number, number])[] = [40, 150, 900, 1010, 1130, 2200, 2310, 3300, 3420, 4300, 4420, 5100].map((x, i) => [x, 0.8 + (i % 3) * 0.16]);

export function paintVillage(density: number): Scene {
  warmPuppets('aldea');
  // Tarde dorada. Según arde el granero, el cielo y la aldea entera se vuelven rojos.
  const sky = distant(art('cielo-alba'), 'rgba(150,92,34,.42)', 'rgba(255,196,96,.12)', 'rgba(232,166,74,.86)');
  const fields = distant(art('campos'), 'rgba(226,164,74,.2)', 'rgba(70,40,14,.16)');
  const blood = distant(art('cielo-frontera'), 'rgba(70,10,10,.35)', 'rgba(255,60,20,.16)');
  let heat = 0;
  let aim = 0;
  const ground = art('suelo-aldea');
  const fieldsH = 292;
  const fieldsW = (fields.width * fieldsH) / fields.height;
  const near = inChunks(LEVEL_W, density, (ctx, x0) => {
    paintTrail(ctx, ground, x0);
    for (const [name, x, flip] of PLACES) prop(ctx, village(), PROPS[name], x, SIZE[name], flip);
    for (const x of HEARTHS) shadow(ctx, x - 80, 160);
    const w = BARN[2] * BARN_SIZE;
    shadow(ctx, LEVELS.aldea.ward! - w / 2 - 8, w + 16);
    regrade(ctx, '#f2c987', 'soft-light', 0.62);
  });
  const ears = swaying(near, EARS);
  return {
    stormy: false,
    heat(burnt) { aim = Math.min(1, burnt * 1.5); },
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (LEVEL_W - VIEW_W));
      // El resplandor del ocaso queda justo encima de las colinas.
      ctx.drawImage(sky, 20 + p * 230, 190, 1230, 370, 0, 0, VIEW_W, 232);
      heat += (aim - heat) * 0.03;
      if (heat > 0.01) { ctx.globalAlpha = heat; ctx.drawImage(blood, 20 + p * 230, 190, 1230, 370, 0, 0, VIEW_W, 232); ctx.globalAlpha = 1; }
      // El sol, ya detrás de las colinas: enciende el horizonte y tarda en irse.
      if (detail.fine) glow(ctx, 640 - p * 260, 206, 1150, 250, 0.2 + 0.02 * Math.sin(time * 0.4));
      const off = (camX * 0.3) % fieldsW;
      for (let x = -off; x < VIEW_W; x += fieldsW) ctx.drawImage(fields, x, GROUND + 26 - fieldsH, fieldsW + 0.5, fieldsH);
      if (detail.fine) mist(ctx, camX, time, [246, 158, 92], GROUND - 74, 120, 0.2, 0.45, 5);
      near(ctx, camX);
      if (detail.fine) { ears(ctx, camX, time); mist(ctx, camX, time, [196, 118, 74], GROUND + 6, 62, 0.13, 1, 11); }
      for (const x of HEARTHS) hearth(ctx, x - camX, time + x);
    },
    front(ctx, camX, time) {
      if (detail.fine) foreground(ctx, camX, time, GRASS);
      if (heat > 0.01) {
        ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = heat * 0.5; ctx.fillStyle = '#e8694a'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
      motes(ctx, camX, time, heat > 0.4 ? '#ff8a4a' : '#f6d08a', 34, 14 + heat * 30);
      vignette(ctx);
    },
  };
}

type Spot = readonly [dx: number, dy: number, size: number];
/** Por dónde prende el granero, por orden. Desde el centro de su base, en pantalla. */
const SPOTS: readonly Spot[] = [
  [-172, 0, 1.3], [166, 0, 1.3], [-158, -146, 1.7], [150, -142, 1.7], [-52, -122, 1.3], [62, -124, 1.3],
  [4, -214, 1.7], [-112, -218, 1.8], [116, -216, 1.8], [2, -8, 1.9],
];

/** Lo que se defiende: su dibujo, su tamaño en pantalla y su nombre. */
export interface Keep { name: string; image: HTMLCanvasElement; w: number; h: number; /** Cómo queda si se pierde; si no la hay, se carboniza. */ ruin?: HTMLCanvasElement; /** Por dónde prende. */ spots?: readonly Spot[] }
let barn: Keep | null = null;
export function barnKeep(): Keep {
  if (barn) return barn;
  const [x, y, w, h] = BARN;
  const [c, ctx] = makeCanvas(w, h);
  ctx.drawImage(village(), x, y, w, h, 0, 0, w, h);
  return barn = { name: 'Granero', image: c, w: w * BARN_SIZE, h: h * BARN_SIZE };
}

const charred = new WeakMap<Keep, HTMLCanvasElement>();
/** Lo mismo, ya carbonizado: se va viendo según arde. */
function cinder(keep: Keep): HTMLCanvasElement {
  const old = charred.get(keep);
  if (old) return old;
  const { width: w, height: h } = keep.image;
  const [c, ctx] = makeCanvas(w, h);
  ctx.drawImage(keep.image, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(12,8,9,.8)';
  ctx.fillRect(0, 0, w, h);
  charred.set(keep, c);
  return c;
}

/** El granero o la puerta, y cuánto fuego lleva encima. */
export function drawKeep(ctx: Ctx, keep: Keep, ward: Ward, camX: number, time: number, watched: boolean): void {
  const x = ward.x - camX;
  if (x < -330 || x > VIEW_W + 330) return;
  const y = GROUND + ward.z;
  const { w, h } = keep;
  ctx.drawImage(keep.image, x - w / 2, y - h, w, h);
  const burnt = 1 - ward.hp / ward.maxHp;
  // Las llamas dicen lo que arde ahora; lo negro, lo que ya se ha perdido.
  const lit = ward.hp <= 0 ? 1 : Math.min(1, ward.fire / 26);
  if (burnt > 0 || lit > 0) {
    ctx.globalAlpha = Math.min(1, burnt * (keep.ruin ? 1.5 : 1.1));
    ctx.drawImage(keep.ruin ?? cinder(keep), x - w / 2, y - h, w, h);
    ctx.globalAlpha = 1;
    const beat = flicker(time);
    lamp(x, y - 90, 460, 'fire', 1.25 * lit * beat);
    glow(ctx, x, y - 130, 620, 520, 0.3 * lit * beat);
    glow(ctx, x, y + 24, 620, 90, 0.3 * lit * beat);
    // El humo, detrás de las llamas.
    for (let i = 0; i < 6; i++) {
      const k = (time * 0.16 + i / 6) % 1;
      const size = 70 + k * 130;
      ctx.globalAlpha = Math.min(1, k * 5) * (1 - k) * 0.6 * Math.min(1, burnt * 1.2 + lit);
      stampAt(ctx, puff('soot', i % PUFFS), x + ((i * 5) % 6 - 2.5) * 58 + k * 60, y - h * 0.62 - k * 190, size, size);
    }
    ctx.globalAlpha = 1;
    const spots = keep.spots ?? SPOTS;
    for (const [i, [dx, dy, size]] of spots.entries()) {
      const k = Math.min(1, lit * spots.length - i);
      if (k > 0) blaze(ctx, x + dx, y + dy, time + i * 1.7, size * (0.4 + k * 0.6 + lit * 0.25), 'fire', 20);
    }
  }
  if (!watched) return;
  // Por debajo de los consejos, por alto que sea lo que se defiende.
  const top = Math.max(222, y - h * 0.86);
  ctx.fillStyle = 'rgba(12,8,10,.85)'; ctx.fillRect(x - 72, top, 144, 10);
  ctx.fillStyle = burnt > 0.6 ? '#e0552f' : INK.brass; ctx.fillRect(x - 70, top + 2, 140 * (1 - burnt), 6);
  ctx.font = `600 18px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK.night; ctx.lineWidth = 4; ctx.strokeText(keep.name, x, top - 7);
  ctx.fillStyle = INK.bone; ctx.fillText(keep.name, x, top - 7);
}
