import type { Fighter, World } from './types';
import { DEPTH, setState } from './fighter';
import { recruit } from './allies';
import { walk } from './ai';
import { hasKeys, mark, marked } from './goals';
import { BAG } from './tuning';

/** La fuga: las llaves del carcelero, lo que abren, y los presos que has soltado. */

/** Las llaves cambian de cinto, por la espalda o al registrar a los vencidos. */
export function takeKeys(w: World, from: readonly Fighter[]): void {
  const f = from.find((o) => o.keys);
  if (!f || hasKeys(w)) return;
  mark(w, 'llaves');
  w.events.push({ type: 'keys', id: f.id, x: w.hero.x, z: w.hero.z });
}

/** Te lo pones todo otra vez, encima de lo poco que llevabas. */
export function regear(w: World): void {
  const s = w.setup.stash;
  if (!s) return;
  w.weapon = s.weapon;
  w.uses = s.uses;
  w.wine += s.wine;
  w.bag = [...s.bag, ...w.bag].slice(0, BAG);
}

/** Sale de la celda y se va por donde has venido: vendrá cuando se oiga jaleo. */
export function release(w: World, x: number): void {
  const f = recruit(w, 'bandit', x, 14, false);
  f.leaves = Math.min(w.camX - 200, x - 500);
}

const Z = [20, 88, 54];
/** Empieza el motín: uno por cada celda que hayas abierto, detrás de los suyos. */
export function riot(w: World): void {
  if (w.level.riot?.at !== w.encounter) return;
  const men = w.spots.filter((s) => s.kind === 'cell' && marked(w, s.id));
  for (const i of men.keys()) recruit(w, 'bandit', w.lockX - 40 - i * 60, Math.min(DEPTH, Z[i % Z.length]!), false);
  if (men.length) w.events.push({ type: 'riot', id: w.allies.at(-1)!.id, men: men.length, x: w.lockX, z: 50 });
}

/** Acabado el motín, se van por el desagüe. Tú no cabes. */
export function disband(w: World): void {
  if (w.level.riot?.at !== w.encounter) return;
  for (const f of w.allies) if (!f.companion) f.leaves = w.level.riot.out;
}

/** Un paso de quien se marcha. */
export function depart(w: World, f: Fighter): void {
  const gap = f.leaves! - f.x;
  const drop = 6 - f.z;
  if ((Math.abs(gap) < 14 && Math.abs(drop) < 8) || f.x < w.camX - 120 || f.x > w.camX + 1080) { setState(f, 'gone'); return; }
  f.facing = gap > 0 ? 1 : -1;
  walk(f, gap, drop, 4.2);
}
