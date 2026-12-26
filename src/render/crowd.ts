import { ATTACKS, KINDS } from '../sim/tuning';
import { isFighting, isGone, timing } from '../sim/fighter';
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

function ring(ctx: Ctx, x: number, z: number, r: number, color: string, wide: number): void {
  for (const [c, l] of [['rgba(10,6,9,.7)', wide + 3], [color, wide]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = l;
    ctx.beginPath(); ctx.ellipse(x, GROUND + z + 2, r, r * 0.21, 0, 0, 7); ctx.stroke();
  }
}

/** A los pies, donde los cuerpos no se tapan: claro el tuyo, de brasa el de quien arma el golpe. */
export function drawRings(ctx: Ctx, w: World): void {
  if (w.phase !== 'fight') return;
  const h = w.hero;
  const near = w.foes.filter((f) => isFighting(f) && !isGone(f) && !f.hidden && Math.abs(f.x - h.x) < 260).length;
  if (h.hp > 0 && near && h.lift < 20) ring(ctx, h.x - w.camX, h.z, 52, `rgba(236,240,232,${near > 1 ? 0.85 : 0.5})`, 2.5);
  for (const f of w.foes) {
    const up = windingUp(w, f);
    if (!up || f.lift > 40) continue;
    ring(ctx, f.x - w.camX, f.z, 50 * KINDS[f.kind].scale, `rgba(${up.red ? '255,66,40' : '255,176,72'},${0.5 + up.k * 0.5})`, 2 + up.k * 2.5);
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
