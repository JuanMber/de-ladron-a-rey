import type { Fighter } from '../sim/types';
import { ATTACKS } from '../sim/tuning';
import { limb } from './figure';

type Ctx = CanvasRenderingContext2D;

/** Un lobo, mirando a la derecha y con el origen entre las patas. */
export function drawWolf(ctx: Ctx, f: Fighter, s: { flash: number; tell: number; time: number }): void {
  const rx = f.facing === 1 ? 1.8 : -1.8;
  const lying = f.state === 'dead' || f.state === 'down' || f.state === 'finished';
  const biting = f.state === 'attack';
  const { windup, active } = ATTACKS.bite;
  const crouch = biting && f.t < windup ? Math.min(1, f.t / 12) : 0;
  const leap = biting && f.t >= windup && f.t < windup + active + 6 ? Math.sin(((f.t - windup) / (active + 6)) * Math.PI) : 0;
  const run = f.state === 'walk';
  const a = f.walked * 0.055;
  const bob = run ? Math.abs(Math.sin(a)) * 5 : Math.sin(s.time * 3) * 1;

  ctx.save();
  if (lying) { ctx.translate(0, -12); ctx.rotate(0.06); ctx.scale(1, 0.72); }
  ctx.translate(0, -leap * 26);
  ctx.rotate(-leap * 0.16);
  const part = (path: Path2D, fill: string, rim = '#a4adb8'): void => {
    ctx.save(); ctx.translate(rx, -1.8); ctx.fillStyle = f.ally ? '#f2a862' : rim; ctx.fill(path); ctx.restore();
    ctx.fillStyle = fill; ctx.fill(path);
    if (s.flash > 0) { ctx.fillStyle = `rgba(255,236,210,${s.flash * 0.85})`; ctx.fill(path); }
  };
  const y = -50 + bob + crouch * 13;
  const legs = (phase: number, x: number, shade: string): void => {
    const swing = lying ? 1.2 : leap ? (x > 0 ? 1.1 : -1.1) : run ? Math.sin(a + phase) * 0.85 : crouch * (x > 0 ? 0.4 : -0.4);
    const lift = run ? Math.max(0, Math.cos(a + phase)) * 10 : 0;
    const top = { x, y: y + 8 };
    const kneeAt = { x: x + Math.sin(swing) * 20 - 5, y: y + 27 };
    const paw = { x: x + Math.sin(swing) * 38, y: lying || leap ? y + 46 : -4 - lift };
    part(limb(top, 9, kneeAt, 5.5), shade); part(limb(kneeAt, 5, paw, 3.4), shade);
    part(limb(paw, 3.6, { x: paw.x + 7, y: paw.y + 1 }, 2.6), shade);
  };
  legs(2.2, -30, '#1d1e23'); legs(5.2, 28, '#1d1e23');
  // Cola, lomo y cuello.
  const wag = Math.sin(s.time * 5 + f.id) * 5;
  part(limb({ x: -40, y: y - 2 }, 6, { x: -68, y: y + 10 + wag - leap * 14 }, 2.5), '#26282d');
  const body = new Path2D();
  body.moveTo(-46, y + 2); body.quadraticCurveTo(-40, y - 17, -8, y - 14); body.quadraticCurveTo(22, y - 25, 42, y - 12);
  body.quadraticCurveTo(46, y + 14, 26, y + 21); body.quadraticCurveTo(-8, y + 7, -34, y + 16); body.closePath();
  part(body, '#2d2f35');
  ctx.strokeStyle = 'rgba(170,180,192,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-26 + i * 10, y - 14 - (i > 3 ? 4 : 0)); ctx.lineTo(-34 + i * 10, y - 4); ctx.stroke(); }
  const low = crouch * 10 - leap * 6 + (run ? 4 : 0);
  const hx = 58;
  const hy = y - 18 + low;
  part(limb({ x: 34, y: y - 4 }, 16, { x: hx - 6, y: hy + 2 }, 11), '#2d2f35');
  const open = leap > 0.15 || crouch > 0.5 ? 7 : 1.5;
  const jaw = new Path2D(); jaw.moveTo(hx, hy + 6); jaw.lineTo(hx + 27, hy + 7 + open); jaw.lineTo(hx + 4, hy + 13 + open * 0.4); jaw.closePath();
  part(jaw, '#202126');
  const head = new Path2D();
  head.moveTo(hx - 12, hy + 6); head.lineTo(hx - 13, hy - 9); head.lineTo(hx - 9, hy - 24); head.lineTo(hx - 1, hy - 11); head.lineTo(hx + 10, hy - 7); head.lineTo(hx + 31, hy); head.lineTo(hx + 30, hy + 6); head.lineTo(hx + 4, hy + 10); head.closePath();
  part(head, '#34363d');
  ctx.fillStyle = '#efe6d0';
  if (open > 3) for (const x of [14, 20, 26]) { ctx.beginPath(); ctx.moveTo(hx + x - 2, hy + 5); ctx.lineTo(hx + x, hy + 11); ctx.lineTo(hx + x + 2, hy + 5); ctx.fill(); }
  ctx.fillStyle = lying ? '#15151a' : '#ffc24a';
  ctx.beginPath(); ctx.ellipse(hx + 5, hy - 2, 2.8, 1.7, 0.3, 0, 7); ctx.fill();
  legs(0, -34, '#2d2f35'); legs(3.1, 34, '#2d2f35');
  if (s.tell > 0) {
    ctx.fillStyle = `rgba(255,232,190,${0.8 * s.tell})`;
    ctx.translate(hx + 24, hy + 6); ctx.rotate(s.time * 2);
    ctx.beginPath(); const r = 6 + 15 * s.tell;
    for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.16 : r; ctx.lineTo(Math.cos((i * Math.PI) / 4) * q, Math.sin((i * Math.PI) / 4) * q); }
    ctx.fill();
  }
  ctx.restore();
}
