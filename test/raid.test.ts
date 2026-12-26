import { describe, expect, it } from 'vitest';
import { createFighter } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_SETUP, DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Setup, World } from '../src/sim/types';
import { canSpare, createWorld, retry, step } from '../src/sim/world';
import { arena, input, press, run } from './helpers';

/** En la caravana, justo al llegar al campamento dormido. */
function camp(setup: Partial<Setup> = {}): World {
  const w = createWorld(3, { ...DEFAULT_TUNING }, LEVELS.caravana, { ...DEFAULT_SETUP, ...setup });
  w.hero.x = LEVELS.caravana.encounters[0]!.x - 600;
  step(w, input());
  return w;
}

describe('sigilo', () => {
  it('al llegar, nadie te ha visto', () => {
    const w = camp();
    expect(w.phase).toBe('prowl');
    expect(w.foes.every((f) => !f.aware)).toBe(true);
  });

  it('agachado te acercas por la espalda; corriendo te oyen', () => {
    const near = (held: Partial<Parameters<typeof input>[0]>): World => {
      const w = camp();
      const f = w.foes[0]!;
      w.foes = [f];
      w.hero.x = f.x - 300; w.hero.z = f.z;
      for (let i = 0; i < 400 && w.hero.x < f.x - 60 && w.phase === 'prowl'; i++) step(w, input(held));
      return w;
    };
    expect(near({ x: 1, block: true }).phase).toBe('prowl');
    expect(near({ x: 1 }).phase).toBe('fight');
  });

  it('por la espalda se roba sin matar, y no hay remate', () => {
    const w = camp();
    const f = w.foes[0]!;
    w.foes = [f];
    w.hero.x = f.x - 60; w.hero.z = f.z;
    const seen = press(w, { grab: true }, 40);
    expect(seen.some((e) => e.type === 'robbed')).toBe(true);
    expect(f.state).toBe('out');
    expect(w.stats).toMatchObject({ robbed: 1, killed: 0, finished: 0, unseen: 1 });
  });

  it('de frente te ven, y la voz corre a todos', () => {
    const w = camp();
    const [a, b] = w.foes;
    a!.facing = -1; a!.patrols = false;
    w.hero.x = a!.x - 150; w.hero.z = a!.z;
    const seen = run(w, 60);
    expect(seen.some((e) => e.type === 'alarm')).toBe(true);
    expect(b!.aware).toBe(true);
  });

  it('la capa gris acorta la vista', () => {
    const spot = (sight: number): number => {
      const w = camp({ sight });
      const f = w.foes[0]!;
      w.foes = [f]; f.facing = -1;
      w.hero.x = f.x - 230; w.hero.z = f.z;
      for (let i = 0; i < 600; i++) { step(w, input({ block: true })); if (w.phase === 'fight') return i; }
      return 600;
    };
    expect(spot(0.65)).toBeGreaterThan(spot(1));
  });

  it('se puede pasar de largo', () => {
    const w = camp();
    w.foes.forEach((f) => { f.facing = 1; f.patrols = false; f.x -= 5000; });
    w.hero.x = LEVELS.caravana.encounters[0]!.x + 639;
    const seen = run(w, 3, { x: 1 });
    expect(seen).toContainEqual({ type: 'clear', index: 0, unseen: true });
    expect(w.encounter).toBe(1);
  });

  it('caer en un encuentro de sigilo lo devuelve dormido', () => {
    const w = camp();
    w.phase = 'dead';
    retry(w);
    expect(w.phase).toBe('prowl');
    expect(w.foes.every((f) => !f.aware)).toBe(true);
  });
});

describe('flechas y magia', () => {
  const shot = (kind: 'arrow' | 'bolt') => (w: World): void => {
    w.shots.push({ id: 99, kind, x: w.hero.x + 120, z: w.hero.z, vx: -9, vz: 0, damage: 12, life: 100, ally: false });
  };

  it('la flecha se para de frente, la magia no', () => {
    for (const [kind, hurt] of [['arrow', false], ['bolt', true]] as const) {
      const w = arena([{ kind: 'guard', dx: 300, z: 0 }]);
      w.hero.facing = 1;
      run(w, 8, { block: true });
      shot(kind)(w);
      run(w, 30, { block: true });
      expect(w.hero.hp < w.hero.maxHp, kind).toBe(hurt);
    }
  });

  it('la magia se esquiva', () => {
    const w = arena([{ kind: 'guard', dx: 300, z: 0 }]);
    shot('bolt')(w);
    run(w, 7);
    press(w, { dodge: true, z: 1 }, 30);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('lo que brota del suelo avisa antes de hacer daño', () => {
    const w = arena([{ kind: 'guard', dx: 300, z: 0 }]);
    w.hazards.push({ id: 5, kind: 'serpent', x: w.hero.x, z: w.hero.z, t: 0, damage: 18, hit: false });
    run(w, RULES.hazardWarn - 2);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    run(w, 20);
    expect(w.hero.hp).toBeLessThan(w.hero.maxHp);
  });

  it('el muerto se levanta una vez, salvo que caiga de un golpe pesado', () => {
    for (const [action, rises] of [['light', true], ['heavy', false]] as const) {
      const w = arena([{ kind: 'undead', dx: 80 }, { kind: 'guard', dx: 380, z: 0 }]);
      const f = w.foes[0]!;
      f.hp = 2;
      press(w, { [action]: true }, 60);
      expect(f.risen, action).toBe(rises);
      expect(f.state === 'dead', action).toBe(!rises);
    }
  });
});

describe('armas y vino', () => {
  it('el arma se gasta y deja la espada vieja', () => {
    const w = arena([{ kind: 'captain', dx: 80 }]);
    w.weapon = 'axe'; w.uses = 1;
    const seen = press(w, { heavy: true }, 80);
    expect(seen.some((e) => e.type === 'weaponBreak')).toBe(true);
    expect(w.weapon).toBe('sword');
  });

  it('la lanza llega donde la espada no', () => {
    const hits = (weapon: 'sword' | 'spear'): boolean => {
      const w = arena([{ kind: 'captain', dx: 215 }]);
      Object.assign(w.foes[0]!, { state: 'stagger', duration: 200 });
      w.weapon = weapon; w.uses = 50;
      return press(w, { heavy: true }, 50).some((e) => e.type === 'hit');
    };
    expect(hits('spear')).toBe(true);
    expect(hits('sword')).toBe(false);
  });

  it('el hacha rompe de un golpe pesado el escudo que la espada no', () => {
    const left = (weapon: 'sword' | 'axe'): number => {
      const w = arena([{ kind: 'brute', dx: 90 }]);
      w.weapon = weapon; w.uses = 50;
      press(w, { heavy: true }, 60);
      return w.foes[0]!.shield;
    };
    expect(left('axe')).toBe(0);
    expect(left('sword')).toBeGreaterThan(0);
  });

  it('un trago cura; varios seguidos emborrachan; sin vino no hay trago', () => {
    const w = arena([{ kind: 'guard', dx: 380, z: 0 }]);
    w.wine = 2; w.hero.hp = 20;
    press(w, { drink: true }, 60);
    expect(w.hero.hp).toBeCloseTo(20 + RULES.wineHeal);
    const seen = press(w, { drink: true }, 60);
    expect(seen.some((e) => e.type === 'drunk')).toBe(true);
    expect(press(w, { drink: true }, 5).some((e) => e.type === 'noWine')).toBe(true);
  });
});

describe('el hechicero', () => {
  it('su muerte deshace las copias y a los muertos, y no se le perdona', () => {
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.torre);
    w.encounter = 4;
    w.hero.x = 3650; w.camX = 3250;
    step(w, input());
    const s = w.foes[0]!;
    const copy = createFighter(90, 'sorcerer', s.x + 200, 20, 4);
    copy.illusion = true;
    const dead = createFighter(91, 'undead', s.x + 100, 90, 4);
    w.foes.push(copy, dead);
    s.x = w.hero.x + 80; s.z = w.hero.z; s.hp = 1;
    Object.assign(s, { state: 'stagger', t: 0, duration: 200 });
    w.hero.facing = 1;
    press(w, { heavy: true }, 60);
    expect(w.phase).toBe('choice');
    expect(copy.state).toBe('gone');
    expect(dead.state).toBe('dead');
    expect(canSpare(w)).toBe(false);
    run(w, 60);
    press(w, { block: true }, 5);
    expect(w.ending).toBeNull();
  });
});

describe('los que pelean de lejos', () => {
  it.each(['mazmorras', 'torre'] as const)('el jefe de %s ataca aunque el héroe le espere quieto', (id) => {
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS[id], { ...DEFAULT_SETUP });
    w.encounter = w.level.encounters.length - 1;
    w.hero.x = w.level.encounters[w.encounter]!.x - 60;
    w.camX = w.hero.x - 400;
    let struck = false;
    for (let t = 0; t < 600 && !struck; t++) {
      w.hero.hp = w.hero.maxHp;
      step(w, input(w.phase === 'fight' ? {} : { x: 1 }));
      struck = w.foes.some((f) => f.kind === w.level.boss && f.state === 'attack');
    }
    expect(struck).toBe(true);
  });
});
