import { describe, expect, it } from 'vitest';
import { kingCampaign, setupRaid } from '../src/campaign/campaign';
import { troop } from '../src/sim/allies';
import { hurt, setState, startAttack } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { arena, input, pin, press, run } from './helpers';

const veteran = (w: World): World => { w.setup = { ...w.setup, veteran: true }; return w; };
/** El rey en la llanura, con la pelea empezada. */
function king(): World {
  const w = createWorld(5, { ...DEFAULT_TUNING }, LEVELS.shamar, setupRaid(kingCampaign(), 'shamar'));
  w.hero.x = w.level.encounters[0]!.x;
  w.camX = w.hero.x - 400;
  for (let i = 0; i < 400 && w.phase !== 'fight'; i++) step(w, input());
  for (const f of w.foes) f.cooldown = 1e6;
  return w;
}

describe('tajo al rodar', () => {
  it('sale de la voltereta y pega más que un golpe ligero', () => {
    const w = arena([{ kind: 'guard', dx: 200 }]);
    const f = w.foes[0]!;
    press(w, { dodge: true, x: 1 }, 5);
    press(w, { light: true, x: 1 }, 7);
    expect(w.hero.attack).toBe('roll');
    run(w, 14);
    expect(f.maxHp - f.hp).toBeGreaterThan(w.tuning.lightDamage);
    expect(w.hero.stamina).toBeLessThan(70);
  });

  it('vale también un instante después de levantarse, y luego ya no', () => {
    for (const [wait, want] of [[RULES.dodgeFrames + 3, 'roll'], [RULES.dodgeFrames + 20, 'light']] as const) {
      const w = arena([{ kind: 'guard', dx: 300 }]);
      press(w, { dodge: true, x: 1 }, wait);
      press(w, { light: true }, 1);
      expect(w.hero.attack).toBe(want);
    }
  });

  it('esquivar no se convierte en golpe si no lo pides', () => {
    const w = arena([{ kind: 'guard', dx: 200 }]);
    press(w, { dodge: true, x: 1 }, 40);
    expect(w.hero.state).toBe('idle');
    expect(w.foes[0]!.hp).toBe(w.foes[0]!.maxHp);
  });
});

describe('salto con mazazo', () => {
  it('cae encima de quien está lejos, lo tumba y le rompe el escudo', () => {
    const w = arena([{ kind: 'brute', dx: 330 }]);
    const f = w.foes[0]!;
    const shield = f.shield;
    press(w, { dodge: true, x: 1 }, 6);
    press(w, { heavy: true, x: 1 }, 8);
    expect(w.hero.attack).toBe('leap');
    let high = 0;
    for (let i = 0; i < 30; i++) { run(w, 1); high = Math.max(high, w.hero.lift); }
    expect(high).toBeGreaterThan(60);
    expect(w.hero.lift).toBe(0);
    expect(f.shield < shield || f.state === 'down').toBe(true);
  });

  it('en el aire, los tajos pasan por debajo', () => {
    const w = arena([{ kind: 'guard', dx: 60 }]);
    startAttack(w, w.hero, 'leap');
    w.hero.lift = 60;
    w.hero.t = 10;
    const f = w.foes[0]!;
    f.state = 'attack'; f.attack = 'slash'; f.t = 32; f.hitIds = [];
    run(w, 3);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('si te lo cortan, bajas al suelo', () => {
    const w = arena([]);
    startAttack(w, w.hero, 'leap');
    run(w, 10);
    setState(w.hero, 'stagger', 30);
    run(w, 12);
    expect(w.hero.lift).toBe(0);
  });
});

describe('molinete', () => {
  it('de mercenario, golpea a los dos lados', () => {
    const w = veteran(arena([{ kind: 'bandit', dx: 70 }, { kind: 'bandit', dx: -70 }]));
    run(w, 4, { block: true });
    press(w, { block: true, heavy: true }, 34);
    for (const f of w.foes) expect(f.hp).toBeLessThan(f.maxHp);
  });

  it('un ladrón todavía no sabe hacerlo', () => {
    const w = arena([{ kind: 'bandit', dx: 70 }]);
    run(w, 4, { block: true });
    press(w, { block: true, heavy: true }, 3);
    expect(w.hero.attack).toBe('heavy');
  });

  it('cansa: tres seguidos te dejan sin aliento', () => {
    const w = veteran(arena([]));
    let n = 0;
    for (let i = 0; i < 200; i++) { step(w, input({ block: true, heavy: i % 6 === 0 })); if (w.events.some((e) => e.type === 'swing')) n++; }
    expect(n).toBeLessThan(4);
  });
});

describe('grito de guerra', () => {
  it('la furia se junta pegando, y solo la junta el rey', () => {
    const w = king();
    pin(w.foes[0]!, 80, w);
    press(w, { light: true }, 20);
    expect(w.fury).toBeGreaterThan(0);
    const thief = arena([{ kind: 'guard', dx: 80 }]);
    press(thief, { light: true }, 20);
    expect(thief.fury).toBe(0);
  });

  it('parar a tiempo da más furia que quedarse cubierto', () => {
    const parry = (wait: number): number => {
      const w = king();
      setState(w.hero, 'block');
      w.hero.t = wait;
      hurt(w, w.hero, { id: 'slash', fromX: w.hero.x + w.hero.facing * 60, attacker: w.foes[0]! });
      return w.fury;
    };
    expect(parry(4)).toBe(RULES.furyParry);
    expect(parry(60)).toBe(0);
  });

  it('sin furia no hay grito; con ella, los débiles se quiebran y los tuyos se crecen', () => {
    const w = king();
    press(w, { cry: true }, 4);
    expect(w.hero.state).not.toBe('attack');
    w.fury = 100;
    for (const f of w.foes) f.x = w.hero.x + 150;
    const before = w.foes.map((f) => f.morale);
    const seen = press(w, { cry: true }, 30);
    expect(seen.some((e) => e.type === 'cry')).toBe(true);
    expect(w.fury).toBe(0);
    expect(w.heart).toBeGreaterThan(0);
    expect(w.foes.every((f, i) => f.morale < before[i]! || f.mood === 'flee' || f.mood === 'surrender')).toBe(true);
    expect(w.foes.some((f) => f.mood === 'flee' || f.mood === 'surrender' || f.mood === 'doubt')).toBe(true);
    expect(troop(w).length).toBeGreaterThan(0);
  });
});
