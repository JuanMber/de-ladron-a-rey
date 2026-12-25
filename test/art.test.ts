import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/render/figure';
import { ARMS, BOW, RIGS, SHOTS } from '../src/render/rigs';
import { LEVELS } from '../src/sim/levels';
import type { Kind } from '../src/sim/types';

const SHEETS = Object.keys(import.meta.glob('../src/render/art/*.webp'));
/** El lobo no es un muñeco: se monta en `wolf.ts`. El arco va aparte, en `BOW`: la cuerda tiene que seguir a la mano. */
const CAST: Kind[] = ['hero', 'hunter', 'clansman', 'warlord', ...[LEVELS.callejon, LEVELS.caravana, LEVELS.mazmorras, LEVELS.torre, LEVELS.aldea, LEVELS.puente, LEVELS.foso].flatMap((l) => l.encounters.flatMap((e) => e.foes.map((f) => f.kind))).filter((k) => k !== 'wolf')];

describe('láminas pintadas', () => {
  it('todo el que pisa un nivel ya pintado tiene lámina y arma pintadas', () => {
    for (const kind of CAST) {
      const rig = RIGS[kind];
      expect(rig, kind).toBeDefined();
      expect(SHEETS, kind).toContain(`../src/render/art/${rig!.sheet}.webp`);
      if (LOOKS[kind].weapon !== 'bow' && !rig!.claws) expect(ARMS[rig!.arm ?? (LOOKS[kind].weapon as keyof typeof ARMS)], kind).toBeDefined();
    }
  });

  it('los recortes no se salen de la lámina', () => {
    const boxes = [
      BOW.box,
      ...Object.values(SHOTS).map((a) => a.box),
      ...Object.values(ARMS).map((a) => a.box),
      ...Object.values(RIGS).flatMap((r) => [r.head, r.torso, r.hips, r.cape, r.shield].flatMap((p) => (p ? [p.box] : []))),
    ];
    for (const [x, y, w, h] of boxes) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1024);
    }
  });
});
