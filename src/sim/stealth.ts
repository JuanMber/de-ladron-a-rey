import { RULES } from './tuning';
import type { Fighter, World } from './types';
import { isGone, setState } from './fighter';
import { inShade } from './chores';
import { mark } from './goals';

/** Alguien ha dado la voz: todos los del encuentro se te echan encima. */
export function alarm(w: World, by: Fighter): void {
  for (const f of w.foes) {
    if (f.encounter !== w.encounter || isGone(f)) continue;
    if (!f.aware) f.cooldown = 35 + (f.id % 3) * 22;
    f.aware = true;
    f.suspicion = 1;
  }
  w.lockX = Math.max(0, Math.min(w.level.width - 960, w.camX));
  w.arena = w.lockX;
  mark(w, 'alarma');
  w.phase = 'fight';
  w.phaseT = 0;
  w.events.push({ type: 'alarm', id: by.id, x: by.x, z: by.z });
}

/** Fuera de su vista: a su espalda o, si se ha dormido, en cualquier parte. */
export const behind = (w: World, f: Fighter): boolean => f.dozes === true || (w.hero.x - f.x) * f.facing < 0;

/** Hasta dónde ven los centinelas en esta incursión. */
export const sightOf = (w: World): number => RULES.sight * w.setup.sight;

const ROUND = 520;
/** Fotogramas que le faltan a un centinela para darse la vuelta; `Infinity` si no se pasea. */
export const turnsIn = (f: Fighter): number => (f.patrols && !f.aware ? ROUND / 2 - (f.round % (ROUND / 2)) : Infinity);

/** Guardia de quien aún no te ha visto: pasea, mira y escucha. */
export function watch(w: World, f: Fighter): void {
  if (f.state === 'held' || f.state === 'stagger' || f.state === 'down') return;
  if (f.patrols) {
    // Ronda: ir, pararse a mirar, volver.
    const beat = ++f.round % ROUND;
    const goal = beat < ROUND / 2 ? f.post + 70 : f.post - 70;
    const d = goal - f.x;
    if (Math.abs(d) > 4) {
      f.facing = d > 0 ? 1 : -1;
      f.x += f.facing * 0.9;
      f.walked += 0.9;
      if (f.state !== 'walk') setState(f, 'walk');
    } else if (f.state === 'walk') setState(f, 'idle');
  }
  const h = w.hero;
  const dx = Math.abs(h.x - f.x);
  const dz = Math.abs(h.z - f.z);
  const sight = sightOf(w);
  // Tapar una boca y registrar un carro no hacen ruido; correr y pegar, sí.
  const sneaking = h.state === 'sneak' || h.state === 'idle' || h.state === 'toil' || h.state === 'reach';
  let up = 0;
  if (!behind(w, f) && !inShade(w) && dx < sight && dz < RULES.sightDepth) up += (0.014 + (1 - dx / sight) * 0.055) * (sneaking ? 0.6 : 1);
  if (!sneaking && Math.hypot(dx, dz) < RULES.hearing) up += 0.04;
  f.suspicion = Math.max(0, Math.min(1, f.suspicion + (up || -0.008)));
  if (f.suspicion >= 1) alarm(w, f);
}
