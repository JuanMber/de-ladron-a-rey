import type { Fighter, World } from './types';
import { isFighting, setState } from './fighter';
import { recruit } from './allies';
import { join } from './ai';
import { unmask } from './beasts';
import { mark, marked, tally } from './goals';
import { RULES } from './tuning';

/** La etapa de rey: vestirse a medio asalto, cerrar una fosa, sacar a los leales y ver la cara de quien se sienta en tu trono. */

/** La coraza, encima de lo puesto, y el escudo que colgaba al lado. */
export function don(w: World): void {
  w.hero.maxHp += RULES.armourHp;
  w.hero.hp = Math.min(w.hero.maxHp, w.hero.hp + RULES.armourHp);
}

/** Mientras la fosa siga abierta, van saliendo. */
export function seep(w: World): void {
  if (w.phase !== 'fight' || w.phaseT % RULES.graveEvery !== RULES.graveFrom) return;
  const s = w.spots.find((o) => o.kind === 'grave' && o.of === w.encounter && !marked(w, o.id));
  const out = tally(w, 'salido');
  if (!s || out >= RULES.graveHolds) return;
  mark(w, `salido${out + 1}`);
  const u = join(w, 'undead', s.x, 10);
  u.risen = true;
  setState(u, 'down', 46);
  w.events.push({ type: 'climbs', id: u.id, x: u.x, z: u.z });
}

/** Cae la losa: a los que ya estaban fuera se les va media fuerza. */
export function seal(w: World): void {
  for (const f of w.foes) if (f.kind === 'undead' && isFighting(f) && f.state !== 'down') setState(f, 'stagger', RULES.flameStuns);
}

/** Uno de tu guardia, encerrado por no servir a otro. */
export function rally(w: World, x: number, z = 14): Fighter {
  const f = recruit(w, 'guard', x, z, false);
  f.sworn = true;
  w.events.push({ type: 'sworn', id: f.id, x, z });
  return f;
}
/** Se ha dejado vivir a alguien, y nadie que se haya rendido ha muerto: a quien llame Arpello ya no le quedan ganas de morir por él. */
export const isClement = (w: World): boolean => w.level.goals?.some((g) => g.id === 'clemencia') === true && !marked(w, 'sangre') && marked(w, 'perdonado');

/** El bronce pulido no miente. */
export function reveal(w: World): void {
  const f = w.foes.find((o) => o.kind === 'usurper' && isFighting(o));
  if (!f) return;
  f.hp = Math.min(f.hp, f.maxHp * 0.5);
  unmask(w, f);
  f.duration = f.safe = RULES.mirrorStuns;
  f.safe = 30;
}
