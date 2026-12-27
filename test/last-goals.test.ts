import { describe, expect, it } from 'vitest';
import { flee, kingCampaign, outcomeOf, sanitizeCampaign, settle, setupRaid, veteranCampaign } from '../src/campaign/campaign';
import { kill, setState, shielded } from '../src/sim/fighter';
import { featsOf, goalsOf, isBare, mark, marked } from '../src/sim/goals';
import { choreAt } from '../src/sim/chores';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Fighter, GoalId, SimEvent, World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { goalNews, linesOf, planOf, resultsOf, startNotice } from '../src/ui/goals';
import { hintFor } from '../src/ui/hints';
import { dutiful, play, reader } from './bots';
import { input } from './helpers';

const LAST = ['fortaleza', 'alcoba', 'shamu', 'trono'] as const satisfies readonly LevelId[];
const campaignFor = (id: LevelId) => (id === 'fortaleza' ? veteranCampaign() : kingCampaign());
const raid = (id: LevelId, seed = 5): World => createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], { ...setupRaid(campaignFor(id), id), tutorial: false });
/** Planta al héroe en un encuentro y espera a que empiece. */
function at(w: World, n: number): World {
  Object.assign(w, { encounter: n, phase: 'walk', phaseT: 0, foes: [] });
  w.hero.x = w.level.encounters[n]!.x;
  w.camX = w.lockX = w.arena = Math.max(0, w.hero.x - 400);
  for (let i = 0; i < 500 && w.phase === 'walk'; i++) step(w, input());
  w.hero.hp = w.hero.maxHp;
  return w;
}
const goal = (w: World, id: GoalId) => goalsOf(w).find((g) => g.id === id);
/** Nadie ataca, y todos lejos. */
const calm = (w: World): World => { for (const f of w.foes) { f.cooldown = 1e6; f.x = w.lockX + 900; } return w; };
/** Se pone delante y trabaja hasta acabar. */
function doChore(w: World, id: string, seen: SimEvent[] = []): SimEvent[] {
  const s = w.spots.find((o) => o.id === id)!;
  for (let i = 0; i < 500 && !marked(w, id); i++) {
    Object.assign(w.hero, { x: s.x, z: s.z + 6, safe: 5 });
    step(w, input({ grab: w.hero.state !== 'toil' && i % 8 === 0 }));
    seen.push(...w.events);
  }
  return seen;
}
const run = (w: World, n: number): SimEvent[] => { const out: SimEvent[] = []; for (let i = 0; i < n; i++) { w.hero.safe = 5; step(w, input()); out.push(...w.events); } return out; };
const beat = (w: World): void => { for (const f of w.foes) if (!['dead', 'gone'].includes(f.state) && f.encounter === w.encounter) kill(w, f, 'blade', true); };
const fall = (w: World): void => { Object.assign(w, { hitstop: 0 }); w.hero.hp = 0; step(w, input()); expect(w.phase).toBe('dead'); retry(w); };
const bossOf = (w: World, kind: Fighter['kind']): Fighter => w.foes.find((f) => f.kind === kind)!;

describe('la fortaleza: el asalto', () => {
  it('la primera catapulta rompe las almenas y tiran la mitad; la segunda revienta parte de la puerta', () => {
    const w = raid('fortaleza');
    expect(choreAt(Object.assign(w, { hero: Object.assign(w.hero, { x: 745, z: 10 }) }))?.id).toBe('catapulta1');
    const seen = doChore(w, 'catapulta1');
    expect(w.boulder).not.toBeNull();
    seen.push(...run(w, RULES.rockFlight + 5));
    expect(seen.some((e) => e.type === 'crash')).toBe(true);
    calm(at(w, 2));
    const gate = bossOf(w, 'gate');
    const fell = run(w, 200).some((e) => e.type === 'signal');
    expect(fell).toBe(true);
    expect(w.hazards.length).toBeLessThanOrEqual(2);
    const before = gate.hp;
    doChore(w, 'catapulta2');
    expect(goal(w, 'catapultas')!.state).toBe('done');
    run(w, RULES.rockFlight + 5);
    expect(gate.hp).toBeCloseTo(before - RULES.rockDamage, 0);
    expect(goal(w, 'porton')!.bar).toBeLessThan(0.6);
  });

  it('la segunda solo sirve con la puerta delante, y si cae sin usarla se pierde', () => {
    const w = raid('fortaleza');
    mark(w, 'catapulta1');
    Object.assign(w, { encounter: 2 });
    Object.assign(w.hero, { x: 2345, z: 10 });
    expect(choreAt(w)).toBeNull();
    at(w, 2);
    beat(w);
    run(w, 3);
    expect(goal(w, 'porton')!.state).toBe('done');
    expect(goal(w, 'catapultas')!.state).toBe('lost');
  });

  it('en el patio tiran hasta que tomas la escalera, y entonces las flechas de Ulmar le caen a él', () => {
    const w = calm(at(raid('fortaleza'), 3));
    expect(goal(w, 'muralla')!.state).toBe('open');
    expect(run(w, 200).some((e) => e.type === 'signal')).toBe(true);
    const seen = doChore(w, 'escalera');
    seen.push(...run(w, 5));
    expect(seen.some((e) => e.type === 'quiet')).toBe(true);
    expect(run(w, 600).some((e) => e.type === 'signal')).toBe(false);
    beat(w);
    run(w, 3);
    calm(at(w, 4));
    const ulmar = bossOf(w, 'general');
    Object.assign(ulmar, { hp: ulmar.maxHp * 0.6, x: w.lockX + 600, cooldown: 0 });
    const hp = ulmar.hp;
    w.hero.x = w.lockX + 100;
    const turned = run(w, 900);
    expect(turned.some((e) => e.type === 'turned')).toBe(true);
    expect(w.hazards.filter((h) => h.kind === 'arrows').every((h) => h.mine)).toBe(true);
    expect(ulmar.hp).toBeLessThan(hp);
  });
});

describe('la alcoba: resistir solo', () => {
  it('por la puerta atrancada no entra nadie', () => {
    const left = (w: World) => w.foes.filter((f) => f.x < w.lockX).length;
    const count = (marks: string[], n: number): number => {
      const w = raid('alcoba');
      w.marks.push(...marks);
      Object.assign(w, { encounter: n, foes: [] });
      w.hero.x = w.level.encounters[n]!.x;
      w.camX = w.lockX = w.hero.x - 400;
      for (let i = 0; i < 400 && w.phase === 'walk'; i++) step(w, input());
      return left(w);
    };
    expect(count([], 1)).toBe(1);
    expect(count(['puerta1@0'], 1)).toBe(0);
    expect(count([], 2)).toBe(1);
    expect(count(['puerta2@1'], 2)).toBe(0);
    expect(count(['puerta2@1'], 3)).toBe(0);
  });

  it('atrancar es de antes y después de pelear; con la pelea siguiente en marcha, se pierde', () => {
    const w = raid('alcoba');
    doChore(w, 'puerta1');
    expect(goal(w, 'puertas')!.count).toEqual([1, 2]);
    calm(at(w, 1));
    Object.assign(w.hero, { x: 1774, z: 10 });
    expect(choreAt(w)).toBeNull();
    at(w, 2);
    expect(goal(w, 'puertas')!.state).toBe('lost');
    expect(featsOf(w)).not.toContain('puertas');
  });

  it('la armadura se abrocha a ratos, y da escudo y vida hasta el final', () => {
    const w = calm(at(raid('alcoba'), 2));
    expect(isBare(w)).toBe(true);
    expect(shielded(w)).toBe(false);
    const s = w.spots.find((o) => o.id === 'arnes')!;
    Object.assign(w.hero, { x: s.x, z: 12 });
    for (let i = 0; i < 70; i++) step(w, input({ grab: i === 0 }));
    const done = w.effort['arnes']!;
    expect(done).toBeGreaterThan(30);
    setState(w.hero, 'stagger', 20);
    for (let i = 0; i < 40; i++) step(w, input());
    expect(w.effort['arnes']).toBe(done);
    const full = w.hero.maxHp;
    doChore(w, 'arnes');
    expect(shielded(w)).toBe(true);
    expect(w.hero.maxHp).toBe(full + RULES.armourHp);
    expect(goal(w, 'arnes')!.state).toBe('done');
    // Y sigue puesta si caes ante Ascalante.
    beat(w);
    run(w, 3);
    at(w, 3);
    expect(goal(w, 'guardia')!.state).toBe('done');
    fall(w);
    expect(shielded(w)).toBe(true);
    expect(w.hero.maxHp).toBe(full + RULES.armourHp);
  });

  it('caer en la pelea en que te la pusiste te la quita', () => {
    const w = calm(at(raid('alcoba'), 2));
    const full = w.hero.maxHp;
    doChore(w, 'arnes');
    fall(w);
    expect(marked(w, 'arnes')).toBe(false);
    expect(isBare(w)).toBe(true);
    expect(w.hero.maxHp).toBe(full);
  });

  it('ante Ascalante todavía da tiempo a ponérsela', () => {
    const w = calm(at(raid('alcoba'), 3));
    expect(goal(w, 'arnes')!.state).toBe('open');
    doChore(w, 'arnes');
    expect(shielded(w)).toBe(true);
  });
});

describe('Shamu: la fosa y el altar', () => {
  it('las flechas se acaban con quien las tira', () => {
    const w = calm(at(raid('shamu'), 1));
    expect(run(w, 200).some((e) => e.type === 'signal')).toBe(true);
    for (const f of w.foes) if (f.kind === 'archer') kill(w, f, 'blade', true);
    expect(run(w, 5).some((e) => e.type === 'quiet')).toBe(true);
    expect(run(w, 600).some((e) => e.type === 'signal')).toBe(false);
  });

  it('de la fosa siguen saliendo muertos hasta que se cierra', () => {
    const open = calm(at(raid('shamu'), 2));
    expect(run(open, RULES.graveFrom + RULES.graveEvery + 20).filter((e) => e.type === 'climbs').length).toBe(2);
    const shut = calm(at(raid('shamu'), 2));
    doChore(shut, 'losa');
    expect(goal(shut, 'fosa')!.state).toBe('done');
    expect(run(shut, 900).some((e) => e.type === 'climbs')).toBe(false);
    beat(shut);
    run(shut, 3);
    at(shut, 3);
    expect(shut.foes.some((f) => f.kind === 'undead' && f.encounter === 3)).toBe(false);
    beat(open);
    run(open, 3);
    at(open, 3);
    expect(goal(open, 'fosa')!.state).toBe('lost');
    expect(open.foes.some((f) => f.kind === 'undead' && f.encounter === 3)).toBe(true);
  });

  it('con el altar apagado, Tsotha acusa el golpe y ya no levanta a nadie', () => {
    const risen = (cold: boolean): number => {
      const w = calm(at(raid('shamu'), 3));
      mark(w, 'losa', 2);
      const tsotha = bossOf(w, 'warlock');
      if (cold) {
        doChore(w, 'altar');
        expect(tsotha.hp).toBeCloseTo(tsotha.maxHp * (1 - RULES.altarTakes), 0);
        expect(goal(w, 'altar')!.state).toBe('done');
      }
      const had = w.foes.length;
      tsotha.hp = tsotha.maxHp * 0.3;
      run(w, 400);
      return w.foes.length - had;
    };
    expect(risen(false)).toBeGreaterThan(0);
    expect(risen(true)).toBe(0);
  });
});

describe('el trono: tu propia gente', () => {
  it('quitar la tranca suma un guardia leal', () => {
    const w = calm(at(raid('trono'), 1));
    const had = w.allies.length;
    const seen = doChore(w, 'leal1');
    expect(seen.some((e) => e.type === 'sworn')).toBe(true);
    expect(w.allies.length).toBe(had + 1);
    expect(goal(w, 'leales')!.count).toEqual([1, 2]);
    beat(w);
    run(w, 3);
    at(w, 2);
    expect(goal(w, 'leales')!.state).toBe('lost');
  });

  it('si perdonaste a quien se rindió, la guardia que llama Arpello viene a por él', () => {
    const calls = (marks: string[]) => {
      const w = at(raid('trono'), 3);
      w.marks.push(...marks);
      calm(w);
      const [foes, allies] = [w.foes.length, w.allies.length];
      const arpello = bossOf(w, 'usurper');
      arpello.hp = arpello.maxHp * 0.65;
      for (let i = 0; i < 300 && arpello.stage < 1; i++) run(w, 1);
      return [w.foes.length - foes, w.allies.length - allies];
    };
    expect(calls(['perdonado@1'])).toEqual([0, 2]);
    expect(calls([])[0]).toBeGreaterThan(0);
    expect(calls(['perdonado@1', 'sangre@2'])[1]).toBe(0);
  });

  it('matar a quien se rinde se paga; dejarlo vivir cuenta al acabar la pelea', () => {
    const w = calm(at(raid('trono'), 0));
    const f = w.foes.find((o) => o.kind === 'guard')!;
    f.mood = 'surrender';
    setState(f, 'surrender');
    for (const o of w.foes) if (o !== f) kill(w, o, 'blade', true);
    run(w, 3);
    expect(marked(w, 'perdonado')).toBe(true);
    expect(goal(w, 'clemencia')!.state).toBe('open');
    kill(w, f, 'finisher');
    expect(goal(w, 'clemencia')!.state).toBe('lost');
  });

  it('el escudo destapado le arranca la máscara; si se le cae sola, ya no sirve', () => {
    const w = calm(at(raid('trono'), 3));
    expect(goal(w, 'rostro')!.state).toBe('open');
    doChore(w, 'espejo');
    const naga = bossOf(w, 'naga');
    expect(naga).toBeDefined();
    expect(naga.hp).toBeLessThanOrEqual(naga.maxHp);
    run(w, 3);
    expect(goal(w, 'rostro')!.state).toBe('done');
    const late = calm(at(raid('trono'), 3));
    bossOf(late, 'usurper').hp *= 0.4;
    run(late, 300);
    expect(marked(late, 'mascara')).toBe(true);
    expect(goal(late, 'rostro')!.state).toBe('lost');
    Object.assign(late.hero, { x: 3890, z: 10, state: 'idle' });
    expect(choreAt(late)?.id).not.toBe('espejo');
  });
});

describe('se entiende y se cobra', () => {
  it('de tu gente se dice cuántos cayeron, sin que parezca que no volvió nadie', () => {
    const w = raid('shamu');
    w.phase = 'end';
    const said = (): string => resultsOf(w).find((r) => /gente|tuyos/.test(r.text))!.text;
    expect(said()).toBe('Tu gente vuelve entera');
    w.marks.push('baja1@0');
    expect(said()).toBe('Tu gente vuelve casi entera (1 caído)');
  });

  it('cada sitio dice qué hay que hacer al entrar, durante y al acabar', () => {
    for (const id of LAST) {
      const w = raid(id);
      expect(startNotice(w, false)).not.toBe('');
      expect(startNotice(w, true)).not.toContain(' I');
      expect(linesOf(w).length).toBeGreaterThan(0);
      const plan = planOf(LEVELS[id]);
      expect(plan.filter((p) => p.main).length).toBeGreaterThan(0);
      for (const p of plan) expect(p.text).not.toBe('');
      expect(resultsOf(w).length).toBeGreaterThan(0);
      for (const g of LEVELS[id].goals!) if (g.id !== 'jefe') expect(goalNews(w, g.id, 'done', false) + goalNews(w, g.id, 'lost', false)).not.toBe('');
      for (let n = 0; n < LEVELS[id].encounters.length; n++) if (!LEVELS[id].encounters[n]!.wait) expect(typeof hintFor(id, n, true)).toBe('string');
    }
  });

  it.each(LAST)('%s: haciéndolo todo se acaba, y se cobra', (id) => {
    // Que se rinda alguien tiene su azar: de tres partidas, cuenta la mejor. Terminar, se terminan todas.
    const runs = [202, 303, 404].map((seed) => play(raid(id, seed), dutiful(reader), 5));
    for (const x of runs) expect(x.finished).toBe(true);
    const r = runs.sort((a, b) => featsOf(b.w).length - featsOf(a.w).length)[0]!;
    const feats = featsOf(r.w);
    expect(feats.length).toBeGreaterThan(1);
    if (id === 'shamu') expect(feats).toContain('altar');
    // Lo que sale en rojo al acabar es lo que de verdad no se hizo.
    for (const g of goalsOf(r.w)) expect(g.state).not.toBe('open');
    const before = campaignFor(id);
    const c = settle(before, outcomeOf(r.w)).campaign;
    expect(c.gold).toBeGreaterThan(before.gold);
  }, 30000);

  it('huir guarda lo hecho en las peleas acabadas, y al volver sigue hecho', () => {
    const w = raid('alcoba');
    doChore(w, 'puerta1');
    at(w, 2);
    mark(w, 'puerta2', 1);
    doChore(calm(w), 'arnes');
    const c = sanitizeCampaign(JSON.parse(JSON.stringify(flee(kingCampaign(), w))))!;
    expect(c.halfway).toMatchObject({ id: 'alcoba', at: 2 });
    const back = createWorld(5, { ...DEFAULT_TUNING }, LEVELS.alcoba, setupRaid(c, 'alcoba'), 2);
    expect(marked(back, 'puerta1')).toBe(true);
    expect(marked(back, 'puerta2')).toBe(true);
    expect(isBare(back)).toBe(true);
  });
});
