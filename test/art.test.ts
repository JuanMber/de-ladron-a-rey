import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/render/figure';
import { ARMS, RIGS } from '../src/render/rigs';
import { LEVELS } from '../src/sim/levels';
import type { Kind } from '../src/sim/types';

const SHEETS = Object.keys(import.meta.glob('../src/render/art/*.webp'));
const CAST: Kind[] = ['hero', 'hunter', ...LEVELS.callejon.encounters.flatMap((e) => e.foes.map((f) => f.kind))];

describe('láminas pintadas', () => {
  it('todo el que pisa el callejón tiene lámina y arma pintadas', () => {
    for (const kind of CAST) {
      const rig = RIGS[kind];
      expect(rig, kind).toBeDefined();
      expect(SHEETS, kind).toContain(`../src/render/art/${rig!.sheet}.webp`);
      expect(ARMS[LOOKS[kind].weapon as keyof typeof ARMS], kind).toBeDefined();
    }
  });

  it('el arquero tiene lámina; su arco se dibuja con la cuerda en la mano', () => {
    expect(RIGS.archer).toBeDefined();
    expect(SHEETS).toContain(`../src/render/art/${RIGS.archer!.sheet}.webp`);
    expect(LOOKS.archer.weapon).toBe('bow');
  });

  it('los recortes no se salen de la lámina', () => {
    const boxes = [
      ...Object.values(ARMS).map((a) => a.box),
      ...Object.values(RIGS).flatMap((r) => [r.head, r.torso, r.hips, r.cape, r.shield].flatMap((p) => (p ? [p.box] : []))),
    ];
    for (const [x, y, w, h] of boxes) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1024);
    }
  });
});
