import { describe, expect, it } from 'vitest';
import { buy, flee, kingCampaign, newCampaign, outcomeOf, refusal, sanitizeCampaign, settle, setupRaid } from '../src/campaign/campaign';
import { kill } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { BAG, DEFAULT_TUNING, ITEMS, RULES } from '../src/sim/tuning';
import type { ItemId, Kind, World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { arena, input, pin, press, run } from './helpers';

const carry = (items: ItemId[], foes: { kind: Kind; dx: number; z?: number }[]): World => { const w = arena(foes); w.bag = [...items]; return w; };

describe('usar lo de la bolsa', () => {
  it('se gasta al final del gesto; si te cortan antes, lo conservas', () => {
    const w = carry(['xuthal'], [{ kind: 'guard', dx: 400 }]);
    w.hero.hp = 20;
    press(w, { item: true }, 10);
    w.hero.state = 'stagger'; w.hero.t = 0; w.hero.duration = 10;
    run(w, 20);
    expect(w.bag).toEqual(['xuthal']);
    press(w, { item: true }, RULES.useFrames);
    expect([w.bag.length, w.hero.hp]).toEqual([0, w.hero.maxHp]);
  });

  it('sin nadie delante, ni la nube ni los pergaminos se malgastan', () => {
    for (const id of ['loto', 'set', 'fuego'] as const) {
      const w = carry([id], []);
      expect(press(w, { item: true }, 40).some((e) => e.type === 'noTarget')).toBe(true);
      expect(w.bag).toEqual([id]);
    }
    expect(press(carry([], []), { item: true }, 2).some((e) => e.type === 'noItem')).toBe(true);
  });

  it('con la guardia puesta se cambia lo que hay a mano', () => {
    const w = carry(['veneno', 'loto'], [{ kind: 'guard', dx: 300 }]);
    press(w, { block: true, item: true }, 2);
    expect(w.bag).toEqual(['loto', 'veneno']);
    expect(w.hero.state).not.toBe('use');
  });

  it('el veneno sigue doliendo después del golpe, pero no a los muertos', () => {
    const drain = (kind: Kind): number => {
      const w = carry(['veneno'], [{ kind, dx: 300 }]);
      press(w, { item: true }, RULES.useFrames + 2);
      pin(w.foes[0]!, 80, w);
      press(w, { light: true }, 16);
      const { hp } = w.foes[0]!;
      run(w, 120);
      return hp - w.foes[0]!.hp;
    };
    expect(drain('captain')).toBeGreaterThan(5);
    expect(drain('undead')).toBe(0);
  });

  it('el loto duerme a los hombres, marea a los jefes y no le hace nada a un muerto', () => {
    const w = carry(['loto'], [{ kind: 'guard', dx: 130 }, { kind: 'captain', dx: 160 }, { kind: 'undead', dx: 120 }]);
    for (const f of w.foes) f.cooldown = 1e6;
    const seen = press(w, { item: true }, 90).map((e) => e.type);
    expect(w.foes.map((f) => f.state === 'out')).toEqual([true, false, false]);
    expect(seen).toContain('dazed');
    expect(w.foes[2]!.hp).toBe(w.foes[2]!.maxHp);
  });

  it('las serpientes van a por ellos, no a por ti, y se cobran vida', () => {
    const w = carry(['set'], [{ kind: 'guard', dx: 160 }, { kind: 'brute', dx: -170 }]);
    press(w, { item: true }, 170);
    for (const f of w.foes) expect(f.hp).toBeLessThan(f.maxHp);
    expect(w.hero.maxHp).toBe(100 - RULES.toll);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(w.stats.spells).toBe(1);
  });

  it('el fuego verde alcanza a toda la pantalla, una vez a cada uno', () => {
    const w = carry(['fuego'], [{ kind: 'guard', dx: 90, z: 20 }, { kind: 'brute', dx: 420, z: 90 }, { kind: 'captain', dx: -300, z: 60 }]);
    const hits = press(w, { item: true }, 170).filter((e) => e.type === 'hit').map((e) => 'id' in e && e.id);
    expect(new Set(hits).size).toBe(3);
    expect(hits.length).toBe(3);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('el vino de Xuthal devuelve lo que se llevaron los pergaminos', () => {
    const w = carry(['fuego', 'xuthal'], [{ kind: 'brute', dx: 300 }]);
    press(w, { item: true }, 60);
    press(w, { item: true }, 60);
    expect([w.hero.maxHp, w.scar]).toEqual([100, 0]);
  });
});

describe('encontrarlo', () => {
  const second = (finds: boolean): World => {
    const w = createWorld(3, { ...DEFAULT_TUNING }, LEVELS.callejon, { ...setupRaid(newCampaign(), 'callejon'), finds });
    w.encounter = 1;
    w.hero.x = w.level.encounters[1]!.x;
    w.camX = w.hero.x - 400;
    for (let i = 0; i < 300 && w.phase !== 'fight'; i++) step(w, input());
    return w;
  };

  it('se le cae a quien lo llevaba y lo coge quien pasa por encima', () => {
    const w = second(true);
    const f = w.foes.find((o) => o.carries)!;
    expect(f.carries).toBe('veneno');
    f.x = w.hero.x + 10; f.z = w.hero.z;
    w.hero.safe = 1e6;
    kill(w, f, 'blade');
    run(w, 40);
    expect(w.bag).toEqual(['veneno']);
    expect(w.drops).toHaveLength(0);
    expect(second(false).foes.some((o) => o.carries)).toBe(false);
  });

  it('al reintentar, la bolsa vuelve a como estaba', () => {
    const w = second(true);
    w.bag = ['loto']; w.scar = 20; w.phase = 'dead';
    retry(w);
    expect([w.bag, w.scar, w.hero.maxHp]).toEqual([[], 0, 100]);
  });

  it('con la bolsa llena se queda en el suelo', () => {
    const w = carry(['loto', 'loto'], []);
    w.drops.push({ item: 'set', x: w.hero.x, z: w.hero.z, t: 0, told: false });
    const seen = run(w, 60).filter((e) => e.type === 'full');
    expect([seen.length, w.drops.length, w.bag.length]).toEqual([1, 1, BAG]);
  });

  it('en cada nodo hay algo la primera vez, y nada en venta que no tenga precio', () => {
    for (const l of Object.values(LEVELS)) expect(l.encounters.flatMap((e) => e.foes).some((f) => f.carries && !f.spare)).toBe(true);
    expect(ITEMS.xuthal.price).toBeUndefined();
  });
});

describe('en la campaña', () => {
  it('se compra, entra contigo y vuelve lo que no usaste', () => {
    let c = { ...newCampaign(), gold: 200 };
    c = buy(buy(c, 'item:veneno'), 'item:loto');
    expect([c.bag, c.gold]).toEqual([['veneno', 'loto'], 130]);
    expect(refusal(c, 'item:veneno')).toMatch(/dos/);
    expect(refusal({ ...c, bag: [] }, 'item:fuego')).toBe('No lo tiene');
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.callejon, setupRaid(c, 'callejon'));
    expect(w.bag).toEqual(['veneno', 'loto']);
    w.bag = ['loto', 'set'];
    // Al huir se pierde lo encontrado; lo gastado ya no vuelve.
    expect(flee(c, w).bag).toEqual(['loto']);
    expect(settle(c, outcomeOf(w)).campaign.bag).toEqual(['loto', 'set']);
  });

  it('en las mazmorras te quitan la bolsa, y a la salida la recuperas', () => {
    const c = { ...newCampaign(), bag: ['veneno'] as ItemId[] };
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.mazmorras, setupRaid(c, 'mazmorras'));
    expect(w.bag).toEqual([]);
    w.bag = ['set'];
    expect(flee(c, w).bag).toEqual(['veneno']);
    expect(settle(c, outcomeOf(w)).campaign.bag).toEqual(['veneno', 'set']);
  });

  it('un rey que lee pergaminos pierde al pueblo', () => {
    const c = kingCampaign();
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.shamar, setupRaid(c, 'shamar'));
    const clean = settle(c, outcomeOf(w)).campaign.standing.pueblo.favor;
    w.stats.spells = 1;
    const r = settle(c, outcomeOf(w));
    expect(r.campaign.standing.pueblo.favor).toBe(clean - 2);
    expect(r.news.some((n) => n.includes('hechicero'))).toBe(true);
  });

  it('las partidas guardadas antes de la bolsa se siguen leyendo', () => {
    const { bag: _, ...old } = newCampaign();
    expect(sanitizeCampaign(old)?.bag).toEqual([]);
    expect(sanitizeCampaign({ ...old, bag: ['loto', 'espada', 3, 'set', 'set'] })?.bag).toEqual(['loto', 'set']);
  });
});
