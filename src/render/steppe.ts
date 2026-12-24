import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { makeCanvas } from './paint';
import { warmPuppets } from './puppet';
import { GROUND, motes, VIEW_H, vignette, type Scene } from './scene';
import { inChunks } from './themes';

type Ctx = CanvasRenderingContext2D;
type Box = readonly [number, number, number, number];

const LEVEL_W = LEVELS.caravana.width;

/** Piezas de `campamento`, en las coordenadas de la lámina guardada. */
const PROPS = {
  yurt: [46, 76, 488, 356],
  tent: [562, 122, 490, 312],
  covered: [1056, 102, 540, 326],
  loaded: [70, 552, 532, 296],
  tree: [612, 464, 398, 392],
} as const satisfies Record<string, Box>;
const HEARTH: Box = [1150, 502, 294, 348];
/** Hasta aquí llega el caldero, que tapa las llamas. */
const POT = 232;
/** Todas las piezas comparten escala: un carro cubierto levanta más que un hombre. */
const SIZE = 0.68;
const HEARTH_SIZE = 0.5;

/** Qué hay en cada sitio, de izquierda a derecha. `true`: volteado. */
const CAMP: readonly (readonly [keyof typeof PROPS, number, boolean?])[] = [
  ['tree', 60], ['covered', 420], ['yurt', 830], ['tent', 1290], ['loaded', 1660, true],
  ['covered', 2150, true], ['tree', 2500, true], ['yurt', 2790, true], ['tent', 3240, true], ['tree', 3570],
  ['loaded', 3790], ['covered', 4130, true], ['loaded', 4590], ['yurt', 4910],
];
const HEARTHS = [1225, 2085, 3185, 4540];

export function paintSteppe(density: number): Scene {
  warmPuppets();
  const sky = art('cielo-estepa');
  const hills = art('colinas');
  const ground = art('suelo-estepa');
  const camp = art('campamento');
  const props = dusk(camp);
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
      for (const x of HEARTHS) hearth(ctx, camp, x - camX, time + x);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#f0b070', 34, 26); vignette(ctx); },
  };
}

/** Anochece: los pies de cada pieza, en penumbra, para que destaquen los personajes. */
function dusk(img: HTMLImageElement): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  for (const [top, bottom] of [[76, 440], [464, 856]] as const) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, 'rgba(44,24,34,.3)');
    g.addColorStop(0.5, 'rgba(26,16,24,.46)');
    g.addColorStop(1, 'rgba(12,8,12,.66)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, img.width, bottom - top);
  }
  return c;
}

function shadow(ctx: Ctx, x: number, w: number): void {
  ctx.save();
  ctx.translate(x + w / 2, GROUND + 5);
  ctx.scale(w / 2, 13);
  const g = ctx.createRadialGradient(0, 0, 0.35, 0, 0, 1);
  g.addColorStop(0, 'rgba(8,5,8,.72)');
  g.addColorStop(1, 'rgba(8,5,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function prop(ctx: Ctx, img: CanvasImageSource, [sx, sy, sw, sh]: Box, x: number, size: number, flip = false): void {
  const w = sw * size;
  const h = sh * size;
  shadow(ctx, x - 8, w + 16);
  ctx.save();
  ctx.translate(flip ? x + w : x, GROUND + 9 - h);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  ctx.restore();
}

function paintTrail(ctx: Ctx, img: HTMLImageElement, x0: number): void {
  const top = GROUND - 14;
  const h = VIEW_H - top;
  const w = 1010;
  for (let i = Math.floor(x0 / w); i * w < x0 + 1000; i++) ctx.drawImage(img, i * w, top, w + 0.5, h);
  // El borde se deshace en la hierba de las colinas.
  ctx.globalCompositeOperation = 'destination-out';
  const fade = ctx.createLinearGradient(0, top, 0, top + 20);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(x0, top, 1000, 20);
  ctx.globalCompositeOperation = 'source-atop';
  const shade = ctx.createLinearGradient(0, top, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(12,7,10,.62)');
  shade.addColorStop(0.3, 'rgba(14,8,10,.2)');
  shade.addColorStop(1, 'rgba(10,6,9,.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, top, 1000, h);
  ctx.globalCompositeOperation = 'source-over';
}

let blob: HTMLCanvasElement | null = null;
/** Mancha de luz suave: con unas cuantas subiendo se hace la hoguera. */
function ember(): HTMLCanvasElement {
  if (!blob) {
    const [c, g] = makeCanvas(64, 64);
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,186,104,1)');
    r.addColorStop(0.3, 'rgba(255,118,40,.8)');
    r.addColorStop(0.65, 'rgba(206,46,16,.3)');
    r.addColorStop(1, 'rgba(120,20,8,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    blob = c;
  }
  return blob;
}

function hearth(ctx: Ctx, img: HTMLImageElement, x: number, time: number): void {
  if (x < -260 || x > VIEW_W + 260) return;
  const [sx, sy, sw, sh] = HEARTH;
  const w = sw * HEARTH_SIZE;
  const h = sh * HEARTH_SIZE;
  const left = x - w / 2;
  const top = GROUND + 14 - h;
  const fire = ember();
  const base = top + 292 * HEARTH_SIZE;
  const beat = 0.86 + 0.14 * Math.sin(time * 11) * Math.sin(time * 7.3);
  ctx.drawImage(img, sx, sy, sw, sh, left, top, w, h);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.2 * beat;
  ctx.drawImage(fire, x - 190, base - 190, 380, 330);
  ctx.globalAlpha = 0.24 * beat;
  ctx.drawImage(fire, x - 210, GROUND - 12, 420, 78);
  for (let i = 0; i < 22; i++) {
    const k = (time * (0.9 + (i % 4) * 0.16) + i * 0.411) % 1;
    const side = ((i * 7) % 11) / 5 - 1;
    // Las del centro suben más: la hoguera acaba en punta.
    const s = (20 - Math.abs(side) * 6) * (1 - k * 0.8);
    ctx.globalAlpha = Math.min(1, k * 7) * (1 - k) * 0.75;
    ctx.drawImage(fire, x + side * 25 * (1 - k * 0.55) + Math.sin(time * 6 + i * 2) * 4 * k - s / 2, base - k * (74 - Math.abs(side) * 26) - s * 1.6, s, s * 2.2);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  // El caldero, a contraluz por delante de las llamas.
  ctx.drawImage(img, sx, sy, sw, POT, left, top, w, POT * HEARTH_SIZE);
}
