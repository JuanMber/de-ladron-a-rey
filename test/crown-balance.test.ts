import { describe, expect, it } from 'vitest';
import { kingCampaign, setupRaid, TROOP_IDS, type TroopId } from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';
import { masher, play, reader } from './bots';

const SEEDS = [99, 198, 297, 396, 495];
/** Machacando se gana el trono una de cada siete veces: con cinco partidas, lo decide la suerte. */
const MANY = Array.from({ length: 12 }, (_, i) => 99 * (i + 1));
const CASES: readonly [LevelId, TroopId][] = [['alcoba', 'dragones'], ...(['shamar', 'shamu', 'trono'] as const).flatMap((id) => TROOP_IDS.map((t) => [id, t] as [LevelId, TroopId]))];

describe('equilibrio de la etapa de rey (partidas automáticas)', () => {
  for (const [id, troop] of CASES) {
    it(`${id}, con ${troop}: machacar no basta y leer al enemigo sí`, () => {
      const raid = (seed: number) => createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(kingCampaign(), id, null, troop));
      expect(MANY.filter((s) => play(raid(s), masher, 5).finished).length).toBeLessThanOrEqual(3);
      expect(SEEDS.filter((s) => play(raid(s), reader, 8).finished).length).toBeGreaterThanOrEqual(4);
    }, 30000);
  }
});
