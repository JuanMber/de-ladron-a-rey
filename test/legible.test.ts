import { describe, expect, it } from 'vitest';
import { newCampaign, sanitizeCampaign, setupRaid, skipTo, startOf, type Campaign } from '../src/campaign/campaign';
import { isFighting, isGone, setState, startAttack, timing } from '../src/sim/fighter';
import { LESSONS, skipLessons } from '../src/sim/lessons';
import { LEVELS } from '../src/sim/levels';
import { waits } from '../src/sim/tactics';
import { ATTACKS, CROWD, DEFAULT_TUNING, KINDS, LEARNING } from '../src/sim/tuning';
import type { Input, LessonId, SimEvent, World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { comingAt, maskedThreat } from '../src/render/crowd';
import { poseFor } from '../src/render/pose';
import { clumsy, masher, play, reader } from './bots';
import { arena, input, pin, press, run } from './helpers';

const awake = (w: World): World => { for (const f of w.foes) f.cooldown = 30 + f.id * 10; return w; };
const hits = (seen: SimEvent[]): Extract<SimEvent, { type: 'hit' }>[] => seen.filter((e): e is Extract<SimEvent, { type: 'hit' }> => e.type === 'hit' && e.id === 0);

describe('cada uno en su sitio', () => {
  it('dos que llegan a la vez no se quedan uno encima del otro', () => {
    const w = arena([{ kind: 'guard', dx: 200 }, { kind: 'guard', dx: 206 }, { kind: 'guard', dx: 212 }]);
    let over = 0;
    for (let i = 0; i < 400; i++) {
      run(w, 1);
      const up = w.foes;
      if (i > 90 && up.some((a, k) => up.slice(k + 1).some((b) => Math.abs(a.x - b.x) < 42 && Math.abs(a.z - b.z) < 18))) over++;
    }
    expect(over / 310).toBeLessThan(0.05);
  });

  it('si se amontonan a un lado, el de la daga rodea; el del mazo, nunca', () => {
    const w = arena([{ kind: 'brute', dx: 180 }, { kind: 'bandit', dx: 230, z: 20 }, { kind: 'guard', dx: 260, z: 80 }]);
    run(w, 420);
    const [brute, bandit] = w.foes;
    expect(bandit!.x).toBeLessThan(w.hero.x);
    expect(brute!.x).toBeGreaterThan(w.hero.x);
  });

  it('uno solo no da vueltas, y con la pared a la espalda nadie se cuela por detrás', () => {
    const alone = arena([{ kind: 'bandit', dx: 200 }]);
    run(alone, 400);
    expect(alone.foes[0]!.x).toBeGreaterThan(alone.hero.x);
    const wall = arena([{ kind: 'bandit', dx: 180 }, { kind: 'bandit', dx: 230, z: 20 }, { kind: 'bandit', dx: 260, z: 80 }]);
    wall.hero.x = wall.lockX + 40;
    for (const f of wall.foes) f.x -= 300;
    run(wall, 400);
    expect(wall.foes.every((f) => f.x > wall.hero.x)).toBe(true);
  });

  it('por un mismo lado no van dos a la vez', () => {
    const w = awake(arena([{ kind: 'guard', dx: 170 }, { kind: 'guard', dx: 240, z: 20 }, { kind: 'brute', dx: 300, z: 80 }]));
    w.hero.hp = w.hero.maxHp = 1e6;
    let most = 0;
    for (let i = 0; i < 1500; i++) {
      run(w, 1);
      for (const s of [1, -1]) most = Math.max(most, w.foes.filter((f) => f.engaged > 0 && Math.sign(f.x - w.hero.x) === s).length);
    }
    expect(most).toBe(1);
  });

  it('nadie se queda mirando: en veinte segundos pegan todos', () => {
    const w = awake(arena([{ kind: 'guard', dx: 170 }, { kind: 'bandit', dx: 240, z: 20 }, { kind: 'guard', dx: 300, z: 80 }]));
    w.hero.hp = w.hero.maxHp = 1e6;
    const seen = run(w, 1200);
    expect(new Set(seen.flatMap((e) => (e.type === 'swing' && e.id !== 0 ? [e.id] : []))).size).toBe(3);
  });

  it('con escudo tampoco caen dos golpes pegados por lados opuestos', () => {
    const w = arena([{ kind: 'guard', dx: 70 }, { kind: 'guard', dx: -70 }]);
    w.setup.veteran = true;
    const [a, b] = w.foes;
    startAttack(w, a!, 'slash');
    expect(waits(w, b!)).toBe(true);
    a!.t = CROWD.gapSides + 2;
    expect(waits(w, b!)).toBe(false);
  });
});

describe('se ve venir', () => {
  it('quien espera, quien va a por ti y quien arma el golpe no tienen la misma postura', () => {
    const w = arena([{ kind: 'guard', dx: 150 }]);
    const f = w.foes[0]!;
    setState(f, 'idle');
    const wait = poseFor(w, f, 0).pose;
    f.engaged = 1;
    expect(comingAt(f)).toBe(true);
    const come = poseFor(w, f, 0).pose;
    startAttack(w, f, 'slash');
    f.t = Math.round(timing(w, f, 'slash').windup * 0.6);
    const wind = poseFor(w, f, 0).pose;
    expect(come.hip).toBeLessThan(wait.hip - 3);
    expect(Math.abs(come.s1 - wait.s1)).toBeGreaterThan(0.15);
    expect(Math.abs(wind.s1 - come.s1)).toBeGreaterThan(0.4);
  });

  it('el golpe armado se trasluce si otro lo tapa, y solo entonces', () => {
    const w = arena([{ kind: 'guard', dx: 80, z: 40 }, { kind: 'guard', dx: 84, z: 60 }]);
    const [back, front] = w.foes;
    expect(maskedThreat(w, back!)).toBe(0);
    startAttack(w, back!, 'slash');
    expect(maskedThreat(w, back!)).toBe(1);
    front!.x += 120;
    expect(maskedThreat(w, back!)).toBe(0);
  });

  it('el golpe dice cómo te ha entrado', () => {
    const struck = (dx: number, ready: (w: World) => void = () => {}): string | undefined => {
      const w = arena([{ kind: 'guard', dx }]);
      ready(w);
      startAttack(w, w.foes[0]!, 'slash');
      return hits(run(w, 60))[0]?.how;
    };
    expect(struck(70)).toBe('front');
    expect(struck(-70)).toBe('back');
    expect(struck(70, (w) => { w.hero.exhausted = true; w.hero.stamina = 0; })).toBe('spent');
  });
});

describe('la primera pelea enseña', () => {
  const first = (c: Campaign = newCampaign(), at = 0): World => createWorld(3, { ...DEFAULT_TUNING }, LEVELS.callejon, setupRaid(c, 'callejon'), at);
  const DEEDS: Record<LessonId, (w: World) => Partial<Input>> = {
    move: () => ({ x: 1 }),
    light: (w) => (near(w) ? { light: w.frame % 20 === 0 } : {}),
    heavy: (w) => (near(w) ? { heavy: w.frame % 60 === 0 } : {}),
    block: () => ({ block: true }),
    counter: (w) => (w.foes[0]!.state === 'attack' ? { block: true } : near(w) ? { light: true } : {}),
    dodge: (w) => { const f = w.foes[0]!; return { dodge: f.state === 'attack' && f.attack === 'smash' && f.t === timing(w, f, 'smash').windup - 6 }; },
    roll: (w) => (w.hero.state === 'dodge' ? { light: w.hero.t === 7 } : near(w) ? { dodge: w.frame % 90 === 0, x: w.hero.facing } : {}),
    two: (w) => reader(w),
  };
  /** Planta al maestro a mano: aquí se prueba la clase, no la puntería. */
  const near = (w: World): boolean => { const f = w.foes[0]; if (!f || !['idle', 'walk'].includes(f.state) || !['idle', 'walk'].includes(w.hero.state)) return false; pin(f, 80 * w.hero.facing, w); return true; };

  it('va paso a paso, reconoce cada cosa y al final entra el segundo', () => {
    const w = first();
    const learnt: string[] = [];
    let closed = false;
    for (let i = 0; i < 60 * 180 && w.lesson; i++) {
      const { step: at } = w.lesson;
      if (w.phase === 'fight' && at !== 'two') expect(w.foes.length).toBe(1);
      step(w, input(w.phase === 'walk' ? { x: 1 } : DEEDS[at](w)));
      for (const e of w.events) { if (e.type === 'learnt') learnt.push(e.step); if (e.type === 'schooled') closed = true; }
    }
    expect(learnt.filter((s) => s !== 'two')).toEqual(LESSONS.filter((s) => s !== 'two'));
    expect(closed).toBe(true);
    expect(w.stats.deaths).toBe(0);
    expect(w.foes.length).toBe(2);
    expect(w.foes.every((f) => f.maxHp === KINDS.guard.hp)).toBe(true);
  });

  it('mientras se lee no pega nadie, y en clase no se cae', () => {
    const w = first();
    let calm = 0;
    for (let i = 0; i < 60 * 40; i++) {
      step(w, input(w.phase === 'walk' ? { x: 1 } : {}));
      if (w.foes[0]?.state === 'attack') calm++;
    }
    expect(w.lesson!.step).toBe('light');
    expect(calm).toBe(0);
    // Y si se deja pegar en la de bloquear, duele, pero aguanta.
    Object.assign(w.lesson!, { step: 'block', t: 0 });
    pin(w.foes[0]!, 90, w);
    const seen = run(w, 60 * 40);
    expect(hits(seen).length).toBeGreaterThan(3);
    expect(w.hero.hp).toBeGreaterThanOrEqual(w.hero.maxHp * LEARNING.floor - 1);
    expect(w.lesson!.misses).toBeGreaterThan(1);
  });

  it('se puede saltar en cualquier punto, y quedan dos guardias como los de siempre', () => {
    for (const at of LESSONS) {
      const w = first();
      for (let i = 0; i < 900 && (at === 'move' ? i < 5 : w.phase !== 'fight'); i++) step(w, input({ x: 1 }));
      if (at !== 'move') w.lesson!.step = at;
      if (at === 'two') continue;
      skipLessons(w);
      expect(w.lesson, at).toBeNull();
      for (let i = 0; i < 900 && w.phase !== 'fight'; i++) step(w, input({ x: 1 }));
      expect(w.foes.map((f) => [f.kind, f.maxHp]), at).toEqual([['guard', 46], ['guard', 46]]);
    }
  });

  it('quien pelea a su manera no se atasca', () => {
    for (const bot of [reader, clumsy(24), masher]) {
      const r = play(first(), bot, 3, 60 * 150);
      expect(r.furthest).toBeGreaterThan(0);
      expect(r.w.lesson).toBeNull();
    }
  });

  it('solo se da una vez, ni a quien ya venía jugando ni a mitad de camino', () => {
    const c = newCampaign();
    expect(first(c).lesson?.step).toBe('move');
    expect(first({ ...c, taught: true }).lesson).toBeNull();
    const mid = skipTo(c, 3);
    expect(first(mid, startOf(mid, 'callejon')).lesson).toBeNull();
    const { taught: _, told: __, ...old } = { ...c, raids: 2 };
    expect(sanitizeCampaign(old)!.taught).toBe(true);
    // Quien huyó a mitad de clase la retoma al volver.
    expect(sanitizeCampaign(JSON.parse(JSON.stringify({ ...c, raids: 1 })))!.taught).toBe(false);
  });

  it('la primera incursión avisa con más tiempo; la segunda, y las demás etapas, como siempre', () => {
    const at = (c: Campaign, encounter: number): number => {
      const w = first({ ...c, taught: true });
      w.encounter = encounter;
      const g = arena([{ kind: 'guard', dx: 80 }]).foes[0]!;
      return timing(w, g, 'slash').windup;
    };
    const plain = ATTACKS.slash.windup;
    expect(at(newCampaign(), 0)).toBe(Math.round(plain * LEARNING.novice[0]));
    expect(at(newCampaign(), 3)).toBe(plain);
    expect(at({ ...newCampaign(), raids: 1 }, 0)).toBe(plain);
  });
});

it('los controles de clase no tocan una pelea normal', () => {
  const w = arena([{ kind: 'guard', dx: 70 }]);
  press(w, { light: true }, 30);
  expect(w.lesson).toBeNull();
  expect(w.foes.every((f) => isFighting(f) && !isGone(f))).toBe(true);
});
