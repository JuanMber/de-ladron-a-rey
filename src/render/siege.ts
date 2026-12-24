import type { Fighter } from '../sim/types';
import { seeded } from './paint';
import { GROUND } from './scene';

type Ctx = CanvasRenderingContext2D;

/** La puerta de la fortaleza cruza el camino de fondo a frente. */
export function drawGate(ctx: Ctx, f: Fighter, camX: number): void {
  const x = f.x - camX;
  if (x < -200 || x > 1160) return;
  const back = { x: x - 18, y: GROUND - 6 };
  const front = { x: x + 66, y: GROUND + 132 };
  const H = 262;
  const post = (p: { x: number; y: number }, w: number, h: number): void => {
    const g = ctx.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0);
    g.addColorStop(0, '#6a4436'); g.addColorStop(0.3, '#3a2c2c'); g.addColorStop(1, '#17131a');
    ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = 'rgba(8,6,9,.5)'; for (let y = 24; y < h; y += 30) ctx.fillRect(p.x - w / 2, p.y - y, w, 2.5);
    ctx.fillStyle = '#2a2023'; ctx.fillRect(p.x - w / 2 - 7, p.y - h - 14, w + 14, 18);
  };
  post(back, 50, H + 40);
  if (f.state !== 'dead') {
    const left = f.hp / f.maxHp;
    const jolt = f.sinceHit < 8 ? Math.sin(f.sinceHit * 2.4) * (8 - f.sinceHit) * 0.6 : 0;
    ctx.save();
    ctx.translate(jolt, 0);
    ctx.beginPath(); ctx.moveTo(back.x, back.y); ctx.lineTo(back.x, back.y - H); ctx.lineTo(front.x, front.y - H - 40); ctx.lineTo(front.x, front.y); ctx.closePath();
    ctx.fillStyle = '#4a3022'; ctx.fill();
    ctx.save(); ctx.clip();
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      const px = back.x + (front.x - back.x) * t;
      ctx.fillStyle = i % 2 ? 'rgba(120,76,46,.5)' : 'rgba(20,13,13,.35)'; ctx.fillRect(px, 0, 13, 540);
      ctx.fillStyle = 'rgba(10,7,8,.8)'; ctx.fillRect(px, 0, 2, 540);
    }
    ctx.strokeStyle = '#26242a'; ctx.lineWidth = 13;
    for (const k of [0.2, 0.52, 0.84]) { ctx.beginPath(); ctx.moveTo(back.x, back.y - H * k); ctx.lineTo(front.x, front.y - (H + 40) * k); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(224,150,96,.5)'; ctx.lineWidth = 2;
    for (const k of [0.2, 0.52, 0.84]) { ctx.beginPath(); ctx.moveTo(back.x, back.y - H * k - 6); ctx.lineTo(front.x, front.y - (H + 40) * k - 6); ctx.stroke(); }
    // Grietas según cede.
    ctx.strokeStyle = '#080507'; ctx.lineWidth = 5;
    const cracks = [[0.2, 0.1, 0.8, 0.4], [0.1, 0.62, 0.7, 0.36], [0.5, 0.2, 0.3, 0.75], [0.9, 0.7, 0.35, 0.5]] as const;
    for (const [i, [a, b, c, d]] of cracks.entries()) {
      if (left > 0.85 - i * 0.22) continue;
      const at = (u: number, v: number): [number, number] => [back.x + (front.x - back.x) * u, back.y + (front.y - back.y) * u - H * v];
      ctx.beginPath(); ctx.moveTo(...at(a, b)); ctx.lineTo(...at((a + c) / 2 + 0.12, (b + d) / 2)); ctx.lineTo(...at(c, d)); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#d08a55'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(back.x, back.y); ctx.lineTo(back.x, back.y - H); ctx.stroke();
    ctx.restore();
  } else {
    // Astillas por el suelo.
    for (let i = 0; i < 9; i++) {
      const r = seeded(i * 37 + 3);
      ctx.save(); ctx.translate(x + 20 + r() * 190, GROUND + 8 + r() * 108); ctx.rotate((r() - 0.5) * 1.2);
      ctx.fillStyle = i % 2 ? '#4a3022' : '#2c1d18'; ctx.fillRect(-34, -5, 40 + r() * 50, 9);
      ctx.fillStyle = 'rgba(224,150,96,.4)'; ctx.fillRect(-34, -5, 40, 2); ctx.restore();
    }
  }
}

/** El poste de delante tapa a quien pasa. */
export function drawGatePost(ctx: Ctx, f: Fighter, camX: number): void {
  const x = f.x - camX + 86;
  if (x < -100 || x > 1100) return;
  const g = ctx.createLinearGradient(x - 23, 0, x + 23, 0);
  g.addColorStop(0, '#5a3a30'); g.addColorStop(0.35, '#2a2024'); g.addColorStop(1, '#100d12');
  ctx.fillStyle = g; ctx.fillRect(x - 23, 0, 46, 540);
  ctx.fillStyle = 'rgba(8,6,9,.5)'; for (let y = 10; y < 540; y += 38) ctx.fillRect(x - 23, y, 46, 3);
}
