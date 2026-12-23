import { describe, expect, it } from 'vitest';
import {
  attitudes, buy, changesAt, disarmed, flee, hunted, isOpen, newCampaign, OFFERS, outcomeOf, price, refusal,
  sanitizeCampaign, settle, setupRaid, stageCleared, take, type Campaign, type Outcome,
} from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';
import { play, reader } from './bots';

const raid = (level: LevelId, over: Partial<Outcome> = {}): Outcome =>
  ({ level, ending: 'spared', finished: 0, spared: 0, robbed: 0, weapon: 'sword', uses: Infinity, wine: 2, ...over });
const after = (c: Campaign, ...rs: Outcome[]): Campaign => rs.reduce((x, o) => settle(x, o).campaign, c);

describe('el mapa recuerda', () => {
  it('rematar al capitán con saña: precio a tu cabeza, y te temen', () => {
    const c = after(newCampaign(), raid('callejon', { ending: 'killed', finished: 4 }));
    expect(attitudes(c, 'guardia')).toEqual(['precio', 'temen']);
    expect(setupRaid(c, 'caravana').hunter).toBe(true);
    expect(setupRaid(c, 'callejon').morale.guardia).toBeLessThan(0.6);
  });

  it('perdonar al capitán y a los suyos: te contratan y te devuelven tus armas en las mazmorras', () => {
    const c = after({ ...newCampaign(), weapon: 'axe', uses: 30 }, raid('callejon', { spared: 2, weapon: 'axe', uses: 20 }));
    expect(attitudes(c, 'guardia')).toEqual(['contratan']);
    expect(disarmed(c, 'mazmorras')).toBe(false);
    expect(setupRaid(c, 'mazmorras')).toMatchObject({ weapon: 'axe', uses: 20 });
    expect(settle(c, raid('caravana')).pay.map((p) => p.gold)).toEqual([60, 30]);
  });

  it('perdonar al Tuerto quita guardias del callejón; rematar al sacerdote, muertos de la torre', () => {
    const c = after(newCampaign(), raid('caravana'), raid('mazmorras', { ending: 'killed' }));
    expect(setupRaid(c, 'callejon').fewerFoes).toBe(true);
    expect(setupRaid(c, 'torre').fewerFoes).toBe(true);
    expect(setupRaid(c, 'torre').bossHp).toBe(1);
  });

  it('decisiones opuestas dejan mapas distintos', () => {
    const three: LevelId[] = ['callejon', 'caravana', 'mazmorras'];
    const cruel = after(newCampaign(), ...three.map((l) => raid(l, { ending: 'killed', finished: 6 })));
    const kind = after(newCampaign(), ...three.map((l) => raid(l, { spared: 3 })));
    for (const id of ['callejon', 'caravana', 'mazmorras', 'torre'] as const) {
      expect(changesAt(cruel, id)).not.toEqual(changesAt(kind, id));
      expect(setupRaid(cruel, id)).not.toEqual(setupRaid(kind, id));
    }
    expect(price(cruel, 'wine')).toBeGreaterThan(price(kind, 'wine'));
  });

  it('la torre se abre tras dos incursiones distintas, y con ella acaba la etapa', () => {
    let c = after(newCampaign(), raid('callejon'), raid('callejon'));
    expect(isOpen(c, 'torre')).toBe(false);
    const r = settle(c, raid('caravana'));
    c = r.campaign;
    expect(isOpen(c, 'torre')).toBe(true);
    expect(r.news.some((n) => n.includes('torre'))).toBe(true);
    expect(stageCleared(after(c, raid('torre', { ending: 'killed' })))).toBe(true);
  });

  it('repetir paga la mitad y no cambia lo que pasó la primera vez', () => {
    const c = after(newCampaign(), raid('callejon', { ending: 'killed' }));
    const r = settle(c, raid('callejon'));
    expect(r.first).toBe(false);
    expect(r.pay[0]!.gold).toBe(20);
    expect(r.campaign.done.callejon).toBe('killed');
  });
});

describe('botín y taberna', () => {
  it('robar por la espalda paga', () => {
    expect(settle(newCampaign(), raid('caravana', { robbed: 3 })).campaign.gold).toBe(20 + 60 + 24);
  });

  it('elegir botín cambia lo que llevas a la siguiente', () => {
    let c = take(newCampaign(), OFFERS.callejon[1]!);
    expect(setupRaid(c, 'caravana').maxHp).toBe(125);
    c = take(c, OFFERS.callejon[0]!);
    expect(setupRaid(c, 'caravana').weapon).toBe('axe');
    expect(take(c, OFFERS.caravana[2]!).wine).toBe(5);
    expect(setupRaid(take(c, OFFERS.caravana[1]!), 'torre').sight).toBeLessThan(1);
  });

  it('no se compra sin oro ni sin motivo, y el soborno quita el precio', () => {
    const c = after(newCampaign(), raid('callejon', { ending: 'killed' }));
    expect(hunted(c)).toBe(true);
    const rich = { ...c, gold: 100 };
    const paid = buy(rich, 'bribe:guardia');
    expect(paid.gold).toBe(60);
    expect(hunted(paid)).toBe(false);
    expect(refusal(rich, 'repair')).not.toBeNull();
    expect(buy({ ...c, gold: 0 }, 'wine').wine).toBe(c.wine);
  });

  it('en las mazmorras no se pierde lo que dejaste fuera', () => {
    const c: Campaign = { ...newCampaign(), weapon: 'spear', uses: 40 };
    const s = setupRaid(c, 'mazmorras');
    expect(s.weapon).toBe('dagger');
    const r = settle(c, raid('mazmorras', { weapon: 'sword', uses: Infinity, wine: 0 })).campaign;
    expect(r).toMatchObject({ weapon: 'spear', uses: 40, wine: 2 });
  });

  it('huir no paga, pero lo bebido está bebido', () => {
    const c = newCampaign();
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.caravana, setupRaid(c, 'caravana'));
    w.wine = 0;
    w.stats.robbed = 2;
    expect(flee(c, w)).toEqual({ ...c, wine: 0 });
  });
});

describe('partida guardada', () => {
  it('ida y vuelta sin cambios', () => {
    const c = take(after(newCampaign(), raid('callejon', { ending: 'killed', finished: 5 })), OFFERS.callejon[0]!);
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))).toEqual(c);
  });
  it('una partida de antes del cambio de nombres los muestra nuevos', () => {
    const c = sanitizeCampaign({ ...newCampaign(), log: ['El hechicero ha muerto y su magia con él. Karsum duerme sin serpientes.', 'La Corona: ahora te temen.'] })!;
    expect(c.log).toEqual(['Yara ha muerto y su magia con él. Zamora duerme sin serpientes.', 'Aquilonia: ahora te temen.']);
  });

  it('lo roto se descarta o se corrige', () => {
    for (const bad of [null, 'x', 3, [], {}, { version: 2 }]) expect(sanitizeCampaign(bad)).toBeNull();
    const c = sanitizeCampaign({ version: 1, gold: 'mucho', wine: 99, weapon: 'toString', gear: ['jubon', 'x'], standing: { guardia: { favor: NaN } }, done: { torre: 'quizá' }, log: [1, 'a'] })!;
    expect(c).toMatchObject({ gold: 20, wine: 5, weapon: 'sword', uses: null, gear: ['jubon'], done: {}, log: ['a'] });
    expect(c.standing.guardia.favor).toBe(0);
  });
});

it('la etapa entera se puede terminar, del callejón al hechicero', () => {
  let c = newCampaign();
  for (const [i, id] of (['callejon', 'caravana', 'mazmorras', 'torre'] as const).entries()) {
    expect(isOpen(c, id)).toBe(true);
    const r = play(createWorld(500 + i, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(c, id)), reader, 8);
    expect(r.finished, id).toBe(true);
    const s = settle(c, outcomeOf(r.w));
    c = s.campaign;
    if (OFFERS[id][1]) c = take(c, OFFERS[id][1]);
    while (!refusal(c, 'wine')) c = buy(c, 'wine');
  }
  expect(stageCleared(c)).toBe(true);
}, 30000);
