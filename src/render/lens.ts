import { isFighting, isGone } from '../sim/fighter';
import type { World } from '../sim/types';
import { VIEW_W } from '../sim/world';
import { windingUp } from './crowd';
import { LENS } from './look';

/**
 * La cámara que se ve. La del juego decide hasta dónde se puede ir; esta solo se aparta un poco de ella,
 * para mirar por delante al andar y para que en la pelea entren los que cuentan. No toca las reglas.
 */
export class Lens {
  private off = 0;
  private speed = 0;
  private punch = 0;
  private near = 0;
  /** Hacia dónde se acerca, en el nivel. */
  private focus = 0;

  reset(): void { this.off = this.speed = this.punch = this.near = 0; }

  /** Un acercamiento breve, al rematar. */
  strike(x: number): void { this.punch = LENS.finishFor; this.focus = x; }

  step(w: World): void {
    const want = aim(w);
    // Muelle sin rebote: arranca y frena suave, también al cambiar de idea.
    const pull = 2 / LENS.calm;
    this.speed += (want - this.off) * pull * pull - this.speed * 2 * pull;
    this.off += this.speed;
    if (this.punch > 0) this.punch--;
    const kneeling = w.phase === 'choice' ? w.foes.find((f) => f.state === 'kneel') : undefined;
    if (kneeling) this.focus = (kneeling.x + w.hero.x) / 2;
    this.near += ((kneeling ? 1 : 0) - this.near) * 0.05;
  }

  /** Dónde empieza lo que se ve, sin salirse del nivel ni dejar fuera al héroe. */
  x(w: World): number {
    const at = Math.max(0, Math.min(w.level.width - VIEW_W, w.camX + this.off));
    return at;
  }

  /** Cuánto se acerca, y alrededor de qué punto de la pantalla. */
  zoom(camX: number): { k: number; x: number } {
    const t = this.punch / LENS.finishFor;
    const k = LENS.finish * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (t > 0 ? 1 : 0) + LENS.kneel * this.near;
    return { k: Math.max(0, k), x: Math.max(200, Math.min(VIEW_W - 200, this.focus - camX)) };
  }
}

/** Hacia dónde convendría apartarse ahora mismo. */
export function aim(w: World): number {
  const h = w.hero;
  if (w.phase === 'walk' || w.phase === 'prowl') return h.vx < -0.3 || h.facing < 0 ? -LENS.behind : LENS.ahead;
  if (w.phase !== 'fight') return 0;
  // Los que van a por ti, más cuanto más cerca; quien arma el golpe pesa el doble.
  let sum = h.x * 2;
  let weight = 2;
  let lo = h.x;
  let hi = h.x;
  for (const f of w.foes) {
    if (!isFighting(f) || isGone(f) || f.hidden || Math.abs(f.x - h.x) > 700) continue;
    const m = (windingUp(w, f) ? 2 : 1) * (1 - Math.abs(f.x - h.x) / 900);
    sum += f.x * m;
    weight += m;
    if (windingUp(w, f) || f.engaged > 0) { lo = Math.min(lo, f.x); hi = Math.max(hi, f.x); }
  }
  const middle = sum / weight - VIEW_W / 2 - w.camX;
  let off = Math.max(-LENS.sway, Math.min(LENS.sway, middle));
  // Primero, que quepan; y si no caben todos, manda el héroe.
  off = Math.min(off, lo - LENS.margin - w.camX);
  off = Math.max(off, hi + LENS.margin - VIEW_W - w.camX);
  off = Math.max(Math.min(off, h.x - LENS.margin - w.camX), h.x + LENS.margin - VIEW_W - w.camX);
  return Math.max(-LENS.sway, Math.min(LENS.sway, off));
}
