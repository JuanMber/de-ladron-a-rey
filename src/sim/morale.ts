import { KINDS, RULES } from './tuning';
import type { Fighter, World } from './types';
import { isFighting, isGone, release, setState } from './fighter';

/** Quita moral y aplica las consecuencias: dudar, huir o rendirse. */
export function scare(w: World, f: Fighter, amount: number): void {
  const base = f.baseMorale;
  if (base === Infinity || !isFighting(f) || f.hp <= 0) return;
  f.morale -= amount;
  if (f.morale <= 0) {
    f.morale = 0;
    breakDown(w, f);
  } else if (f.morale <= base * 0.5 && f.mood === 'firm') {
    f.mood = 'doubt';
    f.engaged = 0;
    f.cooldown = Math.max(f.cooldown, 70);
    w.events.push({ type: 'doubt', id: f.id, x: f.x, z: f.z });
  }
}

/** Sale corriendo, valiente o no: hay cosas a las que no se les hace frente. Quien se había rendido, también. */
export function bolt(w: World, f: Fighter): void {
  if (isGone(f) || f.hp <= 0 || f.mood === 'flee' || f.baseMorale === Infinity) return;
  f.yielded = f.mood === 'surrender';
  release(w, f);
  f.engaged = 0;
  f.mood = 'flee';
  setState(f, 'idle');
  w.events.push({ type: 'flee', id: f.id, x: f.x, z: f.z });
}

function breakDown(w: World, f: Fighter): void {
  const alone = !w.foes.some((o) => o !== f && isFighting(o));
  const runs = KINDS[f.kind].beast || f.kind === 'torcher' || f.kind === 'bandit' || f.kind === 'archer' || (f.kind === 'guard' && !alone && f.hp > f.maxHp * 0.6);
  release(w, f);
  f.engaged = 0;
  f.mood = runs ? 'flee' : 'surrender';
  setState(f, runs ? 'idle' : 'surrender');
  w.events.push({ type: runs ? 'flee' : 'surrender', id: f.id, x: f.x, z: f.z });
}

/** Lo que ven los demás cuando uno cae. */
export function scareNearby(w: World, source: Fighter, amount: number): void {
  for (const f of w.foes) {
    if (f === source || isGone(f) || Math.abs(f.x - source.x) > RULES.fearRadius) continue;
    scare(w, f, amount);
  }
}

/** El valor vuelve poco a poco si nadie lo sigue quebrando. */
export function recoverMorale(f: Fighter): void {
  const base = f.baseMorale;
  if (base === Infinity || !isFighting(f)) return;
  f.morale = Math.min(base, f.morale + 0.035);
  if (f.mood === 'doubt' && f.morale > base * 0.65) f.mood = 'firm';
}
