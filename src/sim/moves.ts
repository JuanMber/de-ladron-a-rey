import { KINDS, RULES } from './tuning';
import type { Fighter, World } from './types';
import { isFighting, isGone, setState, timing } from './fighter';
import { scare } from './morale';

/**
 * Los movimientos especiales. Los tres de acero cuestan estamina, y mucha:
 * sirven para salir de un apuro o abrir una pelea, no para encadenarlos.
 * El grito cuesta furia, que se junta peleando bien.
 */

const near = (v: number, to: number, step: number): number => v + Math.max(-step, Math.min(step, to - v));

/** La furia sube. Solo un rey tiene a quién gritar. */
export function stoke(w: World, by: number): void {
  if (!w.setup.king || w.fury >= 100) return;
  w.fury = Math.min(100, w.fury + by);
  if (w.fury >= 100) w.events.push({ type: 'furious', id: w.hero.id, x: w.hero.x, z: w.hero.z });
}

/** El vuelo del salto: cae encima de a quien apuntaba, o un poco más allá si no había nadie. */
export function fly(w: World): void {
  const h = w.hero;
  const { windup } = timing(w, h, 'leap');
  h.lift = Math.sin(Math.PI * Math.min(1, h.t / windup)) * RULES.leapHigh;
  if (h.t < 4) return; // Se agacha antes de saltar.
  const f = w.foes.find((o) => o.id === w.aim && !isGone(o));
  if (!f) { h.x += h.facing * RULES.leapSpeed * 0.6; return; }
  h.x = near(h.x, f.x - h.facing * (KINDS[f.kind].still ? 80 : 58), RULES.leapSpeed);
  h.z = near(h.z, f.z, 5);
}

/** El grito de guerra: los débiles se quiebran, los de cerca reculan y los tuyos se crecen. */
export function cry(w: World): void {
  const h = w.hero;
  w.fury = 0;
  w.webbed = 0;
  w.events.push({ type: 'cry', id: h.id, x: h.x, z: h.z });
  w.shake = Math.max(w.shake, 10 * w.tuning.shake);
  for (const f of w.foes) {
    const far = Math.abs(f.x - h.x);
    if (!isFighting(f) || f.hidden || far > RULES.cryRadius) continue;
    if (!KINDS[f.kind].boss && far < RULES.cryNear && f.state !== 'down') recoil(f, h);
    scare(w, f, RULES.cryFear);
  }
  w.heart = RULES.heartFor;
  for (const f of w.allies) if (!isGone(f)) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.3);
}

function recoil(f: Fighter, h: Fighter): void {
  setState(f, 'stagger', 48);
  f.engaged = 0;
  f.vx = (f.x >= h.x ? 1 : -1) * 9;
}
