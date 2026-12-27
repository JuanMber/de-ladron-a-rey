import { describe, expect, it } from 'vitest';
import { ending, opening } from '../src/campaign/saga';
import { kingCampaign, newCampaign, veteranCampaign } from '../src/campaign/campaign';
import { createWorld } from '../src/sim/world';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import type { Kind } from '../src/sim/types';
import { DRAGON, faceOn, IN_BED, KING, KOTHIAN, RIGS, VETERAN } from '../src/render/rigs';
import { CREATURES, mienOf } from '../src/render/view';

describe('Caras y cuadros', () => {
  it('todos tienen cara de dolor y de furia, y cada una en su casilla', () => {
    const all = [...Object.entries(RIGS).filter(([k]) => !CREATURES[k as Kind]).map(([, r]) => r), VETERAN, KING, IN_BED, DRAGON, KOTHIAN];
    const seen = new Set<string>();
    for (const rig of all) for (const mien of ['hurt', 'fury'] as const) {
      const p = faceOn(rig, mien)!;
      expect(p, rig.head.sheet ?? rig.sheet).toBeDefined();
      // El cuello cae en el mismo punto de la cabeza que siempre, y la cabeza mide lo mismo.
      const k = p.size / (rig.head.size ?? 1);
      expect(p.box[2] * k).toBeCloseTo(rig.head.box[2], 3);
      expect((p.at[1] - p.box[1]) * k).toBeCloseTo(rig.head.at[1] - rig.head.box[1], 3);
      expect(p.box[2]).toBeLessThanOrEqual(1024 / 8 + 0.01);
      expect(p.box[3]).toBeLessThanOrEqual((1024 / 8) * (222 / 166) + 0.01);
      seen.add(`${p.box[0]},${p.box[1]}`);
    }
    expect(seen.size).toBe(all.length * 2);
  });

  it('duele al recibir y se enfurece al pegar; el héroe no grita en cada tajo', () => {
    const w = createWorld(1, DEFAULT_TUNING);
    const f = { ...w.hero, kind: 'guard' as Kind };
    expect(mienOf(w, f, false)).toBeUndefined();
    expect(mienOf(w, f, true)).toBe('hurt');
    expect(mienOf(w, { ...f, state: 'stagger' }, false)).toBe('hurt');
    expect(mienOf(w, { ...f, state: 'attack', attack: 'slash', t: 1 }, false)).toBe('fury');
    expect(mienOf(w, { ...f, state: 'attack', attack: 'slash', t: 500 }, false)).toBeUndefined();
    expect(mienOf(w, { ...w.hero, state: 'attack', attack: 'light', t: 1 }, false)).toBeUndefined();
    expect(mienOf(w, { ...w.hero, state: 'attack', attack: 'heavy', t: 1 }, false)).toBe('fury');
  });

  it('cada etapa abre con su cuadro', () => {
    const has = (all: { at: string }[], name: string): boolean => all.some((s) => s.at === name);
    expect(has(opening(newCampaign()), 'cuadro-llegada')).toBe(true);
    expect(has(opening(veteranCampaign()), 'cuadro-mercenario')).toBe(true);
    expect(has(opening(kingCampaign()), 'cuadro-corona')).toBe(true);
    expect(has(ending({ ...kingCampaign(), done: { ...kingCampaign().done, trono: 'killed' } }), 'cuadro-final')).toBe(true);
  });
});
