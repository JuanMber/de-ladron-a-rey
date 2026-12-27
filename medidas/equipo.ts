import { GEAR, setupRaid, TROOP_IDS, type GearId } from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, ITEMS, WEAPONS, type Tuning } from '../src/sim/tuning';
import type { ItemId, Setup, WeaponId, World } from '../src/sim/types';
import { createWorld } from '../src/sim/world';
import { input } from '../test/helpers';
import { masher, reader, roller, type Bot } from '../test/bots';
import { BOTS, startFor, watch, type Row, type Run } from './vidas';

const pick = (only?: string): LevelId[] => (Object.keys(LEVELS) as LevelId[]).filter((id) => !only || only.split(',').includes(id));
const round = (x: number): number => Math.round(x * 100) / 100;

/** Media de `n` partidas iguales salvo la semilla. */
function mean(n: number, seed: number, make: (s: number) => World, bot: () => Bot, most: number): Row {
  const runs: Run[] = [];
  for (let k = seed; k < seed + n; k++) runs.push(watch(make(k * 77), bot(), most));
  const ok = runs.filter((r) => r.finished);
  const hurt = runs.map((r) => r.fights.reduce((s, f) => s + f.hurt, 0));
  return {
    n, gana: round(ok.length / n), caidas: round(runs.reduce((s, r) => s + r.falls, 0) / n), seg: Math.round(ok.reduce((s, r) => s + r.seconds, 0) / Math.max(1, ok.length)),
    bajas: round(runs.reduce((s, r) => s + r.w.stats.lost, 0) / n), dano: Math.round(hurt.reduce((s, x) => s + x, 0) / n), usos: Math.round(runs.reduce((s, r) => s + (Number.isFinite(r.w.setup.uses) ? Math.max(0, r.w.setup.uses - r.w.uses) : 0), 0) / n),
  };
}
const world = (id: LevelId, s: number, over: Partial<Setup>, troop: (typeof TROOP_IDS)[number] = 'dragones', tuning: Partial<Tuning> = {}): World =>
  createWorld(s, { ...DEFAULT_TUNING, ...tuning }, LEVELS[id], { ...setupRaid(startFor(id), id, null, troop), ...over });

/** Armas y prendas: la misma incursión cambiando una sola cosa. */
export function gearTable(who: string, n: number, seed: number, only?: string): Row[] {
  const ids = pick(only);
  const out: Row[] = [];
  for (const id of ids) {
    for (const arma of Object.keys(WEAPONS) as WeaponId[]) out.push({ id, arma, ...mean(n, seed, (s) => world(id, s, { weapon: arma, uses: WEAPONS[arma].uses }), () => BOTS[who]!(id), 10) });
    for (const g of [null, ...Object.keys(GEAR)] as (GearId | null)[]) {
      const base = { ...startFor(id), gear: g ? [g] : [], wearing: {} };
      out.push({ id, prenda: g ?? 'nada', ...mean(n, seed, (s) => createWorld(s, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(base, id)), () => BOTS[who]!(id), 10) });
    }
  }
  return out;
}

/** Quien solo sabe hacer una cosa. Si alguna gana sola en todas partes, es un abuso. */
const near = (w: World, far: number): boolean => w.foes.some((f) => f.mood !== 'surrender' && f.state !== 'dead' && f.state !== 'gone' && f.state !== 'down' && Math.abs(f.x - w.hero.x) < far && Math.abs(f.z - w.hero.z) < 40);
const over = (extra: (w: World) => ReturnType<typeof input> | null, by: Bot): Bot => (w) => (w.phase === 'fight' && extra(w)) || by(w);
const TRICKS: Readonly<Record<string, () => Bot>> = {
  ligero: () => masher,
  'voltereta y corte': () => roller('light'),
  'voltereta y salto': () => roller('heavy'),
  'solo pesado': () => over((w) => (near(w, 120) ? input({ heavy: w.frame % 6 === 0 }) : null), masher),
  // Quien se defiende bien y ya no usa el ligero para nada.
  'lector, solo pesado': () => (w) => { const did = reader(w); return did.light ? { ...did, light: false, heavy: true } : did; },
  lector: () => reader,
  'agarrar y lanzar': () => over((w) => (near(w, 80) ? input({ grab: w.frame % 6 === 0 }) : null), masher),
  'escudazo': () => over((w) => (near(w, 100) ? input({ block: true, light: w.frame % 12 === 0 }) : null), masher),
  'molinete': () => over((w) => (near(w, 110) && w.hero.stamina > 50 ? input({ block: true, heavy: w.frame % 6 === 0 }) : null), masher),
  'cubrirse siempre': () => over((w) => (near(w, 170) ? input({ block: w.frame % 90 > 24, light: w.frame % 90 === 4 || w.frame % 90 === 18 }) : null), masher),
};
export function trickTable(n: number, seed: number, only: string | undefined, tricks: string, tuning: Partial<Tuning>): Row[] {
  const ids = pick(only);
  const out: Row[] = [];
  for (const id of ids) for (const [truco, make] of Object.entries(TRICKS).filter(([name]) => !tricks || tricks.split('/').includes(name))) out.push({ id, truco, ...mean(n, seed, (s) => world(id, s, {}, 'dragones', tuning), make, 6) });
  return out;
}

export function itemTable(who: string, n: number, seed: number, only?: string): Row[] {
  const ids = pick(only);
  const out: Row[] = [];
  // Objetos: uno en la bolsa, gastado en la última pelea en cuanto hay gente cerca.
  for (const id of ids) for (const cosa of [null, ...Object.keys(ITEMS)] as (ItemId | null)[]) {
    const by = (): Bot => over((w) => (cosa && w.bag.length > 0 && w.encounter >= w.level.encounters.length - 1 && near(w, 260) ? input({ item: w.frame % 20 === 0 }) : null), BOTS[who]!(id));
    out.push({ id, objeto: cosa ?? 'nada', ...mean(n, seed, (s) => world(id, s, { bag: cosa ? [cosa] : [], finds: false }), by, 6) });
  }
  for (const id of ids) for (const vino of [0, 2, 5]) out.push({ id, vino, ...mean(n, seed, (s) => world(id, s, { wine: vino }), () => BOTS[who]!(id), 6) });
  return out;
}

export function troopTable(who: string, n: number, seed: number, only?: string): Row[] {
  const out: Row[] = [];
  for (const id of pick(only).filter((x) => ['alcoba', 'shamar', 'shamu', 'trono'].includes(x))) for (const tropa of TROOP_IDS) for (const orden of ['follow', 'charge', 'hold'] as const) {
    const bot = (): Bot => { const by = BOTS[who]!(id); return (w) => { w.order = orden; return by(w); }; };
    out.push({ id, tropa, orden, ...mean(n, seed, (s) => world(id, s, {}, tropa), bot, 10) });
  }
  return out;
}
