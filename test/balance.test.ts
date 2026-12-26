import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { newCampaign, setupRaid } from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { createWorld } from '../src/sim/world';
import { masher, play, reader, roller, thief } from './bots';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => s * 99);
const fresh = (seed: number) => createWorld(seed, { ...DEFAULT_TUNING });

// Son decenas de partidas enteras: con la máquina ocupada, cinco segundos no bastan.
vi.setConfig({ testTimeout: 30000 });

describe('equilibrio (partidas automáticas)', () => {
  // Con el escudo roto que sigue roto se llega siempre al capitán, y con once vidas alguna vez suena la flauta: 1 de 60 partidas.
  it('machacar el golpe ligero no gana el nivel ni con diez reintentos', () => {
    expect(SEEDS.filter((s) => play(fresh(s), masher, 10).finished).length).toBeLessThanOrEqual(1);
  }, 20_000);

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

  it('abusar del tajo al rodar o del salto cuesta más que leer al enemigo', () => {
    for (const key of ['light', 'heavy'] as const) {
      expect(SEEDS.filter((s) => play(fresh(s), roller(key), 0).finished).length, key).toBeLessThanOrEqual(3);
    }
  });

  it('la misma semilla da la misma partida', () => {
    const a = play(fresh(42), reader, 3);
    const b = play(fresh(42), reader, 3);
    expect(a.w.stats).toEqual(b.w.stats);
  });

  // El callejón ya se comprueba arriba con más rigor.
  for (const id of ['caravana', 'mazmorras', 'torre'] as const satisfies readonly LevelId[]) {
    const raid = (seed: number) => createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(newCampaign(), id));
    const few = SEEDS.slice(0, 5);
    it(`${id}: machacar no basta y leer al enemigo sí`, () => {
      expect(few.filter((s) => play(raid(s), masher, 5).finished).length).toBeLessThanOrEqual(1);
      // Veinte partidas y no cinco: en las mazmorras se gana cerca del 90 %, y con pocas una mala racha tumba la prueba.
      const many = Array.from({ length: 20 }, (_, i) => (i + 1) * 99);
      expect(many.filter((s) => play(raid(s), reader, 8).finished).length).toBeGreaterThanOrEqual(16);
    }, 30000);
    it(`${id}: también se puede entrar robando`, () => {
      const rs = few.map((s) => play(raid(s), thief, 8));
      expect(rs.filter((r) => r.finished).length).toBeGreaterThanOrEqual(4);
      if (id !== 'torre') expect(rs.every((r) => r.w.stats.robbed > 0)).toBe(true);
    }, 30000);
  }
});
