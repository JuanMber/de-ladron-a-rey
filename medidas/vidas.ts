import {
  bidsAt, buy, declines, isOpen, kingCampaign, newCampaign, nextStage, nodesOf, OFFERS, outcomeOf, ranksAt, refusal, settle, setupRaid, take, TROOP_IDS, veteranCampaign, type Campaign, type Good,
} from '../src/campaign/campaign';
import { goalsOf } from '../src/sim/goals';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, type Tuning } from '../src/sim/tuning';
import type { World } from '../src/sim/types';
import { createWorld, retry, step } from '../src/sim/world';
import { bridger, dutiful, masher, reader, type Bot } from '../test/bots';
import { newcomer } from './novato';

export type Row = Record<string, unknown>;

/** `novato`: mira cada 0,4 s y no vigila su aliento. `lento`: cada 0,6 s. `lector`: reacciona en 0,23 s. `machacon`: un solo botón. */
export const BOTS: Readonly<Record<string, (id: LevelId) => Bot>> = {
  novato: () => dutiful(newcomer(24)),
  lento: () => dutiful(newcomer(36, 3)),
  lector: (id) => dutiful(id === 'puente' ? bridger : reader),
  machacon: () => masher,
  directo: () => newcomer(24),
  atento: () => newcomer(16, 8),
};

interface Fight { falls: number; frames: number; hurt: number; wine: number }
export interface Run { finished: boolean; falls: number; seconds: number; fights: Fight[]; killers: string[]; damage: Record<string, number>; w: World }

/** Juega hasta el final o hasta caer `most` veces, apuntando por pelea. */
export function watch(w: World, bot: Bot, most: number, frames = 60 * 60 * 10): Run {
  const fights = w.level.encounters.map((): Fight => ({ falls: 0, frames: 0, hurt: 0, wine: 0 }));
  const killers: string[] = [];
  const damage: Record<string, number> = {};
  let last = '';
  for (let i = 0; i < frames && w.phase !== 'end'; i++) {
    const at = fights[w.encounter]!;
    if (w.phase === 'dead') {
      killers.push(`${w.encounter}:${last}`);
      at.falls++;
      if (w.stats.deaths >= most) break;
      retry(w);
      continue;
    }
    if (w.phase === 'fight' || w.phase === 'prowl') at.frames++;
    const wine = w.wine;
    step(w, bot(w));
    if (w.wine < wine) at.wine++;
    for (const e of w.events) if (e.type === 'hit' && e.id === w.hero.id) {
      const from = e.from === undefined ? undefined : w.foes.find((f) => f.id === e.from);
      last = `${e.by ?? 'suelo'}/${from?.attack ?? e.how ?? '?'}`;
      at.hurt += e.damage;
      damage[last] = (damage[last] ?? 0) + e.damage;
    }
  }
  return { finished: w.phase === 'end', falls: w.stats.deaths, seconds: w.stats.frames / 60, fights, killers, damage, w };
}

export const row = (r: Run, extra: Row): Row => ({
  ...extra, fin: r.finished, caidas: r.falls, seg: Math.round(r.seconds), peleas: r.fights.map((f) => [f.falls, Math.round(f.frames / 60), Math.round(f.hurt), f.wine]),
  por: r.killers, dano: Object.fromEntries(Object.entries(r.damage).map(([k, v]) => [k, Math.round(v)])), metas: goalsOf(r.w).map((g) => `${g.id}:${g.state}`),
});

const WANTS: readonly Good[] = ['wine', 'repair', 'wine', 'wine'];
/** Vidas enteras: compra vino y arregla el arma, elige botín al azar y sigue. Si una incursión no sale en 25 caídas, se da por ganada para poder medir la siguiente. */
export function lives(who: string, n: number, seed: number, tuning: Partial<Tuning> = {}): Row[] {
  const out: Row[] = [];
  for (let k = seed; k < seed + n; k++) {
    let c: Campaign = newCampaign();
    let s = k * 1000;
    let at = 0;
    for (;;) {
      for (let raid = 0; raid < 4; raid++, at++) {
        const { id } = nodesOf(c).find((x) => c.done[x.id] === undefined && isOpen(c, x.id))!;
        for (const g of WANTS) if (!refusal(c, g)) c = buy(c, g);
        const troop = TROOP_IDS.filter((t) => !declines(c, t) && ranksAt(c, id, t).up > 0)[(k + at) % 3] ?? 'dragones';
        const bids = bidsAt(c, id).filter((b) => !b.refused);
        const w = createWorld(s++, { ...DEFAULT_TUNING, ...tuning }, LEVELS[id], setupRaid(c, id, bids[k % 2]?.realm ?? null, troop));
        const r = watch(w, BOTS[who]!(id), 25);
        out.push(row(r, { vida: k, id, arma: w.setup.weapon, hp: w.setup.maxHp, tropa: c.stage === 'rey' ? troop : null, oro: c.gold }));
        if (!r.finished) { w.phase = 'end'; w.ending = 'killed'; }
        const report = settle(c, outcomeOf(w));
        out.at(-1)!['paga'] = report.pay.reduce((sum, p) => sum + p.gold, 0);
        c = report.campaign;
        if (c.pending) c = take(c, OFFERS[id][(k + at) % OFFERS[id].length]!);
      }
      if (c.stage === 'rey') break;
      c = nextStage(c);
    }
  }
  return out;
}

/** Cada incursión con el equipo del que empieza en esa etapa: compara niveles sin arrastrar suerte ni compras. */
export function battles(who: string, n: number, seed: number, only?: string, tuning: Partial<Tuning> = {}): Row[] {
  const out: Row[] = [];
  for (const id of (Object.keys(LEVELS) as LevelId[]).filter((x) => !only || only.split(',').includes(x))) for (let k = seed; k < seed + n; k++) {
    const w = createWorld(k * 99, { ...DEFAULT_TUNING, ...tuning }, LEVELS[id], setupRaid(startFor(id), id));
    out.push(row(watch(w, BOTS[who]!(id), 25), { id, vida: k }));
  }
  return out;
}

/** El equipo con el que se puede empezar cada etapa desde el mapa. */
export const startFor = (id: LevelId): Campaign => [newCampaign(), veteranCampaign(), kingCampaign()].find((c) => nodesOf(c).some((x) => x.id === id))!;
