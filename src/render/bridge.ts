import { LEVELS } from '../sim/levels';
import { VIEW_W } from '../sim/world';
import { mist } from './air';
import { art } from './art';
import { distant } from './fortress';
import { detail } from './look';
import { dusk, hearth, paintTrail, prop, shadow, type Box } from './outdoor';
import { warmPuppets } from './puppet';
import { CHUNK, GROUND, inChunks, motes, regrade, type Scene, VIEW_H, vignette } from './scene';

type Ctx = CanvasRenderingContext2D;
const LEVEL_W = LEVELS.puente.width;

/** Piezas de `ejercitos`: tres de la Corona y tres de los clanes. */
const PROPS = {
  pavilion: [44, 50, 566, 446],
  tent: [634, 224, 586, 268],
  banner: [1396, 48, 170, 436],
  shelter: [48, 616, 610, 346],
  standard: [802, 538, 246, 418],
  stone: [1338, 566, 322, 392],
} as const satisfies Record<string, Box>;
const SIZE = 0.62;

/** Qué hay en cada orilla; lo de después tapa a lo de antes. `true`: volteado. */
const CAMPS: readonly (readonly [keyof typeof PROPS, number, boolean?])[] = [
  ['pavilion', 50], ['banner', 420], ['tent', 590], ['banner', 1010], ['tent', -260],
  ['standard', 3260], ['shelter', 3420], ['stone', 3900], ['standard', 4110, true], ['shelter', 4220, true],
];
const HEARTHS = [520, 1105, 3850];

/** Piezas de `pretil`. */
const WALL: Box = [56, 88, 1488, 216];
const GAP: Box = [886, 624, 662, 238];
const NORTH: Box = [112, 382, 260, 460];
const SOUTH: Box = [504, 382, 260, 460];
/** La hilada de arriba, que hace de bordillo donde acaba el tablero. */
const KERB: Box = [56, 88, 380, 42];
const STONE = 0.31;
/** En `valle`, la fila donde empieza el agua; y a qué altura de la pantalla queda, por encima del pretil. */
const BANK = 328;
const SHORE = GROUND - 92;
/** Entre qué dos puntos va el tablero, y cuánto se abre hacia quien mira. */
const DECK: readonly [number, number] = [1260, 3140];
const SPLAY = 90;
const PILLARS = [DECK[0], 1880, 2500, DECK[1]];
/** Donde el pretil está roto: el borde izquierdo de cada boquete. */
const GAPS = [1610, 2660];

function parapet(ctx: Ctx, img: HTMLCanvasElement, x0: number): void {
  const foot = GROUND + 5;
  const h = WALL[3] * STONE;
  const w = WALL[2] * STONE;
  const gapW = GAP[2] * STONE;
  // Tramos enteros, entre boquete y boquete. Uno de cada dos va volteado y así casan los sillares.
  const cuts = [DECK[0], ...GAPS.flatMap((x) => [x + 1, x + gapW - 1]), DECK[1]];
  for (let n = 0; n < cuts.length; n += 2) {
    const [l, r] = [cuts[n]!, cuts[n + 1]!];
    if (r < x0 || l > x0 + CHUNK) continue;
    ctx.save();
    ctx.beginPath(); ctx.rect(l, 0, r - l, VIEW_H); ctx.clip();
    for (let i = 0; i * w < r - l; i++) {
      ctx.save();
      ctx.translate(l + i * w + (i % 2 ? w : 0), foot - h);
      if (i % 2) ctx.scale(-1, 1);
      ctx.drawImage(img, ...WALL, -0.3, 0, w + 0.6, h);
      ctx.restore();
    }
    ctx.restore();
  }
  for (const x of GAPS) ctx.drawImage(img, ...GAP, x, foot - h, gapW, GAP[3] * STONE);
  for (const x of PILLARS) {
    const box = x <= 1880 ? NORTH : SOUTH;
    const size = 0.36;
    ctx.drawImage(img, ...box, x - (box[2] * size) / 2, foot + 5 - box[3] * size, box[2] * size, box[3] * size);
  }
}

/** El tablero de losas, encima del camino de las dos orillas. */
function deck(ctx: Ctx, stone: HTMLCanvasElement, x0: number): void {
  const [a, b] = DECK;
  if (b + SPLAY < x0 || a - SPLAY > x0 + CHUNK) return;
  const flags = art('suelo-losas');
  const top = GROUND - 6;
  const h = VIEW_H - top;
  const w = 760;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(a, top); ctx.lineTo(b, top); ctx.lineTo(b + SPLAY, VIEW_H); ctx.lineTo(a - SPLAY, VIEW_H); ctx.closePath(); ctx.clip();
  for (let i = Math.floor(x0 / w); i * w < x0 + CHUNK; i++) ctx.drawImage(flags, i * w, top, w + 0.5, h);
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = 'rgba(206,222,244,.34)';
  ctx.fillRect(x0, top, CHUNK, h);
  ctx.globalCompositeOperation = 'source-over';
  const shade = ctx.createLinearGradient(0, top, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(10,7,10,.6)'); shade.addColorStop(0.25, 'rgba(10,7,10,.12)'); shade.addColorStop(1, 'rgba(10,6,9,.3)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, top, CHUNK, h);
  ctx.restore();
  for (const [x, side] of [[a, -1], [b, 1]] as const) {
    const long = Math.hypot(SPLAY, h);
    ctx.save();
    ctx.translate(x, top);
    ctx.scale(side, 1);
    ctx.rotate(Math.atan2(h, SPLAY));
    ctx.fillStyle = 'rgba(8,5,8,.5)';
    ctx.fillRect(0, -21, long + 24, 34);
    ctx.drawImage(stone, ...KERB, 0, -15, long + 24, 23);
    ctx.restore();
  }
}

export function paintBridge(density: number): Scene {
  warmPuppets('puente');
  const sky = art('cielo-alba');
  // Amanece: lo de lejos, azul y lavado por la bruma.
  const valley = distant(art('valle'), 'rgba(150,170,196,.34)', 'rgba(70,88,112,.2)', 'rgba(108,134,168,.62)');
  const trail = art('suelo-aldea');
  const camps = dusk(art('ejercitos'), [[50, 496], [538, 962]], 0.72);
  const stone = dusk(art('pretil'), [[88, 304], [382, 862]], 0.55);
  const valleyH = 262;
  const scale = valleyH / valley.height;
  const valleyW = valley.width * scale;
  const near = inChunks(LEVEL_W, density, (ctx, x0) => {
    paintTrail(ctx, trail, x0);
    deck(ctx, stone, x0);
    for (const [name, x, flip] of CAMPS) prop(ctx, camps, PROPS[name], x, SIZE, flip);
    for (const x of HEARTHS) shadow(ctx, x - 80, 160);
    parapet(ctx, stone, x0);
    regrade(ctx, '#7f9cc4', 'color', 0.34);
    regrade(ctx, '#c4d4ea', 'soft-light', 0.5);
  });
  return {
    stormy: false,
    draw(ctx, camX, time) {
      const p = Math.min(1, camX / (LEVEL_W - VIEW_W));
      ctx.drawImage(sky, 20 + p * 230, 150, 1230, 450, 0, 0, VIEW_W, 262);
      const off = (camX * 0.3) % valleyW;
      const drift = Math.sin(time * 0.6) * 5;
      for (let x = -off; x < VIEW_W; x += valleyW) {
        ctx.drawImage(valley, 0, 0, valley.width, BANK, x, SHORE - BANK * scale, valleyW + 0.5, BANK * scale);
        ctx.drawImage(valley, 0, BANK, valley.width, valley.height - BANK, x, SHORE, valleyW + 0.5, GROUND + 8 - SHORE);
      }
      // El agua, otra vez encima y a la deriva: así corre.
      ctx.globalAlpha = 0.4;
      for (let x = -off - valleyW; x < VIEW_W + 20; x += valleyW) ctx.drawImage(valley, 0, BANK + 14, valley.width, valley.height - BANK - 14, x + drift * 3, SHORE + 9, valleyW + 0.5, GROUND + 8 - SHORE);
      ctx.globalAlpha = 1;
      if (detail.fine) mist(ctx, camX, time, [206, 218, 234], SHORE + 6, 130, 0.42, 0.4, 5);
      near(ctx, camX);
      if (detail.fine) mist(ctx, camX, time, [190, 206, 226], GROUND + 4, 84, 0.2, 1, 12);
      for (const x of HEARTHS) hearth(ctx, x - camX, time + x);
    },
    front(ctx, camX, time) { motes(ctx, camX, time, '#dfe8f4', 20, -6); vignette(ctx); },
  };
}
