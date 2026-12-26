import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING, KINDS, sanitizeTuning } from '../src/sim/tuning';
import { isFighting, kill, startAttack } from '../src/sim/fighter';
import { scare } from '../src/sim/morale';
import { LEVELS } from '../src/sim/levels';
import { createWorld, retry, sparedCount } from '../src/sim/world';
import { arena, press, run } from './helpers';

const ENCOUNTERS = LEVELS.callejon.encounters;

describe('moral', () => {
  it('un remate cerca hace dudar al guardia y huir al bandido', () => {
    const w = arena([{ kind: 'guard', dx: 60 }, { kind: 'guard', dx: 200 }, { kind: 'bandit', dx: -200 }, { kind: 'guard', dx: 900 }]);
    w.foes[0]!.hp = 5;
    press(w, { grab: true }, 12);
    press(w, { grab: true }, 40);
    expect(w.foes[1]!.mood).toBe('doubt');
    expect(w.foes[2]!.mood).toBe('flee');
    expect(w.foes[3]!.mood).toBe('firm');
  });

  it('el último en pie se rinde en vez de huir y deja de atacar', () => {
    const w = arena([{ kind: 'guard', dx: 200 }, { kind: 'captain', dx: 400 }]);
    kill(w, w.foes[1]!, 'finisher');
    scare(w, w.foes[0]!, 999);
    expect(w.foes[0]!.state).toBe('surrender');
    run(w, 300);
    expect(w.hero.hp).toBe(100);
  });

  it('el capitán no conoce el miedo', () => {
    const w = arena([{ kind: 'captain', dx: 200 }]);
    scare(w, w.foes[0]!, 999);
    expect(w.foes[0]!.mood).toBe('firm');
  });

  it('nunca atacan más enemigos a la vez que el límite', () => {
    const w = arena([{ kind: 'guard', dx: 150 }, { kind: 'guard', dx: -150 }, { kind: 'guard', dx: 250 }, { kind: 'guard', dx: -250 }], { maxAttackers: 1, foeDamage: 0 });
    for (const f of w.foes) f.cooldown = 0;
    for (let i = 0; i < 900; i++) {
      run(w, 1);
      expect(w.foes.filter((f) => f.engaged > 0 && isFighting(f)).length).toBeLessThanOrEqual(1);
    }
  });
});

describe('nivel', () => {
  it('el encuentro termina aunque el último enemigo huya o se rinda', () => {
    for (const kind of ['bandit', 'guard'] as const) {
      const w = arena([{ kind, dx: 200 }]);
      scare(w, w.foes[0]!, 999);
      const events = run(w, 3);
      expect(events.some((e) => e.type === 'clear')).toBe(true);
      expect(w.phase).toBe('walk');
    }
  });

  it('el que huye acaba por salir de pantalla', () => {
    const w = arena([{ kind: 'bandit', dx: 200 }, { kind: 'brute', dx: 300 }]);
    scare(w, w.foes[0]!, 999);
    run(w, 400);
    expect(w.foes[0]!.state).toBe('gone');
    expect(w.stats.fled).toBe(1);
  });

  it('caer reinicia solo el encuentro actual', () => {
    const w = createWorld(1, { ...DEFAULT_TUNING });
    w.encounter = 2;
    w.hero.x = ENCOUNTERS[2]!.x;
    run(w, 2);
    expect(w.phase).toBe('fight');
    w.hero.hp = 0;
    kill(w, w.hero, 'blade');
    run(w, 5);
    expect(w.phase).toBe('dead');
    retry(w);
    expect(w.phase).toBe('fight');
    expect(w.encounter).toBe(2);
    expect(w.hero.hp).toBe(100);
    expect(w.foes).toHaveLength(ENCOUNTERS[2]!.foes.length);
    expect(w.stats.deaths).toBe(1);
  });

  const beaten = () => {
    const w = arena([{ kind: 'captain', dx: 90 }, { kind: 'guard', dx: 250 }]);
    w.foes[0]!.hp = 5;
    press(w, { heavy: true }, 30); // el capitán puede parar los ligeros
    expect(w.phase).toBe('choice');
    return w;
  };

  it('el capitán cae de rodillas, los suyos se rinden o huyen y llega la elección', () => {
    const w = beaten();
    expect(w.foes[0]!.state).toBe('kneel');
    expect(isFighting(w.foes[1]!)).toBe(false);
    expect(w.phase).toBe('choice');
  });

  it('no elige por accidente: ignora lo pulsado en el primer instante', () => {
    const w = beaten();
    press(w, { grab: true }, 5);
    expect(w.ending).toBeNull();
  });

  it('se puede rematar, aunque se tarde en decidir', () => {
    const w = beaten();
    run(w, 1000);
    const events = press(w, { grab: true }, 60);
    expect(events.some((e) => e.type === 'finisher')).toBe(true);
    expect(w.ending).toBe('killed');
    run(w, 200);
    expect(w.phase).toBe('end');
  });

  it('se puede perdonar', () => {
    const w = beaten();
    run(w, 100);
    press(w, { block: true }, 20);
    expect([w.ending, w.hero.state, w.foes[0]!.state]).toEqual(['spared', 'mercy', 'kneel']);
    run(w, 230);
    expect([w.phase, w.foes[0]!.state]).toEqual(['end', 'walk']);
    expect(sparedCount(w)).toBeGreaterThanOrEqual(1);
  });

  it('un capitán que mata y cae a la vez no deja la partida a medias', () => {
    const w = arena([{ kind: 'captain', dx: 90 }]);
    w.hero.hp = 1;
    startAttack(w, w.foes[0]!, 'cut');
    run(w, 60);
    expect(w.phase).toBe('dead');
  });
});

describe('ajustes guardados', () => {
  it('lo corrupto vuelve a los valores originales', () => {
    for (const bad of [null, 'hola', 7, [], { hitstop: 'x', shake: NaN, foeDamage: Infinity }]) expect(sanitizeTuning(bad)).toEqual(DEFAULT_TUNING);
  });
  it('conserva lo válido y recorta lo exagerado', () => {
    const t = sanitizeTuning({ hitstop: 2, maxAttackers: 99, otro: 1 });
    expect(t.hitstop).toBe(2);
    expect(t.maxAttackers).toBe(4);
    expect(Object.keys(t).sort()).toEqual(Object.keys(DEFAULT_TUNING).sort());
  });
  it('todos los tipos de enemigo tienen ataques', () => {
    for (const [k, v] of Object.entries(KINDS)) if (k !== 'hero' && !v.still) expect(v.attacks.length).toBeGreaterThan(0);
  });
});
