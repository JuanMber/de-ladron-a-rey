import { sightOf, turnsIn } from '../sim/stealth';
import { DEPTH, isGone } from '../sim/fighter';
import { RULES } from '../sim/tuning';
import type { Fighter, World } from '../sim/types';
import { GROUND } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Mientras no te han visto: en el suelo, lo que ve cada centinela y, si vas de pie, hasta dónde se oyen tus pasos. */
export function drawWatch(ctx: Ctx, w: World, time: number): void {
  const h = w.hero;
  const sight = sightOf(w);
  for (const f of w.foes) {
    if (f.aware || f.dozes || isGone(f) || f.state === 'held' || f.state === 'stagger') continue;
    const x = f.x - w.camX;
    if (x < -sight || x > 960 + sight) continue;
    const far = x + f.facing * sight;
    const y = (z: number): number => GROUND + Math.min(DEPTH + 6, Math.max(-6, z));
    const hot = f.suspicion;
    const g = ctx.createLinearGradient(x, 0, far, 0);
    const tint = `255,${Math.round(206 - hot * 110)},${Math.round(120 - hot * 60)}`;
    g.addColorStop(0, `rgba(${tint},${0.13 + hot * 0.08})`);
    g.addColorStop(0.6, `rgba(${tint},${0.07 + hot * 0.05})`);
    g.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = g;
    // En tres capas, para que el borde se difumine.
    for (const inset of [0, 7, 14]) {
      const [near, wide, edge] = [16 - inset, RULES.sightDepth - inset, x + f.facing * (34 + inset)];
      const [up, down] = [y(f.z - wide) + inset * 0.4, y(f.z + wide) - inset * 0.4];
      ctx.beginPath();
      ctx.moveTo(x, y(f.z - near)); ctx.lineTo(edge, up); ctx.lineTo(far, up); ctx.lineTo(far, down); ctx.lineTo(edge, down); ctx.lineTo(x, y(f.z + near));
      ctx.fill();
    }
  }
  // De pie se te oye: ondas a los pies que llegan hasta donde llega el ruido.
  if (h.state !== 'walk' || !w.foes.some((f) => !f.aware && !isGone(f) && Math.abs(f.x - h.x) < RULES.hearing * 2.4)) return;
  for (let i = 0; i < 2; i++) {
    const k = (time * 0.9 + i * 0.5) % 1;
    ctx.strokeStyle = `rgba(255,224,176,${0.5 * (1 - k)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(h.x - w.camX, GROUND + h.z, 30 + k * (RULES.hearing - 30), (30 + k * (RULES.hearing - 30)) * 0.26, 0, 0, 7); ctx.stroke();
  }
}

/** Flecha sobre la cabeza de quien está a punto de darse la vuelta: apunta hacia donde va a mirar. */
export function drawTurn(ctx: Ctx, f: Fighter, x: number, y: number): void {
  const left = turnsIn(f);
  if (left > RULES.turnWarn || f.state === 'held' || f.state === 'stagger') return;
  const k = 1 - left / RULES.turnWarn;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-f.facing, 1);
  ctx.globalAlpha = Math.min(1, 0.45 + k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [col, wide] of [['rgba(12,8,10,.85)', 8], ['#ffb45a', 3.5]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = wide;
    ctx.beginPath(); ctx.arc(0, 4, 14, Math.PI, Math.PI * 1.88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -6); ctx.lineTo(14, 0); ctx.lineTo(18, -11); ctx.stroke();
  }
  ctx.restore();
}
