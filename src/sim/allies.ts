import { ATTACKS, KINDS, RULES } from './tuning';
import type { Fighter, Kind, World } from './types';
import { createFighter, isFighting, isFree, isGone, setState, startAttack } from './fighter';
import { carryOn, walk } from './ai';

/** Los que luchan a tu lado: un compañero contratado y la tropa del reino que paga. */
export function recruit(w: World, kind: Kind, x: number, z: number, companion: boolean): Fighter {
  const f = createFighter(w.nextId++, kind, x, z, -1);
  f.ally = true;
  f.companion = companion;
  f.facing = 1;
  f.baseMorale = f.morale = Infinity;
  // Quien fue jefe pelea ahora a sueldo: aguanta como un buen soldado, no como un jefe.
  f.hp = f.maxHp = companion ? 120 : KINDS[kind].hp;
  f.cooldown = 30;
  w.allies.push(f);
  return f;
}

/** Al empezar cada encuentro se cubren las bajas de la tropa. */
export function muster(w: World): void {
  const { squad } = w.setup;
  w.allies = w.allies.filter((f) => f.companion || !isGone(f));
  if (!squad) return;
  const alive = w.allies.filter((f) => !f.companion).length;
  for (let i = alive; i < RULES.squad; i++) recruit(w, squad, Math.max(-60, w.lockX - 60 - i * 50), i % 2 ? 90 : 22, false);
}

/** Acabada la pelea, el compañero caído se levanta y todos toman aire. */
export function regroup(w: World): void {
  for (const f of w.allies) {
    if (f.companion && f.state === 'out') { f.hp = f.maxHp * RULES.allyReturns; setState(f, 'down', 40); } else if (!isGone(f)) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.25);
    f.engaged = 0;
  }
}

function pick(w: World, f: Fighter): Fighter | null {
  let best: Fighter | null = null;
  let least = Infinity;
  for (const o of w.foes) {
    if (!isFighting(o) || o.state === 'held' || o.x < w.lockX || o.x > w.lockX + 960) continue;
    const score = Math.abs(o.x - f.x) + Math.abs(o.z - f.z) + (KINDS[o.kind].still ? 2000 : 0) - (KINDS[o.kind].arson ? 260 : 0) - (o.id === f.prey ? 80 : 0);
    if (score < least) { least = score; best = o; }
  }
  f.prey = best?.id ?? 0;
  return best;
}

export function accompany(w: World, f: Fighter, i: number): void {
  const spec = KINDS[f.kind];
  const foe = w.phase === 'fight' ? pick(w, f) : null;
  if (carryOn(w, f, foe ?? w.hero)) return;
  if (f.state === 'block') { setState(f, 'idle'); return; }
  if (!isFree(f)) return;
  if (f.cooldown > 0) f.cooldown--;
  if (foe) {
    const dx = foe.x - f.x;
    const dz = foe.z - f.z;
    const dist = Math.abs(dx);
    const side = dx >= 0 ? 1 : -1;
    f.facing = side;
    if (f.kind === 'chief' && f.cooldown <= 0 && dist > 230 && dist < 480 && Math.abs(dz) < 50) { startAttack(w, f, 'throwKnife'); return; }
    const attack = spec.attacks[0]!;
    const { reach } = ATTACKS[attack];
    if (f.cooldown <= 0 && dist <= reach * 0.9 && Math.abs(dz) <= 14) { startAttack(w, f, attack); return; }
    const want = f.cooldown > 0 ? reach + 50 : reach * 0.78;
    walk(f, dx - side * want, dz, spec.speed * (f.cooldown > 0 ? 0.8 : 1));
    return;
  }
  if (w.phase === 'choice' || w.phase === 'end') { if (f.state === 'walk') setState(f, 'idle'); return; }
  const h = w.hero;
  const tx = h.x - 90 - i * 52;
  const tz = 20 + ((i * 47 + 15) % 80);
  const far = Math.abs(tx - f.x);
  if (far > 26 || Math.abs(tz - f.z) > 12) {
    f.facing = tx > f.x ? 1 : -1;
    walk(f, tx - f.x, tz - f.z, far > 160 ? 4 : 2.6);
  } else {
    if (f.state === 'walk') setState(f, 'idle');
    f.facing = h.facing;
  }
}
