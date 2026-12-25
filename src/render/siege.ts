import { LEVELS } from '../sim/levels';
import type { Fighter } from '../sim/types';
import { VIEW_W } from '../sim/world';
import { art } from './art';
import { prop, type Box } from './outdoor';
import { GROUND, VIEW_H } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Dónde está la puerta que hay que tirar. */
export const GATE_X = LEVELS.fortaleza.encounters.flatMap((e) => e.foes.flatMap((f) => (f.kind === 'gate' ? [e.x + f.at!] : [])))[0]!;

/** Piezas de `porton`, en las coordenadas de la lámina guardada. */
const DOOR: Box = [67, 149, 338, 653];
const BROKEN: Box = [466, 149, 338, 653];
const POST: Box = [864, 97, 208, 708];
const RUIN: Box = [1103, 638, 454, 194];
/** Parte la hoja por encima del herraje de en medio: lo de abajo cede antes. */
const SPLIT = 0.47;

/** La puerta cruza el camino de fondo a frente: su canto, en pantalla. */
const BACK = { x: -18, y: GROUND - 6, h: 262 };
const FRONT = { x: 66, y: GROUND + 132, h: 302 };
const STRIPS = 28;

/** Un tramo de la hoja, de `v0` a `v1` de alto, en perspectiva. */
function leaf(ctx: Ctx, img: HTMLImageElement, [sx, sy, sw, sh]: Box, x: number, v0: number, v1: number): void {
  const step = (FRONT.x - BACK.x) / STRIPS;
  for (let i = 0; i < STRIPS; i++) {
    const u = (i + 0.5) / STRIPS;
    const foot = BACK.y + (FRONT.y - BACK.y) * u;
    const h = BACK.h + (FRONT.h - BACK.h) * u;
    ctx.drawImage(img, sx + (sw * i) / STRIPS, sy + sh * v0, sw / STRIPS, sh * (v1 - v0), x + BACK.x + i * step, foot - h * (1 - v0), step + 0.5, h * (v1 - v0) + 0.5);
  }
}

/** La puerta de la fortaleza y el pilar del fondo. Sin `f`, todavía nadie la ha tocado. */
export function drawGate(ctx: Ctx, f: Fighter | undefined, camX: number): void {
  const x = GATE_X - camX;
  if (x < -320 || x > VIEW_W + 120) return;
  const img = art('porton');
  ctx.drawImage(img, ...POST, x + BACK.x - 44, BACK.y + 5 - 306, 88, 306);
  if (f?.state === 'dead') {
    ctx.save(); ctx.translate(0, 18); prop(ctx, img, RUIN, x - 20, 0.5); ctx.restore();
    ctx.save(); ctx.translate(0, 96); prop(ctx, img, RUIN, x + 62, 0.6, true); ctx.restore();
    return;
  }
  const left = f ? f.hp / f.maxHp : 1;
  const jolt = f && f.sinceHit < 8 ? Math.sin(f.sinceHit * 2.4) * (8 - f.sinceHit) * 0.6 : 0;
  leaf(ctx, img, left < 0.4 ? BROKEN : DOOR, x + jolt, 0, SPLIT);
  leaf(ctx, img, left < 0.75 ? BROKEN : DOOR, x + jolt, SPLIT, 1);
}

/** El pilar de delante tapa a quien pasa. */
export function drawGatePost(ctx: Ctx, camX: number): void {
  const x = GATE_X - camX + 88;
  if (x < -60 || x > VIEW_W + 60) return;
  ctx.drawImage(art('porton'), ...POST, x - 45, VIEW_H + 8 - 382, 90, 382);
}
