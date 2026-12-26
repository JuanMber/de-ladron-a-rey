import { IMPACT, KINDS, RULES } from './tuning';
import type { Fighter, World } from './types';
import { impact, isFighting, release, setState } from './fighter';
import { mark, marked, tossed } from './goals';
import { join } from './ai';
import { scareNearby } from './morale';

/** Los boquetes del puente. Quien recibe un empellón, un lanzamiento o un golpe que tumba al borde de uno, se va al río. */

export const atGap = (w: World, f: Pick<Fighter, 'x' | 'z'>): boolean => f.z <= RULES.gapDepth && (w.level.gaps ?? []).some(([a, b]) => f.x > a && f.x < b);

/** ¿Se iría al agua con un buen empujón? A un campeón no se le tira. */
export const tips = (w: World, f: Fighter): boolean => f.kind !== 'hero' && !f.ally && !KINDS[f.kind].boss && !KINDS[f.kind].still && atGap(w, f);

export function plunge(w: World, f: Fighter): void {
  release(w, f);
  f.hp = 0;
  f.engaged = 0;
  f.vx = 0;
  f.overboard = true;
  setState(f, 'dead');
  w.stats.killed++;
  mark(w, `rio${tossed(w) + 1}`);
  w.events.push({ type: 'splash', id: f.id, x: f.x, z: f.z });
  impact(w, IMPACT.throw.stop, IMPACT.throw.shake);
  scareNearby(w, f, RULES.gapFear);
}

/** Un toque de cuerno más. Al tercero, llega ayuda: los de lejos ya saben dónde estás. */
export function blow(w: World, f: Fighter): void {
  const n = w.marks.filter((m) => m.startsWith('toque')).length + 1;
  if (n > RULES.hornCalls) return;
  mark(w, `toque${n}`);
  if (n < RULES.hornCalls || w.setup.fewerFoes) return;
  const mate = join(w, 'merc', w.lockX - 60, 70);
  w.events.push({ type: 'warns', id: mate.id, x: f.x, z: f.z });
}

/** Callado el del cuerno antes de tiempo, se acaban las flechas. */
export function hush(w: World): void {
  if (w.phase !== 'fight' || marked(w, 'cuerno') || marked(w, `toque${RULES.hornCalls}`)) return;
  const horns = w.foes.filter((f) => f.calls && f.encounter === w.encounter);
  if (horns.length && !horns.some(isFighting)) mark(w, 'cuerno');
}
