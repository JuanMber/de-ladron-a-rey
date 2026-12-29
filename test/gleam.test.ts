import { describe, expect, it } from 'vitest';
import { gleamOn, GLEAM, hushed, sheenOf, type Sheen } from '../src/render/gleam';
import { MOODS } from '../src/render/look';
import type { Fighter } from '../src/sim/types';

const SKY: Sheen = { x: 0.7, y: -0.7, k: 1 };
const DARK = { side: 0, k: 0, color: [255, 160, 80] } as const;

describe('el reflejo de la hoja', () => {
  it('corre de la guarda a la punta al girarla, sin saltos', () => {
    let last: number | null = null;
    let seen = 0;
    // De través a la luz y subiendo hacia ella.
    for (let a = Math.PI / 4 + 0.7; a > Math.PI / 4 - 0.7; a -= 0.02) {
      const g = gleamOn(a, SKY, 0);
      if (!g) continue;
      if (last !== null) { expect(g.at).toBeGreaterThan(last); expect(g.at - last).toBeLessThan(0.03); }
      last = g.at;
      seen++;
    }
    expect(seen).toBeGreaterThan(40);
  });
  it('apuntando a la luz no brilla, y nace y muere en los extremos', () => {
    expect(gleamOn(-Math.PI / 4, SKY, 1)).toBeNull();
    let was = gleamOn(-Math.PI, SKY, 1)?.k ?? 0;
    for (let a = -Math.PI; a < Math.PI; a += 0.02) { const k = gleamOn(a, SKY, 1)?.k ?? 0; expect(Math.abs(k - was)).toBeLessThan(0.08); was = k; }
  });
  it('quieta apenas brilla; en movimiento, más', () => {
    const [still, fast] = [gleamOn(Math.PI / 4, SKY, 0)!, gleamOn(Math.PI / 4, SKY, 1)!];
    expect(still.k).toBeCloseTo(GLEAM.still);
    expect(fast.k).toBeGreaterThan(still.k * 1.8);
  });
  it('mirando al otro lado, la luz le llega por el otro', () => {
    const [right, left] = [sheenOf(MOODS.callejon, DARK, 1, 1), sheenOf(MOODS.callejon, DARK, -1, 1)];
    expect(right.x).toBe(-left.x);
    // Junto a un fuego manda el fuego.
    expect(sheenOf(MOODS.callejon, { ...DARK, side: -1, k: 1 }, 1, 1).x).toBeLessThan(0);
  });
  it('un enemigo que arma el golpe no brilla hasta que ha pasado: ahí solo habla el aviso', () => {
    const foe = (t: number, over: Partial<Fighter> = {}) => hushed({ kind: 'guard', ally: false, state: 'attack', attack: 'slash', t, ...over }, 40);
    for (let t = GLEAM.hush; t < 40; t++) expect(foe(t)).toBe(0);
    expect(foe(40)).toBe(0);
    expect(foe(40 + GLEAM.hush)).toBe(GLEAM.rest);
    expect(foe(20, { state: 'idle', attack: null })).toBe(GLEAM.rest);
    expect(foe(20, { ally: true })).toBe(GLEAM.rest);
    expect(foe(20, { kind: 'hero' })).toBe(GLEAM.hero);
  });
});
