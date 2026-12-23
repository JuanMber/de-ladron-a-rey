import { ATTACKS } from '../src/sim/tuning';
import { isFighting, isGone, timing } from '../src/sim/fighter';
import type { Fighter, Input, World } from '../src/sim/types';
import { canFinish, grabTarget, heldFoe, retry, step } from '../src/sim/world';
import { input } from './helpers';

export type Bot = (w: World) => Input;

const nearest = (w: World): Fighter | null =>
  w.foes.filter((f) => isFighting(f) || (f.mood === 'flee' && !isGone(f)))
    .sort((a, b) => Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x))[0] ?? null;

const approach = (w: World, f: Fighter, dist: number): Partial<Input> => {
  const dx = f.x - w.hero.x;
  const dz = f.z - w.hero.z;
  const wantX = Math.abs(dx) > dist ? Math.sign(dx) : 0;
  return { x: wantX || (Math.sign(dx) !== w.hero.facing ? Math.sign(dx) * 0.3 : 0), z: Math.abs(dz) > 8 ? Math.sign(dz) : 0 };
};

/** Va hacia el enemigo más cercano y pulsa el golpe ligero sin parar. */
export const masher: Bot = (w) => {
  if (w.phase === 'choice') return input({ grab: true });
  const f = nearest(w);
  if (!f) return input({ x: 1 });
  const close = Math.abs(f.x - w.hero.x) < 100 && Math.abs(f.z - w.hero.z) < 18;
  return input({ ...approach(w, f, 80), light: close && w.frame % 4 === 0 });
};

/** Lee al enemigo como lo haría una persona con reflejos normales: reacciona 14 fotogramas tarde. */
export const reader: Bot = (w) => {
  const h = w.hero;
  if (w.phase === 'choice') return input({ block: w.phaseT % 60 > 50 });
  const f = nearest(w);
  if (!f) return input({ x: 1 });
  const held = heldFoe(w);
  if (held) return input({ grab: h.t > 12 && w.frame % 6 === 0 });

  const threat = w.foes.find((o) => {
    if (o.state !== 'attack' || !o.attack || o.t < 14) return false;
    const { windup, active } = timing(w, o, o.attack);
    return o.t < windup + active && Math.abs(o.x - h.x) < ATTACKS[o.attack].reach + 40 && Math.abs(o.z - h.z) < 34;
  });
  if (threat) {
    const toward = threat.x > h.x ? 1 : -1;
    const left = timing(w, threat, threat.attack!).windup - threat.t;
    if (ATTACKS[threat.attack!].topples) return left < 8 ? input({ dodge: h.state !== 'dodge', x: -toward, z: h.z > 55 ? -1 : 1 }) : input();
    return input({ block: true, x: toward });
  }
  if (h.exhausted || h.stamina < 30) return input({ x: -Math.sign(f.x - h.x) * 0.8 });
  const target = grabTarget(w);
  if (target && canFinish(target) && isFighting(target)) return input({ grab: w.frame % 8 === 0 });
  const close = Math.abs(f.x - h.x) < 100 && Math.abs(f.z - h.z) < 16;
  if (!close) return input(approach(w, f, 85));
  if (f.safe > 0 || f.state === 'down' || f.armor > 0) return input({ x: -Math.sign(f.x - h.x) * 0.5 });
  const heavy = f.shield > 0 || f.state === 'stagger' && f.duration > 40;
  return input({ ...approach(w, f, 85), heavy: heavy && w.frame % 10 === 0, light: !heavy && h.stamina > 45 && w.frame % 10 === 0 });
};

export interface Result { finished: boolean; deaths: number; seconds: number; furthest: number; w: World }

export function play(w: World, bot: Bot, maxDeaths: number, maxFrames = 60 * 60 * 12): Result {
  let furthest = 0;
  for (let i = 0; i < maxFrames; i++) {
    furthest = Math.max(furthest, w.encounter);
    if (w.phase === 'end') return { finished: true, deaths: w.stats.deaths, seconds: w.stats.frames / 60, furthest, w };
    if (w.phase === 'dead') {
      if (w.stats.deaths >= maxDeaths) break;
      retry(w);
    }
    step(w, bot(w));
  }
  return { finished: false, deaths: w.stats.deaths, seconds: w.stats.frames / 60, furthest, w };
}
