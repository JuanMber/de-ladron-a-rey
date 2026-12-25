import { describe, expect, it } from 'vitest';
import {
  bidsAt, buy, changesAt, comeOfAge, isOpen, newCampaign, OFFERS, outcomeOf, refusal, sanitizeCampaign, settle, setupRaid,
  stageCleared, take, veteranCampaign, type Campaign, type Outcome, type Realm,
} from '../src/campaign/campaign';
import { recruit } from '../src/sim/allies';
import { createFighter } from '../src/sim/fighter';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { volley } from '../src/sim/magic';
import { DEFAULT_SETUP, DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Setup, World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { play, reader } from './bots';
import { arena, input, press, run } from './helpers';

const war = (id: LevelId, over: Partial<Setup> = {}): World =>
  createWorld(5, { ...DEFAULT_TUNING }, LEVELS[id], { ...DEFAULT_SETUP, veteran: true, ...over });
/** Planta al héroe en un encuentro y lo empieza. */
function at(w: World, n: number): World {
  w.encounter = n;
  w.hero.x = w.level.encounters[n]!.x;
  w.camX = w.hero.x - 400;
  for (let i = 0; i < 400 && w.phase !== 'fight'; i++) step(w, input());
  return w;
}
const veteran = (foes: Parameters<typeof arena>[0]): World => { const w = arena(foes); w.setup = { ...w.setup, veteran: true }; return w; };

describe('escudo y armas pesadas', () => {
  it('bloquear y golpe ligero a la vez abre la guardia del que se cubre', () => {
    const w = veteran([{ kind: 'captain', dx: 70 }]);
    const f = w.foes[0]!;
    f.state = 'block'; f.duration = 200;
    run(w, 3, { block: true });
    press(w, { block: true, light: true }, 12);
    expect(f.state).toBe('stagger');
  });

  it('con mandoble no hay escudo ni empellón', () => {
    const w = veteran([{ kind: 'captain', dx: 70 }]);
    w.weapon = 'greatsword';
    run(w, 3, { block: true });
    press(w, { block: true, light: true });
    expect(w.hero.attack).not.toBe('bash');
  });

  it('el ladrón no tiene empellón', () => {
    const w = arena([{ kind: 'guard', dx: 70 }]);
    run(w, 3, { block: true });
    press(w, { block: true, light: true });
    expect(w.hero.attack).not.toBe('bash');
  });

  it('el escudo para la lluvia de flechas; sin él, hiere', () => {
    const rainOn = (weapon: World['weapon']): number => {
      const w = veteran([{ kind: 'guard', dx: 380 }]);
      w.weapon = weapon;
      volley(w, 1);
      run(w, 120, { block: true });
      return w.hero.maxHp - w.hero.hp;
    };
    expect(rainOn('sword')).toBe(0);
    expect(rainOn('greatsword')).toBeGreaterThan(0);
  });

  it('a una bestia no se la agarra', () => {
    const w = veteran([{ kind: 'wolf', dx: 50 }]);
    w.foes[0]!.hp = 1;
    press(w, { grab: true }, 20);
    expect(w.foes[0]!.state).not.toBe('held');
    expect(w.stats.finished).toBe(0);
  });
});

describe('los tuyos', () => {
  it('tus golpes no hieren a un aliado', () => {
    const w = veteran([{ kind: 'guard', dx: 380 }]);
    const a = recruit(w, 'captain', w.hero.x + 60, w.hero.z, true);
    a.hp = 50;
    press(w, { heavy: true }, 50);
    expect(a.hp).toBe(50);
  });

  it('los enemigos se reparten entre tú y ellos', () => {
    const w = at(war('puente', { squad: 'soldier', against: 'clanes' }), 0);
    w.hero.safe = 1e9;
    const preys = new Set<number>();
    for (let i = 0; i < 500; i++) { step(w, input()); for (const f of w.foes) preys.add(f.prey); }
    expect(preys.has(0) && preys.size > 1).toBe(true);
  });

  it('el compañero caído se levanta al acabar la pelea; la tropa se repone', () => {
    const w = at(war('puente', { companion: 'captain', squad: 'soldier' }), 0);
    expect(w.allies).toHaveLength(3);
    for (const f of w.allies) { f.hp = 0; f.state = f.companion ? 'out' : 'dead'; }
    for (const f of w.foes) { f.hp = 0; f.state = 'dead'; }
    for (let i = 0; i < 200 && w.phase !== 'walk'; i++) step(w, input());
    const mate = w.allies.find((f) => f.companion)!;
    expect(mate.hp).toBeCloseTo(mate.maxHp * RULES.allyReturns, 0);
    at(w, 1);
    expect(w.allies.filter((f) => !f.companion && f.hp > 0)).toHaveLength(w.setup.squadSize);
  });

  it('la tropa que paga no aparece entre los enemigos', () => {
    for (const against of ['corona', 'clanes'] as const) {
      const w = at(war('puente', { against }), 3);
      expect(w.foes[0]!.kind).toBe(against === 'corona' ? 'knight' : 'warlord');
      expect(w.foes.some((f) => f.kind === (against === 'corona' ? 'clansman' : 'soldier'))).toBe(false);
    }
  });
});

describe('defender y asaltar', () => {
  it('sin nadie que lo impida, el granero arde y se pierde; al reintentar vuelve en pie', () => {
    const w = at(war('aldea'), 2);
    w.hero.safe = 1e9;
    w.foes = w.foes.filter((f) => f.kind === 'torcher');
    for (let i = 0; i < 9000 && w.phase === 'fight'; i++) step(w, input());
    expect(w.ward!.hp).toBe(0);
    expect(w.phase).toBe('dead');
    retry(w);
    expect(w.ward!.hp).toBeGreaterThanOrEqual(RULES.wardHp * 0.6);
  });

  it('pegar al incendiario lo aparta del granero', () => {
    const w = at(war('aldea'), 2);
    const f = w.foes.find((o) => o.kind === 'torcher')!;
    w.foes = [f];
    Object.assign(f, { x: w.ward!.x - 80, z: 30, sinceHit: 0, cooldown: 0 });
    w.hero.x = f.x - 300; w.hero.safe = 1e9;
    run(w, 60);
    expect(w.ward!.hp).toBe(RULES.wardHp);
  });

  it('entre oleadas la siguiente llega sola', () => {
    const w = war('foso');
    at(w, 0);
    for (const f of w.foes) { f.hp = 0; f.state = 'dead'; }
    let i = 0;
    for (; i < 600 && w.encounter === 0 || w.phase !== 'fight'; i++) step(w, input({ x: 1 }));
    expect(w.encounter).toBe(1);
    expect(w.hero.x).toBeLessThan(960);
  });

  it('la puerta no deja pasar hasta que cae, y cede antes al golpe pesado', () => {
    const blows = (action: 'light' | 'heavy', gate = 1): number => {
      const w = at(war('fortaleza', { gate }), 2);
      const g = w.foes.find((f) => f.kind === 'gate')!;
      w.foes = [g];
      w.hero.x = g.x - 70; w.hero.safe = 1e9;
      let n = 0;
      for (; n < 200 && g.hp > 0; n++) { w.hero.stamina = 100; w.hero.exhausted = false; press(w, { [action]: true, x: 1 }, 55); expect(w.hero.x).toBeLessThan(g.x); }
      return n;
    };
    const heavy = blows('heavy');
    expect(heavy).toBeLessThan(12);
    expect(blows('light')).toBeGreaterThan(heavy * 2);
    expect(blows('heavy', 0.5)).toBeLessThan(heavy);
  });

  it('todos los refuerzos y personajes nuevos existen de verdad', () => {
    for (const id of ['aldea', 'puente', 'foso', 'fortaleza'] as const) {
      for (const e of LEVELS[id].encounters) for (const s of e.foes) expect(createFighter(1, s.kind, 0, 0, -1).hp).toBeGreaterThan(0);
      expect(LEVELS[id].encounters.at(-1)!.foes.some((s) => s.kind === LEVELS[id].boss)).toBe(true);
    }
  });
});

const raid = (level: LevelId, over: Partial<Outcome> = {}): Outcome =>
  ({ level, ending: 'spared', finished: 0, spared: 0, robbed: 0, weapon: 'sword', uses: Infinity, wine: 2, realm: null, against: 'clanes', ...over });
const won = (realm: Realm, over: Partial<Outcome> = {}): Outcome => raid('puente', { realm, against: realm === 'corona' ? 'clanes' : 'corona', ...over });

describe('diez años después', () => {
  const thiefOf = (ending: 'killed' | 'spared'): Campaign => {
    let c = newCampaign();
    for (const id of ['callejon', 'caravana', 'torre'] as const) c = settle(c, raid(id, { ending, finished: ending === 'killed' ? 6 : 0, spared: ending === 'killed' ? 0 : 3 })).campaign;
    return comeOfAge({ ...c, gold: 200 });
  };

  it('a quién perdonaste decide quién lucha contigo', () => {
    expect(refusal(thiefOf('spared'), 'hire:capitan')).toBeNull();
    expect(refusal(thiefOf('spared'), 'hire:tuerto')).toBeNull();
    expect(refusal(thiefOf('killed'), 'hire:capitan')).not.toBeNull();
    expect(refusal(thiefOf('killed'), 'hire:veterano')).toBeNull();
  });

  it('se conserva lo que llevabas y se abre otro mapa', () => {
    const c = comeOfAge({ ...newCampaign(), weapon: 'axe', uses: 30, gear: ['jubon'], gold: 77, done: { torre: 'killed' } });
    expect(c).toMatchObject({ stage: 'mercenario', weapon: 'axe', uses: 30, gold: 77, gear: ['jubon'] });
    expect(isOpen(c, 'callejon')).toBe(false);
    expect(isOpen(c, 'aldea')).toBe(true);
    expect(isOpen(c, 'fortaleza')).toBe(false);
    expect(stageCleared(c)).toBe(false);
  });

  it('el contrato paga, enfada al otro y trae tropas suyas', () => {
    const c = veteranCampaign();
    const pay = bidsAt(c, 'puente').find((b) => b.realm === 'corona')!.pay;
    const r = settle(c, won('corona', { ending: 'killed' }));
    expect(r.pay.some((p) => p.gold === pay)).toBe(true);
    expect(r.campaign.standing.corona.favor).toBeGreaterThan(c.standing.corona.favor);
    expect(r.campaign.standing.clanes.favor).toBeLessThan(c.standing.clanes.favor);
    expect(r.campaign.broken).toBe('clanes');
    expect(setupRaid(c, 'puente', 'corona')).toMatchObject({ squad: 'soldier', against: 'clanes' });
    expect(setupRaid(c, 'puente', null).squad).toBeNull();
  });

  it('quien te ha puesto precio no te contrata, y los dos rechazos dejan la vía propia', () => {
    const c = veteranCampaign();
    c.standing.corona.favor = c.standing.clanes.favor = -9;
    expect(bidsAt(c, 'fortaleza').every((b) => b.refused)).toBe(true);
    expect(setupRaid(c, 'fortaleza', null).squad).toBeNull();
  });

  it('un compañero por incursión: cambiar no cuesta dos veces, y a la arena no entra', () => {
    let c = buy(veteranCampaign(), 'hire:veterano');
    expect(c.gold).toBe(65);
    c = buy(c, 'hire:capitan');
    expect(c).toMatchObject({ gold: 55, companion: 'capitan' });
    expect(setupRaid(c, 'aldea').companion).toBe('captain');
    expect(setupRaid(c, 'foso').companion).toBeNull();
    expect(settle(c, raid('foso')).campaign.companion).toBe('capitan');
    expect(settle(c, raid('aldea')).campaign.companion).toBeNull();
  });

  it('decisiones opuestas dejan una fortaleza distinta', () => {
    const with_ = (ending: 'killed' | 'spared'): Campaign =>
      [raid('aldea', { ending }), won('corona', { ending }), raid('foso', { ending })].reduce((c, o) => settle(c, o).campaign, veteranCampaign());
    const cruel = with_('killed');
    const kind = with_('spared');
    expect(setupRaid(kind, 'fortaleza')).toMatchObject({ gate: 0.5, fewerFoes: true });
    expect(setupRaid(cruel, 'fortaleza')).toMatchObject({ gate: 1, fewerFoes: false });
    expect(setupRaid(cruel, 'fortaleza').morale.lobo).toBeLessThan(setupRaid(kind, 'fortaleza').morale.lobo!);
    expect(changesAt(cruel, 'fortaleza')).not.toEqual(changesAt(kind, 'fortaleza'));
    expect(refusal({ ...kind, gold: 99 }, 'hire:loba')).toBeNull();
    expect(refusal({ ...cruel, gold: 99 }, 'hire:loba')).not.toBeNull();
  });

  it('una partida de la versión anterior se abre entera y puede seguir', () => {
    const { stage, companion, sworn, broken, ...old } = { ...newCampaign(), gold: 61, done: { callejon: 'spared', torre: 'killed' } as Campaign['done'] };
    const { corona, clanes, ...standing } = old.standing;
    void [stage, companion, sworn, broken, corona, clanes];
    const c = sanitizeCampaign(JSON.parse(JSON.stringify({ ...old, standing })))!;
    expect(c).toMatchObject({ stage: 'ladron', gold: 61, companion: null, sworn: [], done: old.done });
    expect(stageCleared(c)).toBe(true);
    expect(isOpen(comeOfAge(c), 'aldea')).toBe(true);
  });

  it('lo nuevo también se guarda y vuelve igual', () => {
    const c = take(settle(buy(veteranCampaign(), 'hire:tuerto'), raid('foso')).campaign, OFFERS.foso[0]!);
    expect(c.sworn).toEqual(['gladiador']);
    expect(sanitizeCampaign(JSON.parse(JSON.stringify(c)))).toEqual(c);
    expect(sanitizeCampaign({ ...c, companion: 'nadie', stage: 'papa' })).toMatchObject({ companion: null, stage: 'ladron' });
  });
});

for (const realm of ['corona', 'clanes', null] as const) {
  it(`la etapa entera se puede terminar ${realm ? `con ${realm}` : 'por cuenta propia'}`, () => {
    let c = veteranCampaign();
    for (const [i, id] of (['aldea', 'puente', 'foso', 'fortaleza'] as const).entries()) {
      expect(isOpen(c, id)).toBe(true);
      if (realm && bidsAt(c, id).length) expect(bidsAt(c, id).find((b) => b.realm === realm)!.refused).toBeNull();
      const r = play(createWorld(900 + i, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(c, id, bidsAt(c, id).length ? realm : null)), reader, 8);
      expect(r.finished, id).toBe(true);
      c = settle(c, outcomeOf(r.w)).campaign;
      if (OFFERS[id][1]) c = take(c, OFFERS[id][1]);
      while (!refusal(c, 'wine')) c = buy(c, 'wine');
    }
    expect(stageCleared(c)).toBe(true);
  }, 30000);
}
