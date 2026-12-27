import { ATTACKS, KINDS } from '../sim/tuning';
import { isFighting, isGone, timing } from '../sim/fighter';
import { beatOf } from '../sim/patterns';
import type { Fighter, World } from '../sim/types';
import { VIEW_W } from '../sim/world';
import { GROUND } from './scene';

/** Lo que hace falta para no perderse cuando hay varios encima: dónde estás tú, quién va a pegar y por dónde. */

type Ctx = CanvasRenderingContext2D;

/** El que ha levantado el arma y te tiene a su alcance: cuánto lleva cargado (0 a 1) y si tumba. */
export function windingUp(w: World, f: Fighter): { k: number; red: boolean } | null {
  if (f.ally || f.kind === 'hero' || f.hidden || f.state !== 'attack' || !f.attack || isGone(f)) return null;
  const { windup } = timing(w, f, f.attack);
  if (f.t >= windup) return null;
  return { k: f.t / windup, red: ATTACKS[f.attack].topples };
}

/** Le ha llegado el turno y va a por ti. Quien ya estaba encima pasa directo a armar el golpe. */
export const comingAt = (f: Fighter): boolean => !f.ally && !f.hidden && f.engaged > 0 && f.prey === 0 && isFighting(f) && !isGone(f);

/** El azul del estandarte es el de los tuyos: los dorados y los rojos avisan de quien viene a por ti. */
export const OURS = '132,178,214';

/** En la pelea, a la misma altura tú te pintas delante: solo te tapa quien está claramente más cerca. */
export const UPFRONT = 9;

/** Cuánto tapan al héroe los que tiene delante, de 0 a 1. */
export function covered(w: World): number {
  const h = w.hero;
  let k = 0;
  for (const f of [...w.foes, ...w.allies]) if (!isGone(f) && !f.hidden && f.lift < 60 && f.state !== 'down' && f.z >= h.z + UPFRONT) k = Math.max(k, 1 - Math.max(0, Math.abs(f.x - h.x) - 30) / 40);
  return Math.min(1, k);
}

/** Está armando el golpe y otro cuerpo lo tapa: cuánto, de 0 a 1. */
export function maskedThreat(w: World, f: Fighter): number {
  if (!windingUp(w, f)) return 0;
  let k = 0;
  for (const o of [...w.foes, ...w.allies]) if (o !== f && !isGone(o) && !o.hidden && o.lift < 60 && o.state !== 'down' && o.z >= f.z) k = Math.max(k, 1 - Math.max(0, Math.abs(o.x - f.x) - 22) / 34);
  return Math.min(1, k);
}

/** Lo que lleva cargado el golpe, dando la vuelta al aro: cuando se cierra, cae. */
function fuse(ctx: Ctx, x: number, z: number, r: number, color: string, wide: number, k: number, facing: number): void {
  const back = facing > 0 ? Math.PI : 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = wide;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(x, GROUND + z + 2, r, r * 0.21, 0, back - Math.PI * k, back + Math.PI * k); ctx.stroke();
  ctx.lineCap = 'butt';
}

function ring(ctx: Ctx, x: number, z: number, r: number, color: string, wide: number): void {
  for (const [c, l] of [['rgba(10,6,9,.7)', wide + 3], [color, wide]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = l;
    ctx.beginPath(); ctx.ellipse(x, GROUND + z + 2, r, r * 0.21, 0, 0, 7); ctx.stroke();
  }
}

const heroRing = (ctx: Ctx, w: World, alpha: number): void => ring(ctx, w.hero.x - w.camX, w.hero.z, 52, `rgba(236,240,232,${alpha})`, 2.5);

/** En el montón, dónde estás: una punta blanca encima de ti y tu aro, por delante de todos los cuerpos. */
export function drawYou(ctx: Ctx, w: World, hid: number): void {
  const h = w.hero;
  if (hid <= 0 || h.hp <= 0) return;
  heroRing(ctx, w, 0.8 * hid);
  const lying = h.state === 'down';
  ctx.save();
  ctx.translate(h.x - w.camX - (lying ? 60 * h.facing : 0), GROUND + h.z - (lying ? 84 : 232) - h.lift);
  ctx.globalAlpha = hid;
  ctx.fillStyle = '#f4f6ee';
  ctx.strokeStyle = 'rgba(12,8,10,.9)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(13, -16); ctx.lineTo(0, 4); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore();
}

/** A los pies, donde los cuerpos no se tapan: claro el tuyo, fino el de quien ya viene a por ti, de brasa el de quien arma el golpe. Sin aro, espera su turno. */
export function drawRings(ctx: Ctx, w: World): void {
  if (w.phase !== 'fight') return;
  const h = w.hero;
  const near = w.foes.filter((f) => isFighting(f) && !isGone(f) && !f.hidden && Math.abs(f.x - h.x) < 260).length;
  if (h.hp > 0 && near && h.lift < 20) heroRing(ctx, w, near > 1 ? 0.85 : 0.5);
  // En guardia, el lado que cubres se ve grueso.
  if (h.state === 'block') {
    const mid = h.facing > 0 ? 0 : Math.PI;
    ctx.lineCap = 'round';
    for (const [c, l] of [['rgba(10,6,9,.8)', 10], ['#dfe9f2', 6]] as const) {
      ctx.strokeStyle = c; ctx.lineWidth = l;
      ctx.beginPath(); ctx.ellipse(h.x - w.camX, GROUND + h.z + 2, 58, 13, 0, mid - 1.1, mid + 1.1); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  for (const f of w.foes) {
    const up = windingUp(w, f);
    // El aro taparía la sombra, y entre tres Yaras es lo único que los distingue.
    if (f.lift > 40 || f.illusion || beatOf(f)?.mirror) continue;
    if (!up) {
      if (comingAt(f)) ring(ctx, f.x - w.camX, f.z, 46 * KINDS[f.kind].scale, 'rgba(214,160,96,.6)', 1.5);
      continue;
    }
    const [r, tint] = [50 * KINDS[f.kind].scale, up.red ? '255,66,40' : '255,176,72'];
    ring(ctx, f.x - w.camX, f.z, r, `rgba(${tint},.42)`, 2);
    fuse(ctx, f.x - w.camX, f.z, r, `rgba(${tint},${0.7 + up.k * 0.3})`, 3 + up.k * 2, up.k, f.facing);
  }
}

/** Si el golpe viene de tu espalda, una punta a ese lado: estás mirando a otro y no se le ve armarlo. */
export function drawBehind(ctx: Ctx, w: World): void {
  const h = w.hero;
  if (w.phase !== 'fight' || h.hp <= 0) return;
  const back = w.foes.map((f) => ({ f, up: windingUp(w, f) }))
    .filter(({ f, up }) => up && (f.x - h.x) * h.facing < 0 && Math.abs(f.x - h.x) < ATTACKS[f.attack!].reach + 60 && Math.abs(f.z - h.z) < 50)
    .sort((a, b) => b.up!.k - a.up!.k)[0];
  if (!back) return;
  const { k, red } = back.up!;
  ctx.save();
  ctx.translate(h.x - w.camX - h.facing * (74 - k * 14), GROUND + h.z - 118 - h.lift);
  // La punta señala de dónde viene.
  ctx.scale(-h.facing, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.55 + k * 0.45;
  for (const [c, l] of [['rgba(12,8,10,.9)', 12], [red ? '#ff4a2e' : '#ffb84e', 6]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = l;
    ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(9, 0); ctx.lineTo(-9, 20); ctx.stroke();
  }
  ctx.restore();
}

/** Y junto al cuerpo, del lado por el que ha entrado, un corte de sangre oscura que se apaga. */
export function drawWound(ctx: Ctx, w: World, side: 1 | -1, k: number): void {
  if (k <= 0.05) return;
  const h = w.hero;
  ctx.save();
  ctx.translate(h.x - w.camX + side * (50 + (1 - k) * 10), GROUND + h.z - 104 - h.lift);
  ctx.scale(side, 1);
  ctx.globalAlpha = Math.min(1, k * 1.5);
  // Una hoz: ancha en medio y afilada en las puntas.
  for (const [c, fat] of [['rgba(12,6,8,.7)', 13], ['#8c1f17', 7]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-10, -46); ctx.quadraticCurveTo(22 + fat, 0, -10, 46); ctx.quadraticCurveTo(22 - fat * 0.6, 0, -10, -46); ctx.fill();
  }
  ctx.restore();
}

/** Al encajar un golpe, el borde de la pantalla por el que ha venido se tiñe un instante. */
export function drawSting(ctx: Ctx, side: 1 | -1, k: number, height: number): void {
  if (k <= 0) return;
  const wide = 150;
  const x = side > 0 ? VIEW_W : 0;
  const g = ctx.createLinearGradient(x, 0, x - side * wide, 0);
  g.addColorStop(0, `rgba(170,18,12,${0.36 * k})`);
  g.addColorStop(1, 'rgba(170,18,12,0)');
  ctx.fillStyle = g;
  ctx.fillRect(side > 0 ? VIEW_W - wide : 0, 0, wide, height);
}
