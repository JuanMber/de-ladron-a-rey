import { describe, expect, it } from 'vitest';
import { BET, BURY, GOLD, MEN, PRICES, TAX } from '../src/campaign/balance';
import {
  attitudes, buy, flee, isOpen, keeperOf, kingCampaign, kitOf, legend, menAt, newCampaign, nextStage, nodesOf, outcomeOf, price, refusal, sanitizeCampaign, settle, setupRaid,
  stageCleared, take, OFFERS, TROOP_IDS, veteranCampaign, wornBy, type Campaign, type Fate, type GearId, type Outcome,
} from '../src/campaign/campaign';
import { epilogue } from '../src/campaign/saga';
import { ECHOES, echoesAt, pendingEchoes } from '../src/campaign/echoes';
import { fitting, foresee, meaning, verdict, versus } from '../src/campaign/foresee';
import { goalsOf } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, WEAPONS } from '../src/sim/tuning';
import type { WeaponId } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { play, reader } from './bots';

const won = (level: LevelId, ending: Fate, extra: Partial<Outcome> = {}): Outcome =>
  ({ level, ending, against: null, realm: null, finished: 0, spared: 0, robbed: 0, unseen: 0, wine: 2, weapon: 'sword', uses: null, coins: 0, bag: [], ...extra } as Outcome);
const reload = (c: Campaign): Campaign => sanitizeCampaign(JSON.parse(JSON.stringify(c)))!;

/** Una vida entera sin pelear: lo que se decide en cada sitio y la primera recompensa. */
function live(fate: (id: LevelId) => Fate, pick = 0, each: (c: Campaign) => Campaign = (c) => c): Campaign {
  let c = newCampaign();
  for (;;) {
    const next = nodesOf(c).find((n) => c.done[n.id] === undefined && isOpen(c, n.id));
    if (!next) {
      expect(stageCleared(c)).toBe(true);
      if (c.stage === 'rey') return c;
      c = reload(nextStage(c));
      continue;
    }
    c = reload(each(c));
    c = settle(c, won(next.id, fate(next.id), next.id === 'puente' ? { against: 'corona' } : {})).campaign;
    c = reload(c);
    if (c.pending) c = take(c, OFFERS[next.id][pick % OFFERS[next.id].length]!);
  }
}

describe('dos maneras de llegar al trono', () => {
  it('son historias distintas: aliados, enemigos, bolsa y nombre', () => {
    const [kind, cruel] = [live(() => 'spared'), live(() => 'killed', 1)];
    expect(kind.chronicle.map((e) => e.text)).not.toEqual(cruel.chronicle.map((e) => e.text));
    expect(epilogue(kind)).not.toEqual(epilogue(cruel));
    expect(kind.gear.sort()).not.toEqual(cruel.gear.sort());
    expect(kind.gold).not.toBe(cruel.gold);
    expect(new Set(kind.chronicle.map((e) => e.stage)).size).toBe(3);
    expect(new Set([legend(kind), legend(cruel)]).size).toBe(2);
  });

  it('ninguna combinación de perdones deja sin salida, ni sin oro', () => {
    const ids: LevelId[] = ['callejon', 'caravana', 'mazmorras', 'aldea', 'puente', 'foso', 'alcoba', 'shamar'];
    for (let bits = 0; bits < 2 ** ids.length; bits += 5) {
      for (const pick of [0, 1, 2]) {
        const broke = live((id) => ((bits >> ids.indexOf(id)) & 1 ? 'killed' : 'spared'), pick, (c) => ({ ...c, gold: 0, wine: 0, fallen: { dragones: 9, bosonios: 9, cimmerios: 9 } }));
        expect(stageCleared(broke)).toBe(true);
        expect(TROOP_IDS.every((t) => menAt(broke, 'trono', t) >= MEN.floor)).toBe(true);
      }
    }
  });
});

describe('ecos entre etapas', () => {
  it('cada decisión que se anuncia vuelve, y una sola vez', () => {
    for (const e of ECHOES) {
      const c = ([() => 'spared', () => 'killed'] as const).map((f) => {
        const base = e.at === 'aldea' ? veteranCampaign() : kingCampaign();
        const past = Object.fromEntries((['callejon', 'caravana', 'mazmorras', ...(e.at === 'aldea' ? [] : ['aldea', 'puente'])] as LevelId[]).map((id) => [id, f()]));
        return { ...base, done: past, deeds: ['presos' as const] };
      }).find((k) => e.when(k))!;
      expect(c, e.id).toBeDefined();
      expect(pendingEchoes(c).map((x) => x.id)).toContain(e.id);
      expect(echoesAt(c, e.at).map((x) => x.id)).toContain(e.id);
      const s = setupRaid(c, e.at, null, 'dragones');
      if (e.guest) expect(s.guests.map((g) => g.line), e.id).toContain(e.guest.line);
      const after = settle(c, won(e.at, 'killed')).campaign;
      expect(after.chronicle.some((x) => x.text === e.after && x.kind === 'consecuencia'), e.id).toBe(true);
      expect(echoesAt(after, e.at)).toEqual([]);
      expect(setupRaid(after, e.at).guests).toEqual([]);
    }
  });

  it('quien viene a pagar entra en su pelea, habla, y se marcha; quien viene a cobrar, pelea', () => {
    for (const fate of ['spared', 'killed'] as const) {
      const c = { ...kingCampaign(), done: { ...kingCampaign().done, callejon: fate } };
      const w = createWorld(7, { ...DEFAULT_TUNING }, LEVELS.trono, setupRaid(c, 'trono', null, 'dragones'));
      const seen: { ally: boolean; at: number }[] = [];
      let left = false;
      const r = play(w, (x) => {
        for (const e of x.events) if (e.type === 'guest') seen.push({ ally: e.ally, at: x.encounter });
        if (seen.length && fate === 'spared' && !x.allies.some((f) => f.guest && f.state !== 'gone')) left = true;
        return reader(x);
      }, 10);
      expect(r.finished).toBe(true);
      expect(seen[0]).toEqual(fate === 'spared' ? { ally: true, at: 2 } : { ally: false, at: 1 });
      expect(left).toBe(fate === 'spared');
      expect(w.stats.felled).toBe(0);
      expect(goalsOf(w).length).toBeGreaterThan(0);
    }
  });

  it('al reintentar la pelea, el invitado vuelve a venir, y viene uno solo', () => {
    for (const [fate, at] of [['spared', 2], ['killed', 1]] as const) {
      const c: Campaign = { ...kingCampaign(), done: { ...kingCampaign().done, callejon: fate }, halfway: { id: 'trono', at, marks: [] } };
      const w = createWorld(7, { ...DEFAULT_TUNING }, LEVELS.trono, setupRaid(c, 'trono'), at);
      const idle = { x: 0, z: 0 } as never;
      const count = (): number => (fate === 'spared' ? w.allies.filter((f) => f.guest && f.state !== 'gone').length : w.foes.filter((f) => f.kind === 'hunter' && f.state !== 'gone').length);
      w.hero.x = w.level.encounters[at]!.x + 5;
      for (let i = 0; i < 60; i++) step(w, idle);
      expect([fate, count()]).toEqual([fate, 1]);
      retry(w);
      for (let i = 0; i < 60; i++) step(w, idle);
      expect([fate, 'otra vez', count()]).toEqual([fate, 'otra vez', 1]);
    }
  });

  it('empezar por en medio no inventa nada', () => {
    for (const c of [veteranCampaign(), kingCampaign()]) {
      expect(c.log[0]).toContain('Empiezas con un pasado ya vivido');
      expect(c.chronicle).toHaveLength(Object.keys(c.done).length);
      expect(c.deeds).toEqual([]);
      expect(reload(c)).toEqual(c);
    }
    expect(echoesAt(veteranCampaign(), 'aldea')).toEqual([]);
  });
});

describe('equipo con ventajas y desventajas', () => {
  it('de cada sitio se lleva una prenda, y se puede cambiar', () => {
    let c: Campaign = { ...newCampaign(), gear: ['jubon', 'cota', 'capa', 'piel', 'brazales', 'paves'] };
    expect(wornBy(c)).toEqual(['cota', 'piel', 'paves']);
    c = reload(buy(buy(c, 'wear:jubon'), 'wear:capa'));
    expect(wornBy(c)).toEqual(['jubon', 'capa', 'paves']);
    c = reload(buy(c, 'wear:paves'));
    expect(wornBy(c)).toEqual(['jubon', 'capa']);
    expect(refusal(c, 'wear:coraza')).toBe('No la tienes');
  });

  it('ninguna prenda ni arma gana en todo', () => {
    const c = { ...newCampaign(), gear: [] as GearId[] };
    for (const [a, b] of [['jubon', 'cota'], ['cota', 'coraza'], ['capa', 'piel'], ['brazales', 'paves'], ['piel', 'estandarte']] as const) {
      const fx = fitting({ ...c, gear: [a] }, b);
      expect([a, b, fx.some((x) => x.good), fx.some((x) => !x.good)]).toEqual([a, b, true, true]);
    }
    const ids = Object.keys(WEAPONS) as WeaponId[];
    for (const a of ids) for (const b of ids) if (a !== b) expect([a, b, versus(a, b).some((x) => !x.good) && versus(a, b).some((x) => x.good)]).toEqual([a, b, true]);
  });

  it('lo pesado cansa al rodar y frena; en la alcoba no se lleva nada', () => {
    const c: Campaign = { ...kingCampaign(), gear: ['coraza', 'paves', 'estandarte'] };
    const s = setupRaid(c, 'shamar', null, 'dragones');
    expect([s.maxHp, s.dodgeCost > 1, s.pace < 1, s.shieldCost < 1, s.squadSize]).toEqual([120 + kitOf(c).hp, true, true, true, 4]);
    const bare = setupRaid(c, 'alcoba');
    expect([bare.maxHp, bare.dodgeCost, bare.pace, bare.blockCost]).toEqual([130, 1, 1, 1]);
    const walked = [s, { ...s, pace: 1 }].map((x) => {
      const w = createWorld(3, { ...DEFAULT_TUNING }, LEVELS.shamar, x);
      const from = w.hero.x;
      for (let i = 0; i < 30; i++) step(w, { x: 1, z: 0 } as never);
      return w.hero.x - from;
    });
    expect(walked[0]).toBeLessThan(walked[1]!);
  });

  it('una prenda repetida se vende', () => {
    const c = { ...kingCampaign(), gear: ['paves' as const], pending: 'shamu' as const };
    const o = OFFERS.shamu.find((x) => x.gear === 'paves')!;
    expect(verdict(c, o)[0]!.text).toContain(String(GOLD.spare));
    expect(take(c, o).gold).toBe(c.gold + GOLD.spare);
  });
});

describe('lo que se anuncia es lo que pasa', () => {
  it('subir los impuestos: oro ya, y el pueblo a la vista', () => {
    const c = kingCampaign();
    const said = foresee(c, 'tax');
    expect(said.some((x) => !x.good && x.text.startsWith('El pueblo'))).toBe(true);
    const after = reload(buy(c, 'tax'));
    expect([after.gold - c.gold, after.standing.pueblo.favor - c.standing.pueblo.favor]).toEqual([TAX, -2]);
    expect(refusal(after, 'levy')).toBe(refusal(after, 'tax'));
    expect(after.chronicle.at(-1)!.text).toBe('Hiciste pagar al pueblo.');
    const low = { ...c, standing: { ...c.standing, pueblo: { favor: -1, fear: 0 } } };
    const text = foresee(low, 'tax').map((x) => x.text).join(' ');
    expect(text).toContain('hombres menos');
    expect(text).toContain('Arqueros bosonios');
    expect(text).toContain('asesino');
    expect(menAt(buy(low, 'tax'), 'shamar')).toBe(menAt(low, 'shamar') - MEN.crowd);
    expect(meaning(buy(low, 'tax'), 'pueblo')).toContain('hombres menos');
  });

  it('prever no cambia nada', () => {
    const c = kingCampaign();
    const was = JSON.stringify(c);
    for (const g of ['tax', 'levy', 'bribe:nobles', 'bribe:pueblo'] as const) foresee(c, g);
    expect(JSON.stringify(c)).toBe(was);
  });

  it('cobrar y devolver no da oro, esté el favor donde esté', () => {
    for (let favor = -6; favor <= 6; favor++) {
      for (const [take_, give, f] of [['tax', 'bribe:pueblo', 'pueblo'], ['levy', 'bribe:nobles', 'nobles']] as const) {
        const c = { ...kingCampaign(), gold: 500, standing: { ...kingCampaign().standing, [f]: { favor, fear: 0 } } };
        const back = buy(buy(c, take_), give);
        if (back.standing[f].favor >= favor) expect([favor, f, back.gold <= 500]).toEqual([favor, f, true]);
      }
    }
  });

  it('un soborno cuesta más cuanto peor te quieren', () => {
    const c = newCampaign();
    const at = (favor: number): number => price({ ...c, standing: { ...c.standing, guardia: { favor, fear: 0 } } }, 'bribe:guardia');
    expect(at(-5)).toBeGreaterThan(at(-3));
    expect(at(-1)).toBe(PRICES.bribe + PRICES.bribeStep);
  });
});

describe('oro, riesgo y repetir', () => {
  it('volver paga cada vez menos y no compra amigos', () => {
    let c = newCampaign();
    const paid = Array.from({ length: 5 }, () => {
      const r = settle(c, won('callejon', 'spared', { robbed: 3, spared: 2 }));
      c = reload({ ...r.campaign, pending: null });
      return r.pay.reduce((a, p) => a + p.gold, 0);
    });
    for (let i = 1; i < paid.length; i++) expect(paid[i]).toBeLessThanOrEqual(paid[i - 1]!);
    expect(paid[4]).toBeLessThan(paid[0]! * 0.15);
    const once = settle(newCampaign(), won('callejon', 'spared', { spared: 2 })).campaign;
    expect(c.standing.guardia.favor).toBeLessThanOrEqual(once.standing.guardia.favor);
  });

  it('la bolsa enterrada vuelve, salvo que quien la guarda vaya a por ti', () => {
    const done = { callejon: 'spared', caravana: 'spared', mazmorras: 'killed', torre: 'killed' } as const;
    const rich = reload(buy({ ...newCampaign(), gold: 100, done }, 'bury'));
    expect([rich.gold, rich.buried, refusal(rich, 'bury')]).toEqual([100 - BURY.cost, true, 'Ya tienes una enterrada']);
    const kept = nextStage(rich);
    expect([kept.gold, kept.buried, kept.log[0]!.includes('seguía')]).toEqual([rich.gold + BURY.worth, false, true]);
    const angry = { ...rich, standing: { ...rich.standing, [keeperOf(rich)]: { favor: -4, fear: 0 } } };
    expect(foresee({ ...angry, buried: false }, 'bury')[0]!.text).toContain('se la quedarán');
    expect(nextStage(angry).gold).toBe(rich.gold);
  });

  it('la apuesta del foso: sin caer se cobra; cayendo o huyendo se pierde', () => {
    const c = reload(buy({ ...veteranCampaign(), gold: 100 }, 'bet'));
    expect([c.gold, c.bet]).toEqual([100 - BET.cost, true]);
    const gold = (deaths: number): number => settle(c, won('foso', 'spared', { deaths })).pay.reduce((a, p) => a + p.gold, 0);
    expect(gold(0) - gold(1)).toBe(BET.worth);
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.foso, setupRaid(c, 'foso'));
    expect(flee(c, w).bet).toBe(false);
  });
});

describe('aliados y tropas', () => {
  it('los que caen faltan, vuelven poco a poco o pagando, y nunca te dejan solo', () => {
    const c = settle(kingCampaign(), won('shamar', 'killed', { lost: 6, troop: 'bosonios' })).campaign;
    const base = menAt({ ...c, fallen: {} }, 'shamu', 'bosonios');
    expect(reload(c).fallen.bosonios).toBe(6);
    expect(menAt(c, 'shamu', 'bosonios')).toBe(Math.max(MEN.floor, base - 6));
    expect(menAt(c, 'shamu', 'cimmerios')).toBe(menAt({ ...c, fallen: {} }, 'shamu', 'cimmerios'));
    const later = settle(c, won('shamar', 'killed', { lost: 0, troop: 'dragones' })).campaign;
    expect(later.fallen.bosonios).toBe(6 - MEN.heal);
    const paid = buy({ ...c, gold: 200 }, 'recruit:bosonios');
    expect([paid.gold, menAt(paid, 'shamu', 'bosonios')]).toEqual([200 - 6 * MEN.recruit.bosonios, menAt({ ...paid, fallen: {} }, 'shamu', 'bosonios')]);
  });

  it('un compañero que cae descansa una incursión; el Veterano, no', () => {
    const c: Campaign = { ...veteranCampaign(), gold: 200 };
    const fell = reload(settle(buy(c, 'hire:capitan'), won('aldea', 'spared', { felled: true })).campaign);
    expect(fell.resting).toBe('capitan');
    expect(refusal(fell, 'hire:capitan')).toContain('Se cura');
    expect(refusal(fell, 'hire:veterano')).toBeNull();
    expect(settle(fell, won('puente', 'spared')).campaign.resting).toBeNull();
    expect(settle(buy(c, 'hire:veterano'), won('aldea', 'spared', { felled: true })).campaign.resting).toBeNull();
  });

  it('cada tropa pide una orden distinta: vida, golpe y cuántos', () => {
    const s = TROOP_IDS.map((t) => setupRaid(kingCampaign(), 'shamar', null, t));
    expect(new Set(s.map((x) => x.squad)).size).toBe(3);
  });
});

describe('partidas de antes', () => {
  it('una sin nada de esto se abre, conserva lo hecho y gana su crónica', () => {
    const full = kingCampaign();
    const old = JSON.parse(JSON.stringify(full)) as Record<string, unknown>;
    for (const k of ['wearing', 'visits', 'crossed', 'resting', 'fallen', 'buried', 'bet', 'deeds', 'chronicle']) delete old[k];
    const c = sanitizeCampaign(old)!;
    expect(c.chronicle).toEqual(full.chronicle);
    expect(c.visits).toEqual(full.visits);
    expect([c.gold, c.done, c.standing, c.gear]).toEqual([full.gold, full.done, full.standing, full.gear]);
    expect(wornBy(c)).toEqual(wornBy(full));
  });

  it('lo que no se entiende se descarta sin romper nada', () => {
    const raw = { ...JSON.parse(JSON.stringify(kingCampaign())), wearing: { cuerpo: 'capa', brazo: 7 }, fallen: { dragones: 'x', nadie: 3 }, chronicle: [null, { stage: 'rey', kind: 'nada', text: 'x' }, { stage: 'rey', kind: 'victoria', text: 'Sí' }], visits: { callejon: -4 }, deeds: ['x', 'presos'] };
    const c = sanitizeCampaign(raw)!;
    expect([c.wearing, c.fallen, c.chronicle, c.visits.callejon, c.deeds]).toEqual([{}, { dragones: 0 }, [{ stage: 'rey', kind: 'victoria', text: 'Sí' }], 1, ['presos']]);
    expect(attitudes(c, 'pueblo')).toEqual(attitudes(kingCampaign(), 'pueblo'));
  });

  it('huir guarda las bajas, y salir y volver no las borra', () => {
    const c = kingCampaign();
    const w = createWorld(1, { ...DEFAULT_TUNING }, LEVELS.shamar, setupRaid(c, 'shamar', null, 'cimmerios'));
    w.stats.lost = 3;
    expect(reload(flee(c, w)).fallen.cimmerios).toBe(3);
    expect(outcomeOf(w).troop).toBe('cimmerios');
  });
});
