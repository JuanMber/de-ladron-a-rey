import { describe, expect, it } from 'vitest';
import {
  bidsAt, buy, COMPANION_IDS, kingCampaign, declines, flee, isOpen, MAX_WINE, newCampaign, nextStage, nodeOf, nodesOf, OFFERS, outcomeOf, ranksAt, refusal,
  price, sanitizeCampaign, settle, setupRaid, stageCleared, startOf, take, TAX, TROOP_IDS, veteranCampaign, type Campaign, type Good, type Outcome, type Realm, type TroopId,
} from '../src/campaign/campaign';
import { ending, opening, saga } from '../src/campaign/saga';
import { goalsOf } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { canSpare, createWorld } from '../src/sim/world';
import { bridger, dutiful, ghost, play, reader, type Bot } from './bots';
import { input } from './helpers';

/**
 * Vidas enteras, de la primera noche en Zamora al último capítulo: las doce incursiones seguidas, comprando, cansando el
 * equipo, huyendo a veces, y guardando y abriendo la partida a cada paso. Si algo dejara a alguien sin salida, se ve aquí.
 */
interface Life { name: string; seed: number; bot: (id: LevelId) => Bot; spare: boolean; troops: readonly TroopId[]; realm: (all: readonly Realm[]) => Realm | null; pick: number; flees: boolean; goods: readonly Good[] }
const heeds = (id: LevelId): Bot => (id === 'puente' ? dutiful(bridger) : dutiful(reader));
const LIVES: readonly Life[] = [
  { name: 'la espada', seed: 3, bot: () => reader, spare: false, troops: ['dragones'], realm: () => null, pick: 0, flees: false, goods: ['wine', 'repair'] },
  { name: 'la sombra', seed: 11, bot: () => ghost, spare: true, troops: ['bosonios'], realm: (a) => a[0] ?? null, pick: 1, flees: false, goods: ['wine', 'item:loto', 'item:veneno', 'bury'] },
  { name: 'quien cumple', seed: 7, bot: heeds, spare: true, troops: TROOP_IDS, realm: (a) => a[1] ?? null, pick: 2, flees: true, goods: ['repair', 'wine', 'levy', 'tax', 'hire:veterano', 'hire:capitan', 'hire:tuerto', 'hire:loba'] },
  { name: 'quien manda', seed: 23, bot: heeds, spare: false, troops: ['cimmerios', 'dragones'], realm: (a) => a[0] ?? null, pick: 0, flees: true, goods: ['tax', 'repair', 'wine', 'bribe:guardia', 'bet', 'hire:gladiador', 'hire:prospero', 'item:fuego'] },
];
/** Guardar y abrir no cambia nada; el orden de lo hecho da igual. */
const sorted = (c: Campaign): Campaign => ({ ...c, deeds: [...c.deeds].sort(), sworn: [...c.sworn].sort(), gear: [...c.gear].sort() });
const reload = (c: Campaign): Campaign => { const back = sanitizeCampaign(JSON.parse(JSON.stringify(c)))!; expect(sorted(back)).toEqual(sorted(c)); return back; };

describe('vidas enteras', () => {
  for (const l of LIVES) {
    it(`${l.name}: las doce, sin callejón sin salida`, () => {
      let c = newCampaign();
      let seed = l.seed;
      let fled = false;
      for (;;) {
        expect(opening(c).length).toBeGreaterThan(1);
        for (let raids = 0; raids < 4; raids++) {
          const { id } = nodesOf(c).find((n) => c.done[n.id] === undefined && isOpen(c, n.id))!;
          for (const good of l.goods) {
            const had = c;
            c = buy(c, good);
            if (refusal(had, good)) expect(c).toBe(had); else expect(c.gold, good).toBeGreaterThanOrEqual(0);
          }
          c = reload(c);
          const troop = l.troops.find((t) => !declines(c, t) && ranksAt(c, id, t).up > 0) ?? 'dragones';
          const realm = l.realm(bidsAt(c, id).map((b) => b.realm));
          const enter = () => createWorld(seed++, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(c, id, realm, troop), startOf(c, id));
          let w = enter();
          // A media incursión se huye una vez por etapa, y se retoma donde estaba.
          if (l.flees && !fled && LEVELS[id].encounters.length > 3) {
            fled = true;
            const by = l.bot(id);
            play(w, (v) => (v.encounter >= 2 ? input() : by(v)), 3, 60 * 200);
            if (w.phase !== 'end') { const gold = c.gold; c = reload(flee(c, w)); expect(c.gold).toBeGreaterThanOrEqual(gold); expect(c.done[id]).toBeUndefined(); w = enter(); }
          }
          const by = l.bot(id);
          const r = play(w, (v) => (v.phase === 'choice' ? input(l.spare && canSpare(v) ? { block: v.phaseT % 60 === 50 } : { grab: v.phaseT % 60 === 50 }) : by(v)), 14);
          expect(r.finished, `${l.name}: ${id}, pelea ${r.furthest}`).toBe(true);
          const goals = goalsOf(w);
          for (const g of goals) expect(['done', 'lost'], `${id}: ${g.id}`).toContain(g.state);
          const gold = c.gold;
          const report = settle(c, outcomeOf(w));
          c = reload(report.campaign);
          expect(c.gold - gold).toBe(report.pay.reduce((sum, p) => sum + p.gold, 0));
          expect(c.gold - gold, 'recompensa sin medida').toBeLessThan(nodeOf(id).gold * 4 + 250);
          expect(c.wine).toBeLessThanOrEqual(MAX_WINE);
          expect(report.chosen.length).toBeGreaterThan(0);
          if (c.pending) { c = reload(take(c, OFFERS[id][l.pick % OFFERS[id].length]!)); expect(c.pending).toBeNull(); }
        }
        expect(stageCleared(c)).toBe(true);
        if (c.stage === 'rey') break;
        c = reload(nextStage(c));
        fled = false;
      }
      expect(Object.keys(c.done)).toHaveLength(12);
      expect(saga(c).every((s) => s.lived)).toBe(true);
      expect(ending(c)).toHaveLength(5);
    }, 120000);
  }

  it('repetir una incursión paga cada vez menos y no vuelve a dar botín a elegir', () => {
    for (const start of [newCampaign(), veteranCampaign(), kingCampaign()]) {
      for (const { id } of nodesOf(start)) {
        const o: Outcome = { level: id, ending: 'spared', finished: 0, spared: 4, robbed: 3, weapon: 'sword', uses: 0, wine: 2, against: 'corona', realm: 'clanes', purse: 0 };
        let c = settle(start, o).campaign;
        if (c.pending) c = take(c, OFFERS[id][0]!);
        const pays = Array.from({ length: 6 }, () => { const r = settle(c, o); c = r.campaign; expect(c.pending).toBeNull(); return r.pay.reduce((sum, p) => sum + p.gold, 0); });
        for (let i = 1; i < pays.length; i++) expect(pays[i], `${id}: ${pays}`).toBeLessThanOrEqual(pays[i - 1]!);
        expect(pays.at(-1), `${id}: ${pays}`).toBeLessThan(nodeOf(id).gold);
      }
    }
  });

  it('cambiar de acompañante devuelve justo lo pagado, aunque entre medias compres otras cosas', () => {
    for (const start of [newCampaign(), veteranCampaign(), kingCampaign()]) {
      let c: Campaign = { ...start, gold: 500 };
      const hires = COMPANION_IDS.map((id): Good => `hire:${id}`);
      let spent = 0;
      for (const good of [...hires, 'tax', 'bribe:pueblo', 'wine', ...hires, ...hires] as Good[]) {
        if (refusal(c, good)) continue;
        if (!good.startsWith('hire:')) spent += price(c, good) - (good === 'tax' ? TAX : 0);
        c = buy(c, good);
        const paid = c.companion ? price(c, `hire:${c.companion}`) : 0;
        expect(c.gold, good).toBe(500 - spent - paid);
      }
    }
  });
});
