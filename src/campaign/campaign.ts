import { DEFAULT_SETUP, WEAPONS } from '../sim/tuning';
import type { LevelId } from '../sim/levels';
import type { Setup, WeaponId, World } from '../sim/types';
import { sparedCount } from '../sim/world';

/** Reglas del mapa: qué queda de cada incursión y qué cambia en la siguiente. Sin pantalla ni azar. */

export type FactionId = 'guardia' | 'cuervos';
export type Fate = 'killed' | 'spared';
export type Attitude = 'temen' | 'precio' | 'contratan' | 'indiferentes';
export type GearId = 'jubon' | 'capa' | 'brazales';

export interface Standing { favor: number; fear: number }

export interface Campaign {
  version: 1;
  gold: number;
  wine: number;
  weapon: WeaponId;
  /** Golpes que le quedan al arma; `null` si no se gasta. */
  uses: number | null;
  gear: GearId[];
  standing: Record<FactionId, Standing>;
  /** Incursiones terminadas y qué fue de su jefe la primera vez. */
  done: Partial<Record<LevelId, Fate>>;
  raids: number;
  /** Incursión terminada cuyo botín falta por elegir. */
  pending: LevelId | null;
  /** Lo que el mapa recuerda, de lo último a lo primero. */
  log: string[];
}

export const FACTIONS: Readonly<Record<FactionId, { name: string; theirs: string }>> = {
  guardia: { name: 'La Guardia', theirs: 'la Guardia' },
  cuervos: { name: 'Los Cuervos', theirs: 'los Cuervos' },
};
export const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];

export const GEAR: Readonly<Record<GearId, { name: string; hint: string }>> = {
  jubon: { name: 'Jubón de cuero', hint: '25 más de vida.' },
  capa: { name: 'Capa gris', hint: 'Los centinelas tardan más en verte.' },
  brazales: { name: 'Brazales de bronce', hint: 'Bloquear cansa un tercio menos.' },
};

export interface NodeInfo {
  id: LevelId;
  name: string;
  what: string;
  /** 1 a 4. */
  risk: number;
  gold: number;
  owner: FactionId | null;
  boss: string;
  /** Sitio en el mapa, de 0 a 1. */
  at: readonly [number, number];
}

export const RISK = ['', 'Bajo', 'Medio', 'Alto', 'Mortal'] as const;

export const NODES: readonly NodeInfo[] = [
  { id: 'callejon', name: 'El callejón de la torre', what: 'Cinco patrullas entre tú y la bolsa del capitán.', risk: 2, gold: 40, owner: 'guardia', boss: 'Capitán de la guardia', at: [0.34, 0.60] },
  { id: 'caravana', name: 'La caravana', what: 'Los Cuervos duermen junto a lo que robaron ayer.', risk: 2, gold: 60, owner: 'cuervos', boss: 'El Tuerto', at: [0.14, 0.40] },
  { id: 'mazmorras', name: 'Las mazmorras', what: 'Te encierran bajo el templo. Hay que salir.', risk: 3, gold: 50, owner: null, boss: 'Sacerdote serpiente', at: [0.24, 0.84] },
  { id: 'torre', name: 'La torre', what: 'Arriba vive el hechicero. Su magia muere con él.', risk: 4, gold: 100, owner: null, boss: 'El hechicero', at: [0.50, 0.30] },
];
export const nodeOf = (id: LevelId): NodeInfo => NODES.find((n) => n.id === id)!;

export const MAX_WINE = 5;
const TOWER_NEEDS = 2;
const LOOT_PER_ROBBERY = 8;
const CONTRACT = 30;
const MAX_LOG = 12;

export const newCampaign = (): Campaign => ({
  version: 1, gold: 20, wine: 2, weapon: 'sword', uses: null, gear: [],
  standing: { guardia: { favor: 0, fear: 0 }, cuervos: { favor: 0, fear: 0 } },
  done: {}, raids: 0, pending: null, log: [],
});

export function attitudes(c: Campaign, f: FactionId): Attitude[] {
  const { favor, fear } = c.standing[f];
  const out: Attitude[] = [];
  if (favor <= -3) out.push('precio');
  if (favor >= 3) out.push('contratan');
  if (fear >= 3) out.push('temen');
  return out.length ? out : ['indiferentes'];
}
const is = (c: Campaign, f: FactionId, a: Attitude): boolean => attitudes(c, f).includes(a);
export const hunted = (c: Campaign): boolean => FACTION_IDS.some((f) => is(c, f, 'precio'));

const beaten = (c: Campaign): number => NODES.filter((n) => n.id !== 'torre' && c.done[n.id]).length;
export const isOpen = (c: Campaign, id: LevelId): boolean => id !== 'torre' || beaten(c) >= TOWER_NEEDS;
export const stageCleared = (c: Campaign): boolean => c.done.torre !== undefined;

/** En las mazmorras te quitan lo que llevas, salvo que alguien te deba un favor. */
export const disarmed = (c: Campaign, id: LevelId): boolean => id === 'mazmorras' && c.done.callejon !== 'spared';

export function setupRaid(c: Campaign, id: LevelId): Setup {
  const lent = disarmed(c, id);
  const weapon = lent ? 'dagger' : c.weapon;
  return {
    ...DEFAULT_SETUP,
    weapon,
    uses: lent ? WEAPONS.dagger.uses : c.uses ?? Infinity,
    wine: lent ? 1 : c.wine,
    maxHp: c.gear.includes('jubon') ? 125 : 100,
    sight: c.gear.includes('capa') ? 0.65 : 1,
    blockCost: c.gear.includes('brazales') ? 0.65 : 1,
    guardMorale: (is(c, 'guardia', 'temen') ? 0.7 : 1) * (c.done.callejon === 'killed' ? 0.75 : 1),
    crowMorale: (is(c, 'cuervos', 'temen') ? 0.7 : 1) * (c.done.caravana === 'killed' ? 0.75 : 1),
    hunter: hunted(c),
    fewerFoes: (id === 'callejon' && c.done.caravana === 'spared') || (id === 'torre' && c.done.mazmorras === 'killed'),
    bossHp: id === 'torre' && c.done.mazmorras === 'spared' ? 0.75 : 1,
  };
}

export interface Change { text: string; good: boolean }

/** Lo que tus decisiones han cambiado en un nodo, para leerlo antes de entrar. */
export function changesAt(c: Campaign, id: LevelId): Change[] {
  const out: Change[] = [];
  const add = (when: boolean, text: string, good: boolean): void => { if (when) out.push({ text, good }); };
  const owner = nodeOf(id).owner;
  if (id === 'callejon') {
    add(c.done.caravana === 'spared', 'El Tuerto paga su deuda: sus Cuervos entretienen a parte de la guardia.', true);
    add(c.done.callejon === 'killed', 'Sin su capitán, la Guardia pelea con menos ganas.', true);
  }
  if (id === 'caravana') add(c.done.caravana === 'killed', 'Los Cuervos se han quedado sin jefe y sin ganas.', true);
  if (id === 'mazmorras') {
    add(c.done.callejon === 'spared', 'El capitán te debe una: un guardia te devuelve tus cosas.', true);
    add(disarmed(c, id), 'Te quitarán las armas. Solo escondes una daga.', false);
  }
  if (id === 'torre') {
    add(!isOpen(c, id), 'La puerta no cede. Termina dos incursiones para saber cómo entrar.', false);
    add(c.done.mazmorras === 'killed', 'Sin su sacerdote, se levantan menos muertos.', true);
    add(c.done.mazmorras === 'spared', 'El sacerdote te contó cómo cansar al hechicero.', true);
  }
  if (owner) add(is(c, owner, 'temen'), `Te temen: ${FACTIONS[owner].theirs} se quiebran antes.`, true);
  add(hunted(c), 'Un cazarrecompensas te sigue los pasos.', false);
  const payer = employer(c, id);
  if (payer) out.push({ text: `Contrato: ${FACTIONS[payer].theirs} pagan ${CONTRACT} de oro más por este golpe.`, good: true });
  return out;
}

/** Quien te contrata paga por golpear a otros, nunca a los suyos. */
export const employer = (c: Campaign, id: LevelId): FactionId | null =>
  FACTION_IDS.find((f) => f !== nodeOf(id).owner && is(c, f, 'contratan')) ?? null;

export interface Outcome {
  level: LevelId;
  ending: Fate;
  finished: number;
  spared: number;
  robbed: number;
  weapon: WeaponId;
  uses: number;
  wine: number;
}

export const outcomeOf = (w: World): Outcome => ({
  level: w.level.id, ending: w.ending ?? 'killed', finished: w.stats.finished, spared: sparedCount(w),
  robbed: w.stats.robbed, weapon: w.weapon, uses: w.uses, wine: w.wine,
});

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

function shift(c: Campaign, f: FactionId, favor: number, fear: number): void {
  const s = c.standing[f];
  s.favor = clamp(s.favor + favor, -6, 6);
  s.fear = clamp(s.fear + fear, 0, 6);
}

/** Lo gastado se gasta también si huyes: el arma se mella y el vino se bebe. */
function wearAndTear(c: Campaign, o: Pick<Outcome, 'level' | 'weapon' | 'uses' | 'wine'>): void {
  if (disarmed(c, o.level)) return;
  c.weapon = o.weapon;
  c.uses = o.weapon === 'sword' ? null : o.uses;
  c.wine = Math.min(c.wine, o.wine);
}

export function flee(before: Campaign, w: World): Campaign {
  const c = structuredClone(before);
  wearAndTear(c, outcomeOf(w));
  return c;
}

export interface Report {
  campaign: Campaign;
  first: boolean;
  pay: { label: string; gold: number }[];
  /** Frases que explican qué ha cambiado. */
  news: string[];
}

const FATES: Record<LevelId, Record<Fate, string>> = {
  callejon: {
    killed: 'La Guardia entierra a su capitán y jura encontrarte.',
    spared: 'El capitán vive y sabe a quién se lo debe.',
  },
  caravana: {
    killed: 'El Tuerto ya no ve nada. Los Cuervos se reparten el campamento a gritos.',
    spared: 'El Tuerto sigue vivo y paga sus deudas.',
  },
  mazmorras: {
    killed: 'El templo se queda sin sacerdote. Bajo tierra, los muertos vuelven a estar quietos.',
    spared: 'El sacerdote habla: el hechicero sangra como todos.',
  },
  torre: {
    killed: 'El hechicero ha muerto y su magia con él. Karsum duerme sin serpientes.',
    spared: 'El hechicero ha muerto y su magia con él. Karsum duerme sin serpientes.',
  },
};

export function settle(before: Campaign, o: Outcome): Report {
  const c = structuredClone(before);
  const node = nodeOf(o.level);
  const first = c.done[o.level] === undefined;
  const news: string[] = [];
  const was = Object.fromEntries(FACTION_IDS.map((f) => [f, attitudes(c, f)])) as Record<FactionId, Attitude[]>;

  const pay = [{ label: first ? 'Botín' : 'Botín de repaso', gold: first ? node.gold : Math.round(node.gold / 2) }];
  if (o.robbed) pay.push({ label: `Bolsas robadas (${o.robbed})`, gold: o.robbed * LOOT_PER_ROBBERY });
  const payer = employer(c, o.level);
  if (payer) pay.push({ label: `Contrato de ${FACTIONS[payer].theirs}`, gold: CONTRACT });
  for (const p of pay) c.gold += p.gold;

  wearAndTear(c, o);
  if (first) c.done[o.level] = o.ending;
  c.raids++;
  c.pending = first && OFFERS[o.level].length ? o.level : null;
  news.push(FATES[o.level][o.ending]);

  const cruelty = Math.min(2, Math.floor(o.finished / 3));
  if (node.owner) {
    const rival: FactionId = node.owner === 'guardia' ? 'cuervos' : 'guardia';
    shift(c, node.owner, -1, cruelty);
    shift(c, rival, 1, 0);
    if (o.ending === 'killed') shift(c, node.owner, -2, 2);
    else shift(c, node.owner, 3, 0);
    if (o.spared >= 2) {
      shift(c, node.owner, 1, 0);
      news.push(`${o.spared} de los suyos volvieron vivos a casa, y lo cuentan.`);
    } else if (cruelty > 0) news.push('En las esquinas se cuenta, en voz baja, cómo rematas.');
  } else {
    // Al culto lo odia todo el mundo.
    for (const f of FACTION_IDS) shift(c, f, 1, 0);
  }

  for (const f of FACTION_IDS) {
    const now = attitudes(c, f);
    const { name } = FACTIONS[f];
    if (now.includes('precio') && !was[f].includes('precio')) news.push(`${name}: hay precio a tu cabeza.`);
    if (!now.includes('precio') && was[f].includes('precio')) news.push(`${name}: retiran el precio a tu cabeza.`);
    if (now.includes('contratan') && !was[f].includes('contratan')) news.push(`${name}: ahora quieren contratarte.`);
    if (now.includes('temen') && !was[f].includes('temen')) news.push(`${name}: ahora te temen.`);
  }
  if (!isOpen(before, 'torre') && isOpen(c, 'torre')) news.push('Ya sabes cómo entrar en la torre.');
  c.log = [...news, ...c.log].slice(0, MAX_LOG);
  return { campaign: c, first, pay, news };
}

export interface Offer {
  id: string;
  kind: 'Arma' | 'Armadura' | 'Oro' | 'Vino' | 'Reputación';
  name: string;
  hint: string;
  weapon?: WeaponId;
  gear?: GearId;
  gold?: number;
  wine?: number;
  favor?: number;
}

const arms = (id: WeaponId): Offer => ({ id, kind: 'Arma', name: WEAPONS[id].name, hint: WEAPONS[id].hint, weapon: id });
const wear = (id: GearId): Offer => ({ id, kind: 'Armadura', name: GEAR[id].name, hint: GEAR[id].hint, gear: id });

/** Uno de tres, solo la primera vez que terminas cada nodo. */
export const OFFERS: Readonly<Record<LevelId, readonly Offer[]>> = {
  callejon: [arms('axe'), wear('jubon'), { id: 'cofre', kind: 'Oro', name: 'La paga de la guardia', hint: '50 de oro.', gold: 50 }],
  caravana: [arms('spear'), wear('capa'), { id: 'barril', kind: 'Vino', name: 'Un barril de vino', hint: '3 odres.', wine: 3 }],
  mazmorras: [arms('dagger'), wear('brazales'), { id: 'presos', kind: 'Reputación', name: 'Abrir las celdas', hint: 'Los presos hablarán bien de ti a los dos bandos.', favor: 1 }],
  torre: [],
};

export function take(before: Campaign, offer: Offer): Campaign {
  const c = structuredClone(before);
  c.pending = null;
  if (offer.weapon) { c.weapon = offer.weapon; c.uses = WEAPONS[offer.weapon].uses; }
  if (offer.gear && !c.gear.includes(offer.gear)) c.gear.push(offer.gear);
  c.gold += offer.gold ?? 0;
  c.wine = Math.min(MAX_WINE, c.wine + (offer.wine ?? 0));
  if (offer.favor) for (const f of FACTION_IDS) shift(c, f, offer.favor, 0);
  return c;
}

export type Good = 'wine' | 'repair' | `bribe:${FactionId}`;

/** El vino lo pasan los Cuervos; la forja trabaja para la Guardia. Cada uno cobra según te mire. */
const SELLER = { wine: 'cuervos', repair: 'guardia' } as const;
const BASE = { wine: 15, repair: 20 } as const;
const BRIBE = 40;

export function price(c: Campaign, good: Good): number {
  if (good !== 'wine' && good !== 'repair') return BRIBE;
  const f = SELLER[good];
  const k = is(c, f, 'precio') ? 1.6 : is(c, f, 'contratan') ? 0.7 : is(c, f, 'temen') ? 1.25 : 1;
  return Math.round(BASE[good] * k);
}

/** Por qué no se puede comprar algo, o `null` si se puede. */
export function refusal(c: Campaign, good: Good): string | null {
  if (good === 'wine' && c.wine >= MAX_WINE) return 'No te cabe más';
  if (good === 'repair') {
    if (c.weapon === 'sword') return 'Tu espada no se rompe';
    if ((c.uses ?? 0) >= WEAPONS[c.weapon].uses) return 'Está como nueva';
  }
  if (good.startsWith('bribe:') && c.standing[good.slice(6) as FactionId].favor >= 0) return 'No hace falta';
  return c.gold < price(c, good) ? 'No te llega el oro' : null;
}

export function buy(before: Campaign, good: Good): Campaign {
  if (refusal(before, good)) return before;
  const c = structuredClone(before);
  c.gold -= price(before, good);
  if (good === 'wine') c.wine++;
  else if (good === 'repair') c.uses = WEAPONS[c.weapon].uses;
  else shift(c, good.slice(6) as FactionId, 2, 0);
  return c;
}

const num = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(clamp(v, min, max)) : fallback;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});

/** Lo guardado puede venir roto o de otra versión: se queda lo que se entienda, o `null`. */
export function sanitizeCampaign(raw: unknown): Campaign | null {
  const r = rec(raw);
  if (r.version !== 1) return null;
  const base = newCampaign();
  const weapon = typeof r.weapon === 'string' && Object.hasOwn(WEAPONS, r.weapon) ? r.weapon as WeaponId : 'sword';
  const st = rec(r.standing);
  const standing = Object.fromEntries(FACTION_IDS.map((f) => {
    const s = rec(st[f]);
    return [f, { favor: num(s.favor, -6, 6, 0), fear: num(s.fear, 0, 6, 0) }];
  })) as Record<FactionId, Standing>;
  const done: Campaign['done'] = {};
  for (const n of NODES) {
    const v = rec(r.done)[n.id];
    if (v === 'killed' || v === 'spared') done[n.id] = v;
  }
  return {
    version: 1,
    gold: num(r.gold, 0, 9999, base.gold),
    wine: num(r.wine, 0, MAX_WINE, base.wine),
    weapon,
    uses: weapon === 'sword' ? null : num(r.uses, 1, WEAPONS[weapon].uses, WEAPONS[weapon].uses),
    gear: (Object.keys(GEAR) as GearId[]).filter((g) => Array.isArray(r.gear) && r.gear.includes(g)),
    standing, done,
    raids: num(r.raids, 0, 9999, 0),
    pending: NODES.find((n) => n.id === r.pending && done[n.id] && OFFERS[n.id].length)?.id ?? null,
    log: Array.isArray(r.log) ? r.log.filter((t): t is string => typeof t === 'string').map((t) => t.slice(0, 200)).slice(0, MAX_LOG) : [],
  };
}
