import { describe, expect, it } from 'vitest';
import { flee, kingCampaign, newCampaign, outcomeOf, sanitizeCampaign, settle, setupRaid, startOf, veteranCampaign, type Campaign } from '../src/campaign/campaign';
import { inShade } from '../src/sim/chores';
import { kill, setState } from '../src/sim/fighter';
import { bearerOf, featsOf, goalsOf, holdsLine, isPlanted, isStashed, marked } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { GoalId, World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { goalNews, linesOf, planOf, resultsOf, startNotice, wallWord } from '../src/ui/goals';
import { hintFor } from '../src/ui/hints';
import { dutiful, ghost, play, reader } from './bots';
import { input, press, run } from './helpers';

const START: Partial<Record<LevelId, () => Campaign>> = { caravana: newCampaign, aldea: veteranCampaign, shamar: kingCampaign };
const raid = (id: LevelId, c: Campaign = START[id]!(), seed = 5): World => createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(c, id));
/** Planta al héroe en un encuentro y espera a que empiece. */
function at(w: World, n: number): World {
  w.encounter = n;
  w.hero.x = w.level.encounters[n]!.x;
  w.camX = w.hero.x - 400;
  for (let i = 0; i < 500 && w.phase !== 'fight'; i++) step(w, input());
  return w;
}
const goal = (w: World, id: GoalId) => goalsOf(w).find((g) => g.id === id);
const spot = (w: World, id: string): { x: number; z: number } => w.spots.find((s) => s.id === id)!;
/** De paseo, junto a un carro. */
function by(w: World, id: string, encounter: number): World {
  const s = spot(w, id);
  Object.assign(w, { encounter, phase: 'walk', phaseT: 0, foes: [], camX: Math.max(0, s.x - 400) });
  w.hero.x = s.x;
  w.hero.z = s.z;
  return w;
}
const quiet = (w: World): World => { for (const f of w.foes) { f.cooldown = 1e6; f.runs = false; } return w; };

describe('la caravana: robar sin que se oiga', () => {
  it('registrar un carro lleva un rato, se puede dejar a medias y paga al dejar atrás a sus dueños', () => {
    const w = by(raid('caravana'), 'saco1', 0);
    press(w, { grab: true }, 20);
    expect(w.hero.state).toBe('toil');
    const half = w.effort.saco1!;
    run(w, 3, { block: true });
    expect(w.hero.state).not.toBe('toil');
    expect(w.effort.saco1).toBeGreaterThanOrEqual(half);
    expect(press(w, { grab: true }, 60)).toContainEqual(expect.objectContaining({ type: 'took', spot: 'saco1', gold: 5 }));
    expect(w.stats.purse).toBe(0);
    // Con los dueños ya atrás, el oro entra en la bolsa al momento.
    const later = by(raid('caravana'), 'saco1', 1);
    press(later, { grab: true }, 80);
    expect(later.stats.purse).toBe(5);
    press(later, { grab: true }, 80);
    expect(later.stats.purse).toBe(5);
  });

  it('agachado a la sombra de un carro no te ven; fuera de ella, sí', () => {
    const seen = (shade: boolean): boolean => {
      const w = raid('caravana');
      run(w, 400, { x: 1 });
      const f = w.foes.find((o) => !o.patrols)!;
      w.foes = [f];
      w.hero.x = 1100; w.hero.z = shade ? 8 : 40;
      f.x = 1260; f.z = 30; f.facing = -1;
      w.phase = 'prowl';
      f.aware = false;
      f.suspicion = 0;
      run(w, 200, { block: true });
      const caught = w.foes.some((o) => o.aware);
      if (!caught) expect(inShade(w)).toBe(shade);
      return caught;
    };
    expect(seen(true)).toBe(false);
    expect(seen(false)).toBe(true);
  });

  it('si nadie da la voz, los siguientes siguen dormidos; si la dan, esperan de pie', () => {
    const next = (loud: boolean): World => {
      const w = raid('caravana');
      run(w, 300, { x: 1, block: true });
      expect(w.phase).toBe('prowl');
      if (loud) { const [a] = w.foes; a!.suspicion = 1; a!.facing = -1; w.hero.x = a!.x - 60; w.hero.z = a!.z; run(w, 5); expect(w.phase).toBe('fight'); for (const f of w.foes) kill(w, f, 'blade'); } else for (const f of w.foes) setState(f, 'out');
      run(w, 2);
      expect(w.encounter).toBe(1);
      w.hero.x = LEVELS.caravana.encounters[1]!.x - 400;
      run(w, 5, { x: 1 });
      return w;
    };
    const calm = next(false);
    expect(calm.phase).toBe('prowl');
    expect(calm.foes.filter((f) => f.encounter === 1).every((f) => f.dozes && !f.aware)).toBe(true);
    const loud = next(true);
    expect(loud.phase).toBe('walk');
    expect(goal(loud, 'sigilo')!.state).toBe('lost');
  });

  it('dormidos no ven, pero oyen los pasos', () => {
    const near = (block: boolean): boolean => {
      const w = raid('caravana');
      w.marks = ['calma@0'];
      w.encounter = 1;
      w.hero.x = 1500;
      run(w, 30, { x: 1, block: true });
      const f = w.foes.find((o) => o.dozes)!;
      f.facing = -1;
      w.hero.x = f.x - 110; w.hero.z = f.z;
      for (let i = 0; i < 80 && w.phase === 'prowl'; i++) step(w, input({ x: i % 20 < 10 ? -1 : 1, block }));
      return w.phase === 'fight';
    };
    expect(near(true)).toBe(false);
    expect(near(false)).toBe(true);
  });

  it('con ruido en el tramo de antes, el cofre se lo lleva El Tuerto y hay que quitárselo', () => {
    const w = raid('caravana');
    w.encounter = 3;
    w.marks = ['calma@0', 'calma@1', 'alarma@2'];
    expect(isStashed(w)).toBe(true);
    expect(goal(w, 'paga')).toMatchObject({ state: 'open', late: true });
    w.marks = ['calma@0', 'calma@1', 'calma@2'];
    expect(isStashed(w)).toBe(false);
    expect(goal(w, 'paga')!.at).toBeDefined();
  });

  it('se puede acabar con el cofre en la mano y sin que nadie dé la voz, y eso se cobra', () => {
    const { w, finished } = play(createWorld(99, { ...DEFAULT_TUNING }, LEVELS.caravana, setupRaid(newCampaign(), 'caravana')), ghost, 8);
    expect(finished).toBe(true);
    expect(featsOf(w)).toEqual(['paga', 'sigilo']);
    const s = settle(newCampaign(), outcomeOf(w));
    expect(s.pay.map((p) => p.gold)).toEqual(expect.arrayContaining([20, 15]));
    // A golpes también se gana, pero sin esas dos pagas.
    const loud = play(createWorld(99, { ...DEFAULT_TUNING }, LEVELS.caravana, setupRaid(newCampaign(), 'caravana')), reader, 8);
    expect(loud.finished).toBe(true);
    expect(featsOf(loud.w)).toEqual([]);
    expect(goal(loud.w, 'paga')!.state).toBe('done');
    expect(resultsOf(loud.w).find((r) => r.text.includes('El Tuerto'))).toBeDefined();
    expect(settle(newCampaign(), outcomeOf(loud.w)).campaign.gold).toBeLessThan(s.campaign.gold);
  });
});

describe('la aldea: que no arda el granero', () => {
  it('a quien no se le corta el paso, llega: el granero arde aunque no haya nadie delante', () => {
    const w = at(raid('aldea'), 1);
    w.hero.hp = w.hero.maxHp = 1e6;
    const seen = run(w, 900, { block: true });
    expect(seen.some((e) => e.type === 'slipped')).toBe(true);
    expect(w.ward!.fire).toBeGreaterThan(0);
    expect(w.ward!.hp).toBeLessThan(w.ward!.maxHp);
    expect(goal(w, 'antorchas')!.state).toBe('lost');
  });

  it('un golpe basta para que el de la antorcha deje de correr', () => {
    const w = at(raid('aldea'), 1);
    const f = w.foes.find((o) => o.runs)!;
    w.foes = [f];
    f.hp = f.maxHp = 1e6;
    f.sinceHit = 0;
    const from = f.x;
    run(w, 50);
    expect(f.x - from).toBeLessThan(120);
  });

  it('el fuego se apaga desde delante, a ratos, y no con alguien pegando', () => {
    const w = quiet(at(raid('aldea'), 2));
    w.foes = w.foes.slice(0, 1);
    w.foes[0]!.x = w.lockX + 900;
    w.ward!.fire = 20;
    w.hero.x = w.ward!.x - 60; w.hero.z = 30;
    const seen = press(w, { grab: true }, RULES.douseFor * 2 + 10);
    expect(seen.filter((e) => e.type === 'doused')).toHaveLength(2);
    expect(w.ward!.fire).toBe(0);
    const { hp } = w.ward!;
    run(w, 60);
    expect(w.ward!.hp).toBe(hp);
    w.ward!.fire = 20;
    press(w, { grab: true }, 5);
    expect(w.hero.state).toBe('toil');
    run(w, 1, { x: -1 });
    expect(w.hero.state).not.toBe('toil');
  });

  it('entre peleas no se viene abajo, y en la pelea sí: perderlo es perder', () => {
    const w = quiet(at(raid('aldea'), 2));
    w.ward!.hp = 2; w.ward!.fire = 60;
    w.phase = 'walk'; w.encounter = 3; w.phaseT = -5000;
    run(w, 600);
    expect(w.ward!.hp).toBeGreaterThan(0);
    w.phase = 'fight';
    const seen = run(w, 600);
    expect(seen.some((e) => e.type === 'wardLost')).toBe(true);
    expect(w.phase).toBe('dead');
    expect(goal(w, 'granero')!.state).toBe('lost');
    retry(w);
    expect(w.ward!.hp).toBeGreaterThanOrEqual(RULES.wardHp * 0.6);
    expect(w.ward!.fire).toBe(0);
    expect(goal(w, 'granero')!.state).toBe('open');
  });
});

describe('Shamar: el estandarte y la muralla', () => {
  it('quien lo lleva no pelea ni cuenta como tropa, y si cae no hay otro', () => {
    const w = at(raid('shamar'), 0);
    const f = bearerOf(w)!;
    expect(f.hp).toBe(RULES.bearerHp);
    kill(w, f, 'blade');
    expect(run(w, 2).some((e) => e.type === 'goal' && e.goal === 'estandarte' && e.state === 'lost')).toBe(true);
    w.encounter = 2;
    expect(isPlanted(w)).toBe(false);
    expect(holdsLine(w)).toBe(false);
    // Al repetir esa misma pelea vuelve; en las siguientes, no.
    w.encounter = 0;
    w.phase = 'dead';
    retry(w);
    expect(bearerOf(w)).toBeDefined();
  });

  it('clavado y con los tuyos aguantando a su lado, la muralla tira; siguiéndote, no', () => {
    const arrows = (order: World['order']): number => {
      const w = at(raid('shamar'), 2);
      w.order = order;
      w.rally = w.level.escort!.x;
      for (const f of w.allies) f.x = w.level.escort!.x;
      for (const f of w.foes) { f.hp = f.maxHp = 1e6; f.cooldown = 1e6; }
      return run(w, RULES.wallEvery * 2).filter((e) => e.type === 'wall').length;
    };
    expect(arrows('hold')).toBeGreaterThan(0);
    expect(arrows('follow')).toBe(0);
    expect(arrows('charge')).toBe(0);
  });

  it('sin hombres en pie, la línea la aguanta el rey en persona', () => {
    const w = at(raid('shamar'), 2);
    for (const f of w.allies) if (!f.bearer) kill(w, f, 'blade');
    w.allies = w.allies.filter((f) => f.bearer);
    w.reserve = 0;
    w.hero.x = w.level.escort!.x;
    expect(holdsLine(w)).toBe(true);
    expect(wallWord(w)).toBe('La muralla tira contigo');
    w.hero.x -= 400;
    expect(holdsLine(w)).toBe(false);
    expect(wallWord(w)).toContain('aguanta tú');
  });

  it('los que aguantan junto a la puerta van apagando el fuego', () => {
    const left = (order: World['order']): number => {
      const w = quiet(at(raid('shamar'), 2));
      w.foes = w.foes.slice(0, 1);
      w.foes[0]!.x = w.lockX + 60;
      w.order = order;
      w.rally = w.ward!.x;
      w.ward!.fire = 20;
      run(w, 300);
      return w.ward!.fire;
    };
    expect(left('hold')).toBeLessThan(left('charge') - 2);
  });
});

it('quien se ha rendido no hace de tapón a los que llegan', () => {
  const w = quiet(at(raid('shamar'), 2));
  const [f, other] = w.foes;
  w.foes = [f!, other!];
  w.allies = [];
  w.reserve = 0;
  w.hero.x = w.lockX + 500; w.hero.z = 100;
  Object.assign(other!, { x: w.lockX - 180, z: 10, mood: 'surrender', encounter: 1, kind: 'brute' });
  setState(other!, 'surrender');
  Object.assign(f!, { x: w.lockX - 215, z: 0 });
  run(w, 200);
  expect(f!.x).toBeGreaterThan(w.lockX);
});

describe('objetivos y partida guardada', () => {
  it('se avisa una vez de cada cambio, y no de nada más al empezar', () => {
    for (const id of ['caravana', 'aldea', 'shamar'] as const) {
      const w = raid(id);
      expect(run(w, 5).filter((e) => e.type === 'goal')).toEqual([]);
      expect(startNotice(w, false)).not.toBe('');
      expect(linesOf(w).length).toBeGreaterThan(1);
      expect(planOf(LEVELS[id]).some((g) => g.main)).toBe(true);
    }
    const w = raid('caravana');
    w.marks.push('paga@3');
    expect(run(w, 5).filter((e) => e.type === 'goal')).toHaveLength(1);
    expect(goalNews(w, 'paga', 'done', false)).not.toBe('');
  });

  it('las incursiones sin objetivos propios siguen igual', () => {
    const w = createWorld(5, { ...DEFAULT_TUNING }, { ...LEVELS.fortaleza, goals: undefined }, setupRaid(veteranCampaign(), 'fortaleza'));
    expect(goalsOf(w)).toEqual([]);
    expect(linesOf(w)).toEqual([]);
    expect(featsOf(w)).toEqual([]);
  });

  it('huir guarda lo conseguido en las peleas acabadas, y al volver sigue ahí', () => {
    const w = at(raid('shamar'), 1);
    w.marks = ['caido@0'];
    const c = flee(kingCampaign(), w);
    expect(c.halfway).toMatchObject({ id: 'shamar', at: 1, marks: ['caido@0'] });
    const saved = sanitizeCampaign(JSON.parse(JSON.stringify(c)))!;
    const back = createWorld(5, { ...DEFAULT_TUNING }, LEVELS.shamar, setupRaid(saved, 'shamar'), startOf(saved, 'shamar'));
    expect(marked(back, 'caido')).toBe(true);
    expect(bearerOf(back)).toBeUndefined();
    // En otra incursión no pinta nada.
    expect(setupRaid(c, 'alcoba').marks).toEqual([]);
  });

  it('una partida manipulada no cuela marcas raras', () => {
    const c = { ...newCampaign(), halfway: { id: 'caravana', at: 2, marks: ['calma@0', '<b>@1', 7, 'x'.repeat(50), 'paga@99'] } };
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))!.halfway!.marks).toEqual(['calma@0']);
  });

  it('cumplir cobra más la primera vez que las siguientes, y sin cumplir se cobra lo de siempre', () => {
    const o = { ...outcomeOf(raid('aldea')), ending: 'killed' as const, feats: ['granero', 'antorchas'] as const };
    const first = settle(veteranCampaign(), o);
    const rows = (s: typeof first): number[] => s.pay.filter((p) => /granero|antorcha/.test(p.label)).map((p) => p.gold);
    expect(rows(first)).toEqual([20, 10]);
    expect(rows(settle(first.campaign, o))).toEqual([10, 5]);
    expect(rows(settle(veteranCampaign(), { ...o, feats: [] }))).toEqual([]);
  });

  it('robar a todo el campamento no infla la bolsa', () => {
    const robbed = (n: number): number => settle(newCampaign(), { ...outcomeOf(raid('caravana')), ending: 'killed', robbed: n }).pay.find((p) => p.label.startsWith('Bolsas'))!.gold;
    expect([3, 5, 10].map(robbed)).toEqual([24, 40, 50]);
  });

  it('con el campamento dormido, los consejos son de ladrón', () => {
    for (const i of [2, 3, 4]) expect(hintFor('caravana', i, false, true)).not.toBe(hintFor('caravana', i, false));
    expect(hintFor('aldea', 1, false, true)).toBe(hintFor('aldea', 1, false));
  });

  it('quien atiende al granero también gana', () => {
    const r = play(raid('aldea', veteranCampaign(), 99), dutiful(reader), 8);
    expect(r.finished).toBe(true);
    expect(goal(r.w, 'granero')!.state).toBe('done');
  });
});
