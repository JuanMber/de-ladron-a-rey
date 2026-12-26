import { DEFAULT_TUNING, type Tuning } from '../src/sim/tuning';
import type { Fighter, Input, Kind, SimEvent, World } from '../src/sim/types';
import { createFighter } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { createWorld, NO_INPUT, step } from '../src/sim/world';

const ENCOUNTERS = LEVELS.callejon.encounters;

export const input = (over: Partial<Input> = {}): Input => ({ ...NO_INPUT, ...over });

/** Un héroe en mitad del primer encuentro, solo con los enemigos que se pidan y quietos. */
export function arena(foes: { kind: Kind; dx: number; z?: number }[], tuning: Partial<Tuning> = {}): World {
  const w = createWorld(7, { ...DEFAULT_TUNING, ...tuning });
  const x = ENCOUNTERS[0]!.x;
  w.phase = 'fight';
  w.camX = w.lockX = w.arena = x - 400;
  w.hero.x = x;
  w.hero.z = 50;
  for (const s of foes) {
    const f = createFighter(w.nextId++, s.kind, x + s.dx, s.z ?? 50, 0);
    f.facing = s.dx > 0 ? -1 : 1;
    f.cooldown = 100000;
    w.foes.push(f);
  }
  return w;
}

/** Avanza `n` fotogramas de juego (sin contar la pausa de impacto) y junta los eventos. */
export function run(w: World, n: number, held: Partial<Input> = {}): SimEvent[] {
  const seen: SimEvent[] = [];
  const end = w.frame + n;
  for (let guard = 0; w.frame < end && guard < 100000; guard++) {
    step(w, input(held));
    seen.push(...w.events);
  }
  return seen;
}

export function press(w: World, action: Partial<Input>, frames = 0): SimEvent[] {
  step(w, input(action));
  const first = [...w.events];
  return frames > 0 ? [...first, ...run(w, frames)] : first;
}

/** Deja a un enemigo clavado en su sitio para probar un golpe concreto. */
export const pin = (f: Fighter, dx: number, w: World): void => { f.x = w.hero.x + dx; f.z = w.hero.z; f.vx = 0; };
