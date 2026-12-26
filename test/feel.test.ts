import { describe, expect, it } from 'vitest';
import { joltsOf, plant, shaken, swapSides } from '../src/render/body';
import { blend, poseFor, type Pose } from '../src/render/pose';
import { paceOf, scaleOf } from '../src/render/stance';
import { startAttack, timing } from '../src/sim/fighter';
import { ATTACKS, DEFAULT_TUNING, KINDS, RULES, TUNING_FIELDS, WEAPONS } from '../src/sim/tuning';
import type { AttackId, Fighter, Input, SimEvent, WeaponId, World } from '../src/sim/types';
import { step } from '../src/sim/world';
import { arena, input, pin, press, run } from './helpers';

const hits = (events: SimEvent[]): SimEvent[] => events.filter((e) => e.type === 'hit');
/** Fotogramas de juego hasta que se cumple algo. */
const until = (w: World, done: () => boolean, held: Partial<Input> = {}): number => {
  const from = w.frame;
  for (let i = 0; i < 600 && !done(); i++) step(w, input(held));
  return w.frame - from;
};
const veteran = (w: World): World => { w.setup.veteran = true; return w; };

describe('cada golpe', () => {
  const cases: [AttackId, (w: World) => SimEvent[], number, number][] = [
    ['light', (w) => press(w, { light: true }, 40), 10, 16],
    ['heavy', (w) => press(w, { heavy: true }, 70), 26, 30],
    ['bash', (w) => [...run(veteran(w), 6, { block: true }), ...press(w, { block: true, light: true }, 40)], 5, 18],
    ['roll', (w) => [...press(w, { dodge: true, x: 1 }), ...run(w, 9, { x: 1 }), ...press(w, { light: true }, 40)], 14, RULES.dodgeCost + 20],
  ];
  it.each(cases)('%s: hace daño una sola vez, y cuesta lo que costaba', (id, go, damage, cost) => {
    const w = arena([{ kind: 'hunter', dx: id === 'roll' ? 170 : 85 }]);
    w.tuning.staminaRegen = 0;
    const foe = w.foes[0]!;
    const before = foe.hp;
    const seen = go(w);
    expect(hits(seen)).toHaveLength(1);
    expect(before - foe.hp).toBeCloseTo(damage);
    expect(RULES.stamina - w.hero.stamina).toBeCloseTo(cost);
    expect(w.hero.state).toBe('idle');
  });

  it('dura lo mismo que antes si no se hace nada más', () => {
    for (const [key, total] of [['light', 27], ['heavy', 59]] as const) {
      const w = arena([]);
      press(w, { [key]: true });
      expect(until(w, () => w.hero.state !== 'attack') + 1).toBeGreaterThanOrEqual(total);
      expect(timing(w, w.hero, key).total).toBe(total);
    }
  });

  it('el remate mata, y congela la acción más que ningún golpe', () => {
    const w = arena([{ kind: 'guard', dx: 60 }]);
    const foe = w.foes[0]!;
    foe.hp = 8;
    press(w, { grab: true }, 14);
    press(w, { grab: true });
    until(w, () => w.events.some((e) => e.type === 'finisher'));
    expect(foe.state).toBe('finished');
    expect(w.hitstop).toBeGreaterThan(ATTACKS.heavy.hitstop);
  });
});

describe('a quién alcanza', () => {
  it('si la espada apunta a alguien a dos pasos, llega', () => {
    for (const dx of [60, 100, 140, 160]) {
      const w = arena([{ kind: 'guard', dx }]);
      expect(hits(press(w, { light: true }, 40)), `a ${dx}`).toHaveLength(1);
    }
  });

  it('pero no se estira hasta quien queda lejos', () => {
    const w = arena([{ kind: 'guard', dx: 260 }]);
    expect(hits(press(w, { light: true }, 40))).toHaveLength(0);
  });

  it('cada arma conserva su alcance', () => {
    const furthest = (weapon: WeaponId): number => {
      let far = 0;
      for (let dx = 60; dx < 300; dx += 8) {
        const w = arena([{ kind: 'guard', dx }]);
        w.weapon = weapon;
        w.uses = 99;
        if (hits(press(w, { heavy: true }, 90)).length) far = dx;
      }
      return far;
    };
    const reach = (Object.keys(WEAPONS) as WeaponId[]).sort((a, b) => WEAPONS[a].reach - WEAPONS[b].reach).map(furthest);
    expect(reach).toEqual([...reach].sort((a, b) => a - b));
    expect(reach[0]!).toBeLessThan(reach.at(-1)!);
  });
});

describe('respuesta', () => {
  it('una pulsación algo adelantada no se pierde', () => {
    const w = arena([]);
    press(w, { light: true }, 27 - DEFAULT_TUNING.buffer + 1);
    const seen = press(w, { light: true }, 24);
    expect(seen.filter((e) => e.type === 'swing')).toHaveLength(1);
  });

  it('una pulsación de hace rato, sí', () => {
    const w = arena([]);
    press(w, { heavy: true }, 10);
    const seen = press(w, { light: true }, 80);
    expect(seen.filter((e) => e.type === 'swing')).toHaveLength(1); // Solo el pesado.
  });

  const wait = (key: 'light' | 'heavy', then: Partial<Input>, state: string): number => {
    const w = arena([]);
    press(w, { [key]: true });
    return until(w, () => w.hero.state === state, then) + 1;
  };

  it('tras un golpe ligero se cubre o rueda antes de acabarlo; tras uno pesado, casi al final', () => {
    for (const [then, state] of [[{ block: true }, 'block'], [{ dodge: true }, 'dodge']] as const) {
      const light = wait('light', then, state);
      const heavy = wait('heavy', then, state);
      expect(light).toBeGreaterThanOrEqual(9 + 4 + 14 * 0.6);
      expect(light).toBeLessThan(26);
      expect(heavy).toBeGreaterThanOrEqual(27 + 5 + 27 * 0.8);
      expect(heavy).toBeLessThan(59);
    }
  });

  it('no sirve para encadenar golpes más deprisa', () => {
    const w = veteran(arena([]));
    press(w, { light: true });
    until(w, () => w.hero.t < 5 && w.frame > 5, { light: true, block: true });
    expect(w.frame).toBeGreaterThanOrEqual(26);
  });

  it('el arma silba antes de dar, no a la vez', () => {
    const w = arena([{ kind: 'guard', dx: 85 }]);
    press(w, { light: true });
    const swing = until(w, () => w.events.some((e) => e.type === 'swing'));
    step(w, input());
    const contact = until(w, () => w.events.some((e) => e.type === 'hit'));
    expect(swing).toBeGreaterThan(0);
    expect(contact + 1).toBe(RULES.swingLead);
  });
});

describe('lo que se ve no cambia el combate', () => {
  it('con todos los efectos al máximo o a cero, la pelea sale igual', () => {
    const fight = (v: number): unknown => {
      const w = arena([{ kind: 'guard', dx: 120 }, { kind: 'bandit', dx: -130 }], { reaction: v, flash: v, particles: v });
      for (const f of w.foes) f.cooldown = 20;
      for (let i = 0; i < 900; i++) step(w, input({ light: i % 30 === 0, block: i % 90 > 60 }));
      return [w.hero.hp, w.hero.x, w.foes.map((f) => [f.hp, f.x, f.state])];
    };
    expect(fight(0)).toEqual(fight(2));
  });

  it('todos los ajustes del panel existen y caben entre sus límites', () => {
    for (const f of TUNING_FIELDS) {
      expect(DEFAULT_TUNING[f.key], f.key).toBeGreaterThanOrEqual(f.min);
      expect(DEFAULT_TUNING[f.key], f.key).toBeLessThanOrEqual(f.max);
    }
  });
});

describe('los cuerpos', () => {
  const armed = (p: Pose): number[] => [p.s1, p.e1, p.w];

  it('en el contacto, el arma ya ha caído: la de Conan y la de cualquiera', () => {
    for (const [kind, id] of [['hero', 'light'], ['hero', 'heavy'], ['guard', 'slash'], ['brute', 'smash'], ['captain', 'execute'], ['clansman', 'chop']] as const) {
      const w = arena(kind === 'hero' ? [] : [{ kind, dx: 300 }]);
      const f = kind === 'hero' ? w.hero : w.foes[0]!;
      startAttack(w, f, id);
      const { windup } = timing(w, f, id);
      let pose = poseFor(w, f, 0).pose;
      for (f.t = 1; f.t <= windup; f.t++) { const to = poseFor(w, f, 0); pose = blend(pose, to.pose, to.rate); }
      f.t = windup;
      const hit = armed(poseFor(w, f, 0).pose);
      armed(pose).forEach((a, i) => expect(Math.abs(a - hit[i]!), `${kind} ${id}`).toBeLessThan(0.25));
    }
  });

  it('al andar, el pie que apoya no patina', () => {
    for (const kind of ['hero', 'guard', 'bandit', 'brute', 'captain', 'soldier', 'clansman', 'knight', 'merc', 'cultist'] as const) {
      const w = arena(kind === 'hero' ? [] : [{ kind, dx: 300 }]);
      const f: Fighter = kind === 'hero' ? w.hero : w.foes[0]!;
      f.state = 'walk';
      f.facing = 1;
      const v = KINDS[kind].speed;
      let pose = poseFor(w, f, 0).pose;
      let slip = 0;
      let gone = 0;
      for (let i = 0; i < 200; i++) {
        const foot = Math.floor(f.walked / paceOf(f)) % 2 === 0 ? 'f1x' : 'f2x';
        const was = f.x + pose[foot] * scaleOf(f);
        f.x += v;
        f.walked += v;
        plant(pose, v / scaleOf(f));
        const to = poseFor(w, f, 0);
        pose = blend(pose, to.pose, to.rate);
        const same = foot === (Math.floor(f.walked / paceOf(f)) % 2 === 0 ? 'f1x' : 'f2x');
        if (i > 40 && same) { slip += Math.abs(f.x + pose[foot] * scaleOf(f) - was); gone += v; }
      }
      expect(slip / gone, kind).toBeLessThan(0.12);
    }
  });

  it('al volverse, cada pie se queda donde estaba', () => {
    const w = arena([]);
    const pose = { ...poseFor(w, w.hero, 0).pose };
    const feet = [pose.f1x, pose.f2x].sort((a, b) => a - b);
    swapSides(pose);
    expect([-pose.f1x, -pose.f2x].sort((a, b) => a - b)).toEqual(feet);
  });

  const jolts = (kind: 'guard' | 'brute', id: AttackId, held: Partial<Input>): ReturnType<typeof joltsOf> => {
    const w = arena([{ kind, dx: 95 }]);
    const foe = w.foes[0]!;
    pin(foe, 95, w);
    startAttack(w, foe, id);
    for (let i = 0; i < 80; i++) {
      step(w, input(held));
      const got = w.events.flatMap((e) => joltsOf(e, (n) => [w.hero, ...w.foes].find((f) => f.id === n)));
      if (got.length) return got;
    }
    return [];
  };

  it('un golpe fuerte sacude más que uno flojo, y uno parado se le vuelve a quien lo da', () => {
    const [soft] = jolts('guard', 'slash', {});
    const [hard] = jolts('brute', 'smash', {});
    expect(hard![1].k).toBeGreaterThan(soft![1].k);
    const stopped = jolts('guard', 'slash', { block: true });
    expect(stopped.map(([f, j]) => [f.kind, j.how])).toEqual([['hero', 'guard'], ['guard', 'stopped']]);
  });

  it('sin reacción en los ajustes, la postura queda como estaba', () => {
    const w = arena([]);
    const { pose } = poseFor(w, w.hero, 0);
    expect(shaken(pose, { k: 1, push: -1, how: 'high', heavy: true }, 0)).toBe(pose);
  });
});
