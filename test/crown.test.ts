import { describe, expect, it } from 'vitest';
import {
  buy, changesAt, declines, isOpen, kingCampaign, menAt, newCampaign, nextStage, outcomeOf, refusal, sanitizeCampaign, settle,
  setupRaid, stageCleared, TAX, TROOP_IDS, veteranCampaign, type Campaign, type Outcome,
} from '../src/campaign/campaign';
import { epilogue } from '../src/campaign/saga';
import { troop } from '../src/sim/allies';
import { kill } from '../src/sim/fighter';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { play, reader } from './bots';
import { input, press, run } from './helpers';

const raid = (id: LevelId, c: Campaign = kingCampaign(), seed = 5): World => createWorld(seed, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(c, id));
/** Planta al rey en un encuentro y lo empieza. */
function at(w: World, n: number): World {
  w.encounter = n;
  w.hero.x = w.level.encounters[n]!.x;
  w.camX = w.hero.x - 400;
  for (let i = 0; i < 400 && w.phase !== 'fight'; i++) step(w, input());
  return w;
}
const freeze = (w: World): void => { for (const f of w.foes) f.cooldown = 100000; };
const outcome = (over: Partial<Outcome>): Outcome => ({ ...outcomeOf(raid('shamar')), ending: 'killed', spared: 0, robbed: 0, lost: 3, ...over });

describe('órdenes', () => {
  it('se pasan de una a otra en orden, y solo las da el rey', () => {
    const w = at(raid('shamar'), 0);
    const seen = [w.order];
    for (let i = 0; i < 3; i++) { press(w, { order: true }, 2); seen.push(w.order); }
    expect(seen).toEqual(['follow', 'charge', 'hold', 'follow']);
    const merc = createWorld(5, { ...DEFAULT_TUNING }, LEVELS.aldea, setupRaid(veteranCampaign(), 'aldea'));
    press(merc, { order: true });
    expect(merc.order).toBe('follow');
  });

  it('cargando, la tropa se aleja más del rey que siguiéndolo', () => {
    const reach = (order: World['order']): number => {
      const w = at(raid('shamar'), 0);
      w.order = order;
      w.rally = w.hero.x;
      for (const f of w.foes) { f.x = w.lockX + 900; f.hp = f.maxHp = 9999; }
      let far = 0;
      for (let i = 0; i < 420; i++) { freeze(w); for (const f of w.foes) f.x = w.lockX + 900; run(w, 1); far = Math.max(far, ...troop(w).map((a) => a.x - w.hero.x)); }
      return far;
    };
    expect(reach('charge')).toBeGreaterThan(300);
    expect(reach('follow')).toBeLessThan(200);
    expect(reach('hold')).toBeLessThan(RULES.holdReach);
  });
});

describe('reservas', () => {
  it('los refuerzos salen de la reserva y se acaban', () => {
    const w = at(raid('shamar'), 0);
    expect(w.reserve + troop(w).length).toBe(menAt(kingCampaign(), 'shamar'));
    w.reserve = 1;
    for (const f of w.foes) { f.hp = f.maxHp = 1e6; }
    for (const f of troop(w)) kill(w, f, 'blade');
    expect(w.stats.lost).toBe(3);
    w.hero.hp = w.hero.maxHp = 1e6;
    run(w, RULES.reinforceEvery * 3);
    expect(w.reserve).toBe(0);
    expect(w.allies.filter((f) => !f.bearer).length).toBe(4);
  });

  it('al reintentar vuelven los hombres de ese encuentro, no los de antes', () => {
    const w = at(raid('shamar'), 0);
    const { reserve, lost } = w.checkpoint;
    for (const f of troop(w)) kill(w, f, 'blade');
    w.phase = 'dead';
    retry(w);
    expect(w.reserve + troop(w).length).toBe(reserve);
    expect(w.stats.lost).toBe(lost);
  });

  it('en la alcoba, la guardia no llega hasta la última oleada', () => {
    expect(troop(at(raid('alcoba'), 1))).toHaveLength(0);
    expect(troop(at(raid('alcoba'), 3))).toHaveLength(3);
    expect(raid('alcoba').setup.bare).toBe(true);
  });
});

it('Tsotha-lanti levanta también a los tuyos', () => {
  const w = at(raid('shamu'), 3);
  const boss = w.foes.find((f) => f.kind === 'warlock')!;
  w.hero.hp = w.hero.maxHp = 1e6;
  const mine = troop(w)[0]!;
  mine.x = w.lockX + 480;
  kill(w, mine, 'blade');
  boss.hp = boss.maxHp * 0.4;
  run(w, 400);
  expect(w.foes.some((f) => f.kind === 'undead' && f.risen)).toBe(true);
  expect(mine.state).toBe('gone');
});

describe('campaña del rey', () => {
  it('tras la fortaleza se llega al trono con lo ganado', () => {
    const c = veteranCampaign();
    c.gold = 77; c.gear = ['cota']; c.standing.corona = { favor: 4, fear: 1 };
    const k = nextStage(c);
    expect([k.stage, k.gold, k.gear, k.standing.nobles.favor]).toEqual(['rey', 77, ['cota'], 2]);
    expect(nextStage(newCampaign()).stage).toBe('mercenario');
  });

  it('las tropas ofendidas no acuden', () => {
    const c = kingCampaign();
    expect(TROOP_IDS.map((t) => declines(c, t))).toEqual([null, null, null]);
    c.standing.clanes = { favor: -4, fear: 0 };
    expect(declines(c, 'cimmerios')).not.toBeNull();
    expect(setupRaid(c, 'shamar', null, 'cimmerios').squad).toBe('soldier');
  });

  it('lo que haces con cada jefe cambia los demás nodos', () => {
    const c = kingCampaign();
    expect(isOpen(c, 'trono')).toBe(false);
    expect(setupRaid(c, 'trono').sorcery).toBe(true);
    const spared = settle(c, outcome({ level: 'alcoba', ending: 'spared' })).campaign;
    expect(setupRaid(spared, 'trono').fewerFoes).toBe(true);
    const done = settle(spared, outcome({ level: 'shamu' })).campaign;
    expect(isOpen(done, 'trono')).toBe(true);
    expect(setupRaid(done, 'trono').sorcery).toBe(false);
    expect(changesAt(done, 'trono').some((x) => x.text.includes('muertos'))).toBe(true);
  });

  it('el pueblo cuenta los hombres que no vuelven', () => {
    const favor = (lost: number): number => settle(kingCampaign(), outcome({ level: 'shamar', lost })).campaign.standing.pueblo.favor;
    expect(favor(0)).toBeGreaterThan(favor(3));
    expect(favor(3)).toBeGreaterThan(favor(7));
  });

  it('los impuestos se suben una vez entre incursiones, y cuestan favor', () => {
    const c = kingCampaign();
    const taxed = buy(c, 'tax');
    expect(taxed.gold).toBe(c.gold + TAX);
    expect(taxed.standing.pueblo.favor).toBeLessThan(c.standing.pueblo.favor);
    expect(refusal(taxed, 'tax')).not.toBeNull();
    expect(refusal(settle(taxed, outcome({ level: 'shamar' })).campaign, 'tax')).toBeNull();
    expect(refusal(veteranCampaign(), 'tax')).not.toBeNull();
  });

  it('se guarda y se abre igual, y una partida de antes también se abre', () => {
    const c = buy(kingCampaign(), 'tax');
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))).toEqual(c);
    const old = JSON.parse(JSON.stringify(veteranCampaign()));
    delete old.taxed; delete old.standing.nobles; delete old.standing.pueblo;
    expect(sanitizeCampaign(old)).toEqual(veteranCampaign());
  });

  it('el epílogo depende de lo que hiciste', () => {
    const end = (ending: 'killed' | 'spared'): string => epilogue({ ...kingCampaign(), done: { callejon: ending, fortaleza: ending, trono: ending } }).join(' ');
    expect(end('killed')).not.toBe(end('spared'));
  });

  it('la etapa se juega entera, de la alcoba al trono', () => {
    let c = kingCampaign();
    for (const id of ['alcoba', 'shamar', 'shamu', 'trono'] as const) {
      const w = raid(id, c, 99);
      expect(play(w, reader, 10).finished, id).toBe(true);
      c = settle(c, outcomeOf(w)).campaign;
      c.pending = null;
    }
    expect(stageCleared(c)).toBe(true);
  }, 30000);
});
