import { describe, expect, it } from 'vitest';
import { changesAt, newCampaign, setupRaid } from '../src/campaign/campaign';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Kind, World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { arena, input, run } from './helpers';

/** Lo que salió del primer informe de juego: docs/informes/etapa-de-ladron.md. */
describe('la cámara cede en la pelea', () => {
  const push = (w: World, x: number, n: number): void => { for (let i = 0; i < n; i++) { w.hero.hp = w.hero.maxHp; step(w, input({ x })); } };

  it('al arrimarse a un lado se corre hacia allí, y no más de un trecho', () => {
    const w = arena([{ kind: 'guard', dx: 200 }]);
    const base = w.arena;
    push(w, -1, 240);
    expect(base - w.lockX).toBeGreaterThan(60);
    expect(base - w.lockX).toBeLessThanOrEqual(100);
    push(w, 1, 480);
    expect(w.lockX - base).toBeGreaterThan(60);
    expect(w.lockX - base).toBeLessThanOrEqual(100);
  });

  it('en el centro no se mueve, ni cuando hay algo que defender', () => {
    const w = arena([{ kind: 'guard', dx: 200 }]);
    run(w, 60);
    expect(w.lockX).toBe(w.arena);
    w.ward = { x: w.hero.x, hp: 100 } as World['ward'];
    push(w, -1, 200);
    expect(w.lockX).toBe(w.arena);
  });

  it('al volver a intentarlo, la pelea empieza donde siempre', () => {
    const w = createWorld(5, { ...DEFAULT_TUNING });
    const walk = (): void => { for (let i = 0; i < 600 && w.phase === 'walk'; i++) step(w, input({ x: 1 })); };
    walk();
    const at = w.lockX;
    push(w, 1, 300);
    expect(w.lockX).not.toBe(at);
    w.phase = 'dead';
    retry(w);
    walk();
    expect(w.lockX).toBe(at);
  });
});

describe('el Sacerdote de Set', () => {
  /** Fotogramas entre una línea de serpientes y la siguiente. */
  const gap = (helpers: Kind[]): number => {
    const w = arena([{ kind: 'priest', dx: 330 }, ...helpers.map((kind) => ({ kind, dx: 420 }))]);
    w.foes[0]!.cooldown = 0;
    const casts: number[] = [];
    for (let i = 0; i < 6000 && casts.length < 12; i++) {
      w.hero.hp = w.hero.maxHp = 1e6;
      for (const f of w.foes.slice(1)) f.cooldown = 1e6;
      step(w, input());
      // Los que levanta al rezar no cuentan: se mide con los de partida.
      w.foes = w.foes.slice(0, 1 + helpers.length);
      if (w.events.some((e) => e.type === 'cast')) casts.push(w.frame);
    }
    return (casts.at(-1)! - casts[0]!) / (casts.length - 1);
  };
  it('espacia las serpientes mientras los suyos te ocupan', () => {
    expect(gap(['undead'])).toBeGreaterThan(gap([]) * 1.15);
  });

  it('el mapa avisa de todo lo que te quitan, y te quedan dos tragos', () => {
    const c = { ...newCampaign(), wine: 5, bag: ['loto' as const] };
    expect(changesAt(c, 'mazmorras').map((q) => q.text).join(' ')).toMatch(/las armas, el vino y la bolsa hasta que salgas/);
    expect(setupRaid(c, 'mazmorras')).toMatchObject({ weapon: 'dagger', wine: 2, bag: [] });
  });
});

it('el Pergamino de Set ayuda contra un jefe, pero no le quita ni un tercio de la vida', () => {
  const bite = (kind: Kind): number => {
    const w = arena([{ kind, dx: 330 }]);
    const f = w.foes[0]!;
    f.hp = f.maxHp = 1000;
    w.bag = ['set'];
    step(w, input({ item: true }));
    run(w, 260);
    return 1000 - f.hp;
  };
  expect(bite('brute')).toBeGreaterThan(80);
  expect(bite('sorcerer')).toBeGreaterThan(20);
  expect(bite('sorcerer')).toBeLessThanOrEqual(RULES.serpents * RULES.serpentBite * 0.5);
  expect(RULES.serpents * RULES.serpentBite * RULES.serpentBoss).toBeLessThan(195 / 3);
});

it('en la caravana, el cuarto tramo entra por partes', () => {
  const far = LEVELS.caravana.encounters[3]!.foes.find((f) => f.kind === 'archer')!.far!;
  expect(far).toBeGreaterThan(300);
});

it('el cazarrecompensas no se suma al montón: llega cuando queda uno', () => {
  const w = createWorld(3, { ...DEFAULT_TUNING }, LEVELS.caravana, { ...setupRaid(newCampaign(), 'caravana'), hunter: true });
  w.encounter = 3;
  w.hero.x = LEVELS.caravana.encounters[3]!.x + 1;
  w.phaseT = 999;
  run(w, 5);
  const hunter = () => w.foes.find((f) => f.kind === 'hunter');
  expect(w.phase).toBe('fight');
  w.hero.hp = w.hero.maxHp = 1e6;
  run(w, 200);
  expect(hunter()).toBeUndefined();
  for (const f of w.foes.slice(0, 2)) { f.hp = 0; f.state = 'dead'; }
  run(w, 2);
  expect(hunter()).toBeDefined();
  expect(w.foes.filter((f) => f.kind === 'hunter')).toHaveLength(1);
});
