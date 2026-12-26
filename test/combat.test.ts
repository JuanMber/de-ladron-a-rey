import { describe, expect, it } from 'vitest';
import { ATTACKS, RULES } from '../src/sim/tuning';
import { setState, startAttack } from '../src/sim/fighter';
import type { Input } from '../src/sim/types';
import { arena, input, pin, press, run } from './helpers';
import { step } from '../src/sim/world';

describe('golpes', () => {
  it('solo acierta en los fotogramas activos', () => {
    const w = arena([{ kind: 'guard', dx: 80 }]);
    const g = w.foes[0]!;
    press(w, { light: true }, ATTACKS.light.windup - 2);
    expect(g.hp).toBe(g.maxHp);
    run(w, 4);
    expect(g.hp).toBe(g.maxHp - 10);
  });

  it('golpea una vez a cada enemigo por ataque', () => {
    const w = arena([{ kind: 'guard', dx: 60 }, { kind: 'guard', dx: 90, z: 60 }]);
    for (const f of w.foes) setState(f, 'stagger', 40); // sin sitio que buscar
    press(w, { light: true }, 27);
    expect(w.foes.map((f) => f.maxHp - f.hp)).toEqual([10, 10]);
  });

  it('no acierta de espaldas, lejos ni en otra línea de profundidad', () => {
    const w = arena([{ kind: 'guard', dx: -150 }, { kind: 'guard', dx: 300 }, { kind: 'guard', dx: 80, z: 20 + RULES.aimDepth + 12 }]);
    w.hero.z = 20;
    press(w, { light: true }, 14);
    expect(w.foes.every((f) => f.hp === f.maxHp)).toBe(true);
  });

  describe('puntería', () => {
    const struck = (dx: number, z: number, over: Partial<Input> = {}): boolean => {
      const w = arena([{ kind: 'guard', dx, z }]);
      Object.assign(w.foes[0]!, { state: 'stagger', duration: 200 });
      return press(w, { light: true, ...over }, 20).some((e) => e.type === 'hit');
    };
    it('no hace falta estar alineado: da el paso hacia quien tiene cerca', () => {
      expect(struck(90, 50 + 50)).toBe(true);
      expect(struck(90, 50 - 50)).toBe(true);
      expect(struck(140, 50 + 30)).toBe(true);
    });
    it('se gira hacia quien tiene pegado a la espalda, salvo que se pulse otra dirección', () => {
      expect(struck(-70, 50)).toBe(true);
      expect(struck(-70, 50, { x: 1 })).toBe(false);
    });
    it('no hiere sin querer a quien se ha rendido junto a otro que pelea', () => {
      const w = arena([{ kind: 'guard', dx: 70 }, { kind: 'guard', dx: 80 }]);
      Object.assign(w.foes[0]!, { state: 'surrender', mood: 'surrender' });
      Object.assign(w.foes[1]!, { state: 'stagger', duration: 200 });
      press(w, { light: true }, 20);
      expect(w.foes[0]!.hp).toBe(w.foes[0]!.maxHp);
      expect(w.foes[1]!.hp).toBeLessThan(w.foes[1]!.maxHp);
    });
  });

  it('congela la acción y empuja, más con el golpe pesado', () => {
    const measure = (a: 'light' | 'heavy') => {
      const w = arena([{ kind: 'guard', dx: 80 }]);
      step(w, input({ [a]: true }));
      let stop = 0;
      for (let i = 0; i < 60 && !stop; i++) { step(w, input()); stop = w.hitstop; }
      const x = w.foes[0]!.x;
      run(w, 20);
      return { stop, push: w.foes[0]!.x - x, state: w.foes[0]!.state };
    };
    const l = measure('light');
    const h = measure('heavy');
    expect(l.stop).toBe(5);
    expect(h.stop).toBe(12);
    expect(h.push).toBeGreaterThan(l.push * 2);
    expect(h.state).toBe('down');
  });

  it('recuerda lo pulsado durante la pausa de impacto', () => {
    const w = arena([{ kind: 'guard', dx: 80 }]);
    w.hitstop = 8;
    press(w, { heavy: true });
    expect(w.hero.state).toBe('idle');
    run(w, 1);
    expect(w.hero.attack).toBe('heavy');
  });

  it('el tercer golpe ligero seguido separa al enemigo: no hay combo infinito', () => {
    const w = arena([{ kind: 'guard', dx: 80 }]);
    const c = w.foes[0]!;
    c.hp = c.maxHp = 500;
    for (let i = 0; i < 2; i++) { pin(c, 80, w); setState(c, 'idle'); press(w, { light: true }, 28); }
    expect(c.armor).toBe(0);
    pin(c, 80, w);
    setState(c, 'idle');
    press(w, { light: true }, 14);
    expect(c.armor).toBeGreaterThan(0);
    expect(c.x - w.hero.x).toBeGreaterThan(100);
  });
});

describe('estamina', () => {
  it('machacar agota, y agotado no se puede atacar y duele más', () => {
    const w = arena([{ kind: 'guard', dx: 300 }]);
    for (let i = 0; i < 400 && !w.hero.exhausted; i++) step(w, input({ light: true }));
    expect(w.hero.exhausted).toBe(true);
    run(w, 30);
    press(w, { light: true }, 2);
    expect(w.hero.state).not.toBe('attack');
    const g = w.foes[0]!;
    w.hero.exhausted = true;
    w.hero.stamina = 0;
    pin(g, 80, w);
    startAttack(w, g, 'slash');
    run(w, 40);
    expect(w.hero.maxHp - w.hero.hp).toBeCloseTo(ATTACKS.slash.damage * RULES.exhaustedDamage);
  });

  it('se recupera descansando', () => {
    const w = arena([{ kind: 'guard', dx: 400 }]);
    w.hero.stamina = 0;
    w.hero.exhausted = true;
    w.hero.rested = 0;
    run(w, 200);
    expect(w.hero.exhausted).toBe(false);
    expect(w.hero.stamina).toBe(100);
  });
});

describe('defensa', () => {
  const attackOn = (setup: (w: ReturnType<typeof arena>) => void, held = {}) => {
    const w = arena([{ kind: 'guard', dx: 85 }]);
    setup(w);
    startAttack(w, w.foes[0]!, 'slash');
    const events = run(w, 45, held);
    return { w, events };
  };

  it('el bloqueo de frente evita el daño y cuesta estamina', () => {
    const { w, events } = attackOn(() => {}, { block: true });
    expect(w.hero.hp).toBe(100);
    expect(w.hero.stamina).toBeLessThan(100);
    expect(events.some((e) => e.type === 'block')).toBe(true);
  });

  it('el bloqueo no cubre la espalda', () => {
    const { w } = attackOn((w) => { w.hero.facing = -1; }, { block: true });
    expect(w.hero.hp).toBeLessThan(100);
  });

  it('sin estamina se rompe la guardia', () => {
    const { w, events } = attackOn((w) => { w.hero.stamina = 5; }, { block: true });
    expect(events.some((e) => e.type === 'guardBreak')).toBe(true);
    expect(w.hero.exhausted).toBe(true);
  });

  it('la esquiva a tiempo evita el golpe', () => {
    const w = arena([{ kind: 'guard', dx: 60 }]);
    const g = w.foes[0]!;
    startAttack(w, g, 'slash');
    run(w, ATTACKS.slash.windup - 4);
    press(w, { dodge: true, x: 1 }, 16);
    expect(w.hero.hp).toBe(100);
  });

  it('el escudo del bruto para los ligeros, rebota y se rompe con pesados', () => {
    const w = arena([{ kind: 'brute', dx: 85 }]);
    const b = w.foes[0]!;
    press(w, { light: true }, 12);
    expect(b.hp).toBe(b.maxHp);
    expect(w.hero.state).toBe('stagger');
    const events = [];
    for (let i = 0; i < 2; i++) { run(w, 60); pin(b, 85, w); w.hero.stamina = 100; events.push(...press(w, { heavy: true }, 34)); }
    expect(events.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(b.shield).toBe(0);
    expect(b.hp).toBe(b.maxHp);
  });
});

describe('agarre y remate', () => {
  it('remata al débil, sin gastar estamina en el remate', () => {
    const w = arena([{ kind: 'guard', dx: 60 }]);
    const g = w.foes[0]!;
    g.hp = 10;
    press(w, { grab: true }, 12);
    expect(g.state).toBe('held');
    const before = w.hero.stamina;
    const events = press(w, { grab: true }, 40);
    expect(events.some((e) => e.type === 'finisher')).toBe(true);
    expect(g.state).toBe('finished');
    expect(w.hero.stamina).toBeGreaterThanOrEqual(before);
  });

  it('al que aguanta se le lanza y arrolla a otros', () => {
    const w = arena([{ kind: 'guard', dx: 60 }, { kind: 'guard', dx: 150 }]);
    press(w, { grab: true }, 12);
    press(w, { grab: true }, 12);
    expect(w.foes[0]!.state).toBe('down');
    expect(w.foes[1]!.hp).toBeLessThan(w.foes[1]!.maxHp);
  });

  it('no se agarra a quien aún lleva escudo', () => {
    const w = arena([{ kind: 'brute', dx: 60 }]);
    press(w, { grab: true }, 12);
    expect(w.foes[0]!.state).not.toBe('held');
  });

  it('si golpean al héroe mientras agarra, nadie se queda congelado', () => {
    const w = arena([{ kind: 'guard', dx: 60 }, { kind: 'guard', dx: -80 }]);
    press(w, { grab: true }, 12);
    startAttack(w, w.foes[1]!, 'slash');
    run(w, 36);
    expect(w.hero.partner).toBeNull();
    expect(w.foes[0]!.partner).toBeNull();
    run(w, 90);
    expect(w.foes[0]!.state).not.toBe('held');
    expect(['idle', 'walk']).toContain(w.hero.state);
  });

  it('sostenerlo demasiado lo suelta', () => {
    const w = arena([{ kind: 'guard', dx: 60 }]);
    press(w, { grab: true }, 12 + RULES.holdFrames);
    expect(w.foes[0]!.state).not.toBe('held');
    expect(w.hero.partner).toBeNull();
  });
});
