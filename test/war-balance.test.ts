import { describe, expect, it } from 'vitest';
import { setupRaid, veteranCampaign, type Realm } from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';
import { masher, play, reader } from './bots';

const SEEDS = [99, 198, 297, 396, 495];
const CASES: readonly [LevelId, Realm | null][] = [
  ['aldea', null], ['foso', null], ['puente', 'corona'], ['puente', 'clanes'], ['puente', null], ['fortaleza', 'corona'], ['fortaleza', 'clanes'], ['fortaleza', null],
];

describe('equilibrio de la etapa de mercenario (partidas automáticas)', () => {
  for (const [id, realm] of CASES) {
    // Con compañero es cuando más tienta machacar y dejar que otro pelee.
    it(`${id}${realm ? `, con ${realm}` : ''}: machacar no basta y leer al enemigo sí`, () => {
      const raid = (seed: number, companion: 'capitan' | null) =>
        createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid({ ...veteranCampaign(), companion }, id, realm));
      expect(SEEDS.filter((s) => play(raid(s, 'capitan'), masher, 5).finished).length).toBeLessThanOrEqual(1);
      expect(SEEDS.filter((s) => play(raid(s, null), reader, 8).finished).length).toBeGreaterThanOrEqual(4);
    }, 30000);
  }
});
