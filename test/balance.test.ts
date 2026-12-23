import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';
import { masher, play, reader } from './bots';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => s * 99);
const fresh = (seed: number) => createWorld(seed, { ...DEFAULT_TUNING });

describe('equilibrio (partidas automáticas)', () => {
  it('machacar el golpe ligero no gana el nivel ni con diez reintentos', () => {
    for (const s of SEEDS) expect(play(fresh(s), masher, 10).finished, `semilla ${s}`).toBe(false);
  });

  it('machacar cuesta una muerte antes de llegar al capitán en la mayoría de partidas', () => {
    const early = SEEDS.filter((s) => play(fresh(s), masher, 0).furthest < 4).length;
    expect(early).toBeGreaterThan(SEEDS.length / 2);
  });

  it('leer al enemigo gana con pocas muertes', () => {
    for (const s of SEEDS) {
      const r = play(fresh(s), reader, 3);
      expect(r.finished, `semilla ${s}`).toBe(true);
      expect(r.w.stats.finished + r.w.stats.fled).toBeGreaterThan(0);
    }
  });

  it('la misma semilla da la misma partida', () => {
    const a = play(fresh(42), reader, 3);
    const b = play(fresh(42), reader, 3);
    expect(a.w.stats).toEqual(b.w.stats);
  });
});
