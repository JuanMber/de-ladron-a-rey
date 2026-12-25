import { describe, expect, it } from 'vitest';
import { HELD } from '../src/render/figure';
import { ARMS, BOW, RIGS, SHOTS, VETERAN } from '../src/render/rigs';
import { LEVELS } from '../src/sim/levels';
import type { Kind } from '../src/sim/types';

const SHEETS = Object.keys(import.meta.glob('../src/render/art/*.webp'));
/** El lobo no es un muñeco: se monta en `wolf.ts`. Ni la puerta, que está en `siege.ts`. El arco va aparte, en `BOW`: la cuerda tiene que seguir a la mano. */
const CAST: Kind[] = ['hero', 'hunter', 'clansman', 'warlord', ...Object.values(LEVELS).flatMap((l) => l.encounters.flatMap((e) => e.foes.map((f) => f.kind))).filter((k) => k !== 'wolf' && k !== 'gate')];

describe('láminas pintadas', () => {
  it('todo el que pisa un nivel ya pintado tiene lámina y arma pintadas', () => {
    for (const kind of CAST) {
      const rig = RIGS[kind];
      expect(rig, kind).toBeDefined();
      expect(SHEETS, kind).toContain(`../src/render/art/${rig!.sheet}.webp`);
      if (HELD[kind] !== 'bow' && !rig!.claws) expect(ARMS[rig!.arm ?? (HELD[kind] as keyof typeof ARMS)], kind).toBeDefined();
    }
  });

  it('el veterano tiene su lámina', () => expect(SHEETS).toContain(`../src/render/art/${VETERAN.sheet}.webp`));

  it('los recortes no se salen de la lámina', () => {
    const boxes = [
      BOW.box,
      ...Object.values(SHOTS).map((a) => a.box),
      ...Object.values(ARMS).map((a) => a.box),
      ...[VETERAN, ...Object.values(RIGS)].flatMap((r) => [r.head, r.torso, r.hips, r.cape, r.shield].flatMap((p) => (p ? [p.box] : []))),
    ];
    for (const [x, y, w, h] of boxes) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1024);
    }
  });
});
