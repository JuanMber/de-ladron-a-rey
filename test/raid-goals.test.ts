import { describe, expect, it } from 'vitest';
import { flee, newCampaign, outcomeOf, sanitizeCampaign, settle, setupRaid, veteranCampaign, type Realm } from '../src/campaign/campaign';
import { kill, setState } from '../src/sim/fighter';
import { featsOf, goalsOf, isAsleep, isSly, losses, mark, marked, tossed } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Fighter, GoalId, Input, SimEvent, World } from '../src/sim/types';
import { createWorld, grabTarget, retry, step } from '../src/sim/world';
import { goalNews, linesOf, planOf, resultsOf, startNotice } from '../src/ui/goals';
import { hintFor } from '../src/ui/hints';
import { dutiful, ghost, play, reader } from './bots';
import { input, press, run } from './helpers';

const raid = (id: LevelId, seed = 5, realm: Realm | null = null): World =>
  createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], { ...setupRaid(id === 'callejon' ? newCampaign() : veteranCampaign(), id, realm), tutorial: false });
/** Planta al héroe en un encuentro y espera a que empiece. */
function at(w: World, n: number): World {
  Object.assign(w, { encounter: n, phase: 'walk', phaseT: 0, foes: w.foes.filter((f) => f.state === 'surrender') });
  w.hero.x = w.level.encounters[n]!.x - (isSly(w) ? 600 : 0);
  w.camX = w.lockX = Math.max(0, w.hero.x - 400);
  for (let i = 0; i < 500 && w.phase === 'walk'; i++) step(w, input());
  return w;
}
const goal = (w: World, id: GoalId) => goalsOf(w).find((g) => g.id === id);
const calm = (w: World): World => { for (const f of w.foes) { f.cooldown = 1e6; f.runs = false; } return w; };
/** Deja solo a uno, a tiro del héroe. */
function face(w: World, f: Fighter, x: number, z: number, dx = 80): void {
  w.foes = w.foes.filter((o) => o === f || o.encounter !== w.encounter);
  Object.assign(w.hero, { x, z, facing: 1, stamina: 100 });
  Object.assign(f, { x: x + dx, z, vx: 0, shield: 0, cooldown: 1e6, facing: -1 });
}
const until = (w: World, ok: (e: SimEvent) => boolean, frames: number): boolean => {
  for (let i = 0; i < frames; i++) { step(w, input()); if (w.events.some(ok)) return true; }
  return false;
};

describe('el callejón: la bolsa y el aviso', () => {
  it('si te ven, uno corre a avisar; si llega, el capitán te espera de cara y con más gente', () => {
    const w = at(raid('callejon'), 2);
    expect(w.phase).toBe('prowl');
    const runner = w.foes.find((f) => f.runs)!;
    for (const f of w.foes) if (f !== runner) f.cooldown = 1e6;
    w.hero.x = runner.x - 60;
    for (let i = 0; i < 120 && w.phase === 'prowl'; i++) step(w, input({ x: 1 }));
    expect(w.phase).toBe('fight');
    w.hero.safe = 9999;
    expect(until(w, (e) => e.type === 'warns' && e.id === runner.id, 60)).toBe(true);
    expect(until(w, (e) => e.type === 'goal' && e.goal === 'aviso' && e.state === 'lost', 900)).toBe(true);
    expect(goalNews(w, 'aviso', 'lost', false)).toContain('El capitán te espera');
    at(w, 4);
    expect(w.phase).toBe('fight');
    expect(goal(w, 'bolsa')!.late).toBe(true);
    expect(w.foes.filter((f) => f.encounter === 4)).toHaveLength(3);
    expect(featsOf(w)).not.toContain('aviso');
  });

  it('a quien corre se le para de un golpe, y ya avisado nadie corre dos veces', () => {
    const w = at(raid('callejon'), 3);
    const runner = w.foes.find((f) => f.runs)!;
    expect(runner).toBeDefined();
    face(w, runner, 3300, 60);
    w.phase = 'fight';
    press(w, { heavy: true }, 60);
    expect(runner.hp).toBeLessThan(runner.maxHp);
    expect(marked(w, 'paso')).toBe(false);
    const late = raid('callejon');
    late.marks = ['paso@2'];
    expect(at(late, 3).foes.some((f) => f.runs)).toBe(false);
  });

  it('sin aviso, el capitán está de espaldas: se le quita la bolsa y el primer golpe es tuyo', () => {
    const w = at(raid('callejon'), 4);
    expect(isAsleep(w)).toBe(true);
    expect(w.phase).toBe('prowl');
    const captain = w.foes.find((f) => f.kind === 'captain')!;
    w.foes = [captain];
    Object.assign(w.hero, { x: captain.x - 60, z: captain.z, facing: 1 });
    expect(grabTarget(w)).toBe(captain);
    const seen = press(w, { grab: true }, 40);
    expect(seen).toContainEqual(expect.objectContaining({ type: 'robbed', id: captain.id }));
    expect(marked(w, 'bolsa')).toBe(true);
    expect(w.phase).toBe('fight');
    expect(captain.state).toBe('stagger');
    expect(goal(w, 'bolsa')!.state).toBe('done');
    expect(goal(w, 'jefe')!.state).toBe('open');
    // Caer deshace el robo: se repite la pelea entera, otra vez a su espalda.
    w.hero.hp = 0;
    run(w, 5);
    retry(w);
    expect(marked(w, 'bolsa')).toBe(false);
    expect(w.phase).toBe('prowl');
  });

  it('al Tuerto, que no lleva bolsa, no se le echa mano', () => {
    const w = raid('caravana');
    w.marks = ['calma@3'];
    at(w, 4);
    const chief = w.foes.find((f) => f.kind === 'chief')!;
    chief.aware = false;
    Object.assign(w.hero, { x: chief.x - 60, z: chief.z, facing: 1 });
    w.foes = [chief];
    chief.facing = 1;
    expect(grabTarget(w)).toBeNull();
  });

  it('se puede cruzar en silencio, y peleando también', () => {
    let quiet = 0;
    for (let s = 1; s <= 6; s++) {
      const r = play(raid('callejon', s * 77), ghost, 6);
      expect(r.finished).toBe(true);
      if (marked(r.w, 'bolsa')) { quiet++; expect(featsOf(r.w)).toEqual(expect.arrayContaining(['bolsa', 'aviso'])); }
    }
    expect(quiet).toBeGreaterThanOrEqual(3);
    const loud = play(raid('callejon', 9), dutiful(reader), 6);
    expect(loud.finished).toBe(true);
    expect(goal(loud.w, 'sacos')!.state).toBe('done');
    expect(goal(loud.w, 'bolsa')!.state).toBe('done');
  }, 20000);
});

describe('el puente: el río, el cuerno y los tuyos', () => {
  const [[left]] = LEVELS.puente.gaps!;
  it('junto al boquete, un golpe que tumba, un empellón o un lanzamiento lo mandan al río; lejos, no', () => {
    const fall = (keys: Partial<Input>, z: number, x: number = left + 40): World => {
      const w = calm(at(raid('puente'), 1));
      face(w, w.foes.find((f) => f.encounter === 1 && f.kind === 'clansman' || f.kind === 'soldier')!, x, z);
      press(w, keys, 50);
      return w;
    };
    const heavy = fall({ heavy: true }, 14);
    expect(tossed(heavy)).toBe(1);
    expect(goal(heavy, 'rio')!.count).toEqual([1, 3]);
    expect(heavy.stats.purse).toBe(0);
    expect(tossed(fall({ light: true, block: true }, 14))).toBe(1);
    expect(tossed(fall({ heavy: true }, 70))).toBe(0);
    expect(tossed(fall({ heavy: true }, 14, left - 260))).toBe(0);
    const w = calm(at(raid('puente'), 1));
    const f = w.foes.find((o) => o.kind === 'merc' || o.kind === 'soldier')!;
    face(w, f, left + 40, 14, 60);
    press(w, { grab: true }, 24);
    expect(f.state).toBe('held');
    press(w, { grab: true }, 5);
    expect(f.overboard).toBe(true);
  });

  it('a su campeón no se le tira, y a ti tampoco', () => {
    const w = calm(at(raid('puente'), 3));
    const boss = w.foes.find((f) => ['knight', 'warlord'].includes(f.kind))!;
    face(w, boss, left + 40, 14);
    w.lockX = w.camX = w.arena = left - 400;
    boss.shield = 0;
    press(w, { heavy: true }, 50);
    expect(boss.overboard).toBeUndefined();
    expect(tossed(w)).toBe(0);
  });

  it('el del cuerno pide flechas; callado antes del tercer toque, se acaban', () => {
    const w = at(raid('puente'), 2);
    w.hero.hp = w.hero.maxHp = 1e6;
    expect(until(w, (e) => e.type === 'signal', 900)).toBe(true);
    expect(w.hazards.some((z) => z.kind === 'arrows')).toBe(true);
    expect(goal(w, 'cuerno')).toMatchObject({ state: 'open', count: [1, 3] });
    kill(w, w.foes.find((f) => f.calls)!, 'blade');
    run(w, 3);
    expect(goal(w, 'cuerno')!.state).toBe('done');
    expect(featsOf(w)).toContain('cuerno');
    w.phase = 'end';
    expect(resultsOf(w).map((r) => r.text)).toContain('El cuerno, callado a tiempo');
  });

  it('al tercer toque llega ayuda, y se pierde el objetivo, no la incursión', () => {
    const w = at(raid('puente'), 2);
    w.hero.hp = w.hero.maxHp = 1e6;
    const n = w.foes.length;
    expect(until(w, (e) => e.type === 'goal' && e.goal === 'cuerno' && e.state === 'lost', 3000)).toBe(true);
    expect(w.foes.length).toBe(n + 1);
    expect(w.phase).toBe('fight');
    w.hero.hp = 0;
    run(w, 5);
    retry(w);
    expect(goal(w, 'cuerno')).toMatchObject({ state: 'open', count: [0, 3] });
  });

  it('con contrato, tres bajas son demasiadas; sin él, no se pide', () => {
    expect(goal(raid('puente'), 'hombres')).toBeUndefined();
    const w = at(raid('puente', 5, 'corona'), 0);
    expect(goal(w, 'hombres')!.count).toEqual([0, 2]);
    for (let i = 0; i < 3; i++) { if (i === 2) expect(goal(w, 'hombres')!.state).toBe('open'); mark(w, `baja${losses(w) + 1}`); }
    expect(goal(w, 'hombres')!.state).toBe('lost');
    const own = at(raid('puente', 5, 'corona'), 0);
    kill(own, own.allies.find((f) => !f.companion)!, 'blade');
    expect(losses(own)).toBe(1);
  });

  it('huir guarda a los que ya están en el río', () => {
    const w = at(raid('puente'), 2);
    w.marks = ['rio1@1', 'rio2@1', 'rio3@2'];
    const c = sanitizeCampaign(JSON.parse(JSON.stringify(flee(veteranCampaign(), w))))!;
    expect(c.halfway).toMatchObject({ id: 'puente', at: 2, marks: ['rio1@1', 'rio2@1'] });
    const back = createWorld(5, { ...DEFAULT_TUNING }, LEVELS.puente, setupRaid(c, 'puente'), 2);
    expect(goal(back, 'rio')!.count).toEqual([2, 3]);
    expect(startNotice(back, false)).toBe('');
  });
});

describe('el foso: el público y el cautivo', () => {
  const show = (w: World, attack: NonNullable<Fighter['attack']>): void => {
    Object.assign(w.hero, { state: 'attack', attack, t: 1 });
    w.foes[0]!.hp = 1e5;
    w.foes[0]!.safe = 0;
  };
  it('la variedad gusta más que repetir', async () => {
    const { please } = await import('../src/sim/arena');
    const score = (moves: NonNullable<Fighter['attack']>[]): number => {
      const w = calm(at(raid('foso'), 0));
      for (const m of moves) { show(w, m); w.events = [{ type: 'hit', id: 99, x: 0, z: 0, dir: 1, damage: 5, heavy: false, by: 'hero' }]; please(w); }
      return w.crowd;
    };
    expect(score(['leap', 'whirl', 'heavy', 'roll'])).toBeGreaterThan(2 * score(['heavy', 'heavy', 'heavy', 'heavy']));
  });

  it('con la grada contenta caen regalos, una vez cada uno; caer los devuelve', async () => {
    const { please } = await import('../src/sim/arena');
    const w = calm(at(raid('foso'), 0));
    const wine = w.wine;
    w.crowd = 29;
    const good = (): void => { w.events = [{ type: 'finisher', id: 99, x: 0, z: 0 }]; please(w); };
    good();
    expect(w.events).toContainEqual(expect.objectContaining({ type: 'gift', gift: 1 }));
    expect(w.wine).toBe(wine + 1);
    good();
    expect(w.wine).toBe(wine + 1);
    w.hero.hp = 0;
    run(w, 5);
    retry(w);
    expect(w.crowd).toBe(0);
    expect(marked(w, 'regalo1')).toBe(false);
    w.crowd = 99;
    w.tricks = [];
    w.phase = 'fight';
    good();
    expect(goal(w, 'publico')!.state).toBe('done');
    expect(featsOf(w)).toContain('publico');
  });

  it('una ronda sosa trae otro lobo; una buena, no', () => {
    const next = (crowd: number): number => {
      const w = at(raid('foso'), 0);
      w.crowd = crowd;
      for (const f of w.foes) setState(f, 'dead');
      for (let i = 0; i < 400 && w.encounter === 0 || w.phase === 'walk'; i++) step(w, input());
      return w.foes.filter((f) => f.encounter === 1).length;
    };
    expect(next(0)).toBe(next(40) + 1);
  });

  it('el cautivo vencido se rinde; con vida, pelea contigo en la última ronda', () => {
    const w = at(raid('foso'), 1);
    const c = w.foes.find((f) => f.captive)!;
    expect(goal(w, 'cautivo')).toBeUndefined();
    kill(w, c, 'blade');
    expect(c.state).toBe('surrender');
    expect(goal(w, 'cautivo')!.state).toBe('open');
    at(w, 3);
    expect(w.allies).toHaveLength(1);
    expect(c.yielded).toBe(true);
    run(w, 2);
    expect(goal(w, 'cautivo')!.state).toBe('done');
    // Si caes, sigue a tu lado, y es uno solo.
    w.hero.hp = 0;
    run(w, 5);
    retry(w);
    expect(w.allies).toHaveLength(1);
  });

  it('matarlo levanta a la grada y te deja solo', () => {
    const w = calm(at(raid('foso'), 1));
    const c = w.foes.find((f) => f.captive)!;
    kill(w, c, 'blade');
    face(w, c, 480, 55, 60);
    w.foes.push(...raid('foso').foes);
    setState(c, 'surrender');
    kill(w, c, 'finisher');
    run(w, 1);
    expect(goal(w, 'cautivo')!.state).toBe('lost');
    at(w, 3);
    expect(w.allies).toHaveLength(0);
    expect(featsOf(w)).not.toContain('cautivo');
  });

  it('soltarlo se paga en nombre, no en oro', () => {
    const w = at(raid('foso'), 3);
    w.ending = 'spared';
    const base = outcomeOf(w);
    const won = settle(veteranCampaign(), { ...base, feats: ['cautivo', 'publico'] });
    const plain = settle(veteranCampaign(), { ...base, feats: [] });
    expect(won.pay.map((p) => p.label)).toContain('La bolsa de las apuestas');
    expect(won.pay.every((p) => p.gold > 0)).toBe(true);
    expect(won.campaign.standing.clanes.favor).toBe(plain.campaign.standing.clanes.favor + 1);
  });
});

describe('se explican solos', () => {
  it('los tres dicen qué piden en el mapa, al entrar, en el marcador y al salir', () => {
    for (const id of ['callejon', 'puente', 'foso'] as const) {
      const w = raid(id);
      for (const touch of [false, true]) {
        expect(startNotice(w, touch)).not.toBe('');
        for (let i = 0; i < LEVELS[id].encounters.length; i++) expect(hintFor(id, i, touch, false) + (id === 'foso' ? '.' : '')).not.toBe('');
      }
      expect(planOf(LEVELS[id]).length).toBe(LEVELS[id].goals!.length);
      expect(planOf(LEVELS[id]).every((g) => g.text.length > 8)).toBe(true);
      expect(linesOf(w).some((l) => l.main)).toBe(true);
      w.encounter = LEVELS[id].encounters.length - 1;
      w.phase = 'end';
      for (const r of resultsOf(w)) expect(r.text).not.toMatch(/undefined|^$/);
      expect(RULES.gapDepth).toBeGreaterThan(0);
    }
  });
});
