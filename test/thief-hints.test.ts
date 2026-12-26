import { describe, expect, it } from 'vitest';
import { newCampaign, NODES, stakes, type Campaign } from '../src/campaign/campaign';
import { LEVELS } from '../src/sim/levels';
import { turnsIn } from '../src/sim/stealth';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Kind } from '../src/sim/types';
import { canSpare, createWorld, step } from '../src/sim/world';
import { arena, input, press, run } from './helpers';

/** Lo que quedaba por aclarar tras jugar la etapa de ladrón. */
describe('agarrar', () => {
  it('pulsado mientras acaba el golpe, agarra al terminar', () => {
    const w = arena([{ kind: 'bandit', dx: 70 }]);
    press(w, { heavy: true }, 0);
    const foe = w.foes[0]!;
    foe.hp = foe.maxHp = 500;
    // Queda la mitad de la recuperación del golpe pesado: más de lo que aguantaba antes.
    run(w, 38);
    foe.state = 'idle';
    foe.x = w.hero.x + 35;
    foe.vx = 0;
    foe.safe = 0;
    expect(w.hero.state).toBe('attack');
    const seen = press(w, { grab: true }, 45);
    expect(seen.some((e) => e.type === 'grab')).toBe(true);
  });

  const cases: [Kind, string][] = [['brute', 'shield'], ['captain', 'boss']];
  it.each(cases)('%s: dice por qué no se deja', (kind, why) => {
    const w = arena([{ kind, dx: 60 }]);
    const seen = press(w, { grab: true }, 20);
    expect(seen.find((e) => e.type === 'refused')).toMatchObject({ why });
  });

  it('al aire no protesta nadie', () => {
    expect(press(arena([{ kind: 'guard', dx: 400 }]), { grab: true }, 20).some((e) => e.type === 'refused')).toBe(false);
  });
});

describe('el centinela', () => {
  it('se da la vuelta cuando se avisa', () => {
    const w = createWorld(3, { ...DEFAULT_TUNING }, LEVELS.caravana);
    for (let i = 0; i < 900 && w.phase === 'walk'; i++) step(w, input({ x: 1 }));
    expect(w.phase).toBe('prowl');
    const f = w.foes.find((q) => q.patrols)!;
    w.hero.x -= 400;
    let turns = 0;
    for (let i = 0; i < 1100; i++) {
      const [left, facing] = [turnsIn(f), f.facing];
      step(w, input());
      if (i > 520 && f.facing !== facing) { turns++; expect(left).toBeLessThanOrEqual(1); }
    }
    expect(turns).toBeGreaterThan(1);
    expect(RULES.turnWarn).toBeLessThan(260);
  });
});

describe('rematar o perdonar', () => {
  it('cada jefe que se puede perdonar dice qué cambia con cada botón', () => {
    const c = newCampaign();
    for (const { id } of NODES) {
      const can = canSpare(createWorld(1, { ...DEFAULT_TUNING }, LEVELS[id]));
      expect(Boolean(stakes(c, id).killed && stakes(c, id).spared), id).toBe(can);
    }
  });

  it('en un repaso no promete lo que ya se decidió', () => {
    const c: Campaign = { ...newCampaign(), done: { callejon: 'killed', mazmorras: 'spared' } };
    expect(stakes(c, 'callejon').spared).not.toContain('favor');
    expect(stakes(c, 'mazmorras').spared).toBe('');
  });
});
