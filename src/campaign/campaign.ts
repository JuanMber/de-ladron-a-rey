import { DEFAULT_SETUP, WEAPONS, type Side } from '../sim/tuning';
import type { LevelId } from '../sim/levels';
import type { Kind, Setup, WeaponId, World } from '../sim/types';
import { sparedCount } from '../sim/world';

/** Reglas del mapa: qué queda de cada incursión y qué cambia en la siguiente. Sin pantalla ni azar. */

export type StageId = 'ladron' | 'mercenario';
export type FactionId = 'guardia' | 'cuervos' | 'corona' | 'clanes';
export type Realm = 'corona' | 'clanes';
export type CompanionId = 'veterano' | 'capitan' | 'tuerto' | 'loba' | 'gladiador';
export type Fate = 'killed' | 'spared';
export type Attitude = 'temen' | 'precio' | 'contratan' | 'indiferentes';
export type GearId = 'jubon' | 'capa' | 'brazales' | 'cota' | 'paves' | 'piel';

export interface Standing { favor: number; fear: number }

export interface Campaign {
  version: 1;
  stage: StageId;
  gold: number;
  wine: number;
  weapon: WeaponId;
  /** Golpes que le quedan al arma; `null` si no se gasta. */
  uses: number | null;
  gear: GearId[];
  /** Compañero contratado para la próxima incursión, y los que ya no cobran. */
  companion: CompanionId | null;
  sworn: CompanionId[];
  standing: Record<FactionId, Standing>;
  /** Incursiones terminadas y qué fue de su jefe la primera vez. */
  done: Partial<Record<LevelId, Fate>>;
  raids: number;
  /** Reino cuyo campeón cayó en el puente. */
  broken: Realm | null;
  /** Incursión terminada cuyo botín falta por elegir. */
  pending: LevelId | null;
  /** Lo que el mapa recuerda, de lo último a lo primero. */
  log: string[];
}

export const FACTIONS: Readonly<Record<FactionId, { name: string; theirs: string }>> = {
  guardia: { name: 'La Guardia', theirs: 'la Guardia' },
  cuervos: { name: 'Los Cuervos', theirs: 'los Cuervos' },
  corona: { name: 'Aquilonia', theirs: 'Aquilonia' },
  clanes: { name: 'Cimmeria', theirs: 'los clanes' },
};
const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];
const STAGE_FACTIONS: Readonly<Record<StageId, readonly [FactionId, FactionId]>> = { ladron: ['guardia', 'cuervos'], mercenario: ['corona', 'clanes'] };
/** Los dos bandos que cuentan en la etapa actual. */
export const factionsOf = (c: Campaign): readonly [FactionId, FactionId] => STAGE_FACTIONS[c.stage];
export const REALMS: readonly Realm[] = ['corona', 'clanes'];
const rivalOf = (f: FactionId): FactionId => ({ guardia: 'cuervos', cuervos: 'guardia', corona: 'clanes', clanes: 'corona' } as const)[f];

export const GEAR: Readonly<Record<GearId, { name: string; hint: string }>> = {
  jubon: { name: 'Jubón de cuero', hint: '25 más de vida.' },
  capa: { name: 'Capa gris', hint: 'Los centinelas tardan más en verte.' },
  brazales: { name: 'Brazales de bronce', hint: 'Bloquear cansa un tercio menos.' },
  cota: { name: 'Cota de malla', hint: '35 más de vida.' },
  paves: { name: 'Escudo grande', hint: 'Bloquear cansa un tercio menos. Se suma a los brazales.' },
  piel: { name: 'Piel de lobo', hint: 'Todos los enemigos se quiebran antes.' },
};

export interface NodeInfo {
  id: LevelId;
  stage: StageId;
  name: string;
  what: string;
  /** 1 a 4. */
  risk: number;
  gold: number;
  owner: FactionId | null;
  /** Quién manda ahí cuando no es uno de los dos bandos. */
  holder?: string;
  /** Los dos reinos pujan por ti. */
  bids?: boolean;
  /** Cierra la etapa: se abre tras terminar otras dos. */
  last?: boolean;
  boss: string;
  /** Sitio en el mapa, de 0 a 1. */
  at: readonly [number, number];
}

export const RISK = ['', 'Bajo', 'Medio', 'Alto', 'Mortal'] as const;

export const NODES: readonly NodeInfo[] = [
  { id: 'callejon', stage: 'ladron', name: 'El callejón de la torre', what: 'Cinco patrullas entre tú y la bolsa del capitán.', risk: 2, gold: 40, owner: 'guardia', boss: 'Capitán de la guardia', at: [0.34, 0.60] },
  { id: 'caravana', stage: 'ladron', name: 'La caravana', what: 'Los Cuervos duermen junto a lo que robaron ayer.', risk: 2, gold: 60, owner: 'cuervos', boss: 'El Tuerto', at: [0.14, 0.40] },
  { id: 'mazmorras', stage: 'ladron', name: 'Las mazmorras', what: 'Te encierran bajo el templo de Set. Hay que salir.', risk: 3, gold: 50, owner: null, holder: 'El culto de Set', boss: 'Sacerdote de Set', at: [0.24, 0.84] },
  { id: 'torre', stage: 'ladron', name: 'La Torre del Elefante', what: 'Arriba vive Yara. Su magia muere con él.', risk: 4, gold: 100, owner: null, holder: 'Yara, el sacerdote', last: true, boss: 'Yara', at: [0.48, 0.30] },
  { id: 'aldea', stage: 'mercenario', name: 'La aldea', what: 'La Compañía del Lobo viene a quemar el granero. No lo dejes arder.', risk: 2, gold: 50, owner: null, holder: 'La Compañía del Lobo', boss: 'Brenna la Loba', at: [0.12, 0.62] },
  { id: 'puente', stage: 'mercenario', name: 'El puente', what: 'Aquilonia quiere pasar y Cimmeria no la deja. Los clanes son tu gente. El oro no es de nadie.', risk: 3, gold: 40, owner: null, holder: 'Nadie, todavía', bids: true, boss: 'El campeón del otro bando', at: [0.35, 0.5] },
  { id: 'foso', stage: 'mercenario', name: 'El foso', what: 'Cuatro rondas en la arena. Nadie ha visto acabar la última.', risk: 3, gold: 70, owner: null, holder: 'Quien apuesta', boss: 'El simio gris', at: [0.30, 0.83] },
  { id: 'fortaleza', stage: 'mercenario', name: 'La fortaleza', what: 'El general Ulmar espera detrás de una puerta que nadie ha tirado.', risk: 4, gold: 100, owner: null, holder: 'La Compañía del Lobo', bids: true, last: true, boss: 'El general Ulmar', at: [0.47, 0.22] },
];
export const nodesOf = (c: Campaign): readonly NodeInfo[] => NODES.filter((n) => n.stage === c.stage);
export const nodeOf = (id: LevelId): NodeInfo => NODES.find((n) => n.id === id)!;

export const MAX_WINE = 5;
const LAST_NEEDS = 2;
const LOOT_PER_ROBBERY = 8;
const CONTRACT = 30;
const MAX_LOG = 12;

export const newCampaign = (): Campaign => ({
  version: 1, stage: 'ladron', gold: 20, wine: 2, weapon: 'sword', uses: null, gear: [], companion: null, sworn: [],
  standing: { guardia: { favor: 0, fear: 0 }, cuervos: { favor: 0, fear: 0 }, corona: { favor: 0, fear: 0 }, clanes: { favor: 0, fear: 0 } },
  done: {}, raids: 0, broken: null, pending: null, log: [],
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
export const hunted = (c: Campaign): boolean => factionsOf(c).some((f) => is(c, f, 'precio'));

const beaten = (c: Campaign): number => nodesOf(c).filter((n) => !n.last && c.done[n.id]).length;
export const isOpen = (c: Campaign, id: LevelId): boolean => nodeOf(id).stage === c.stage && (!nodeOf(id).last || beaten(c) >= LAST_NEEDS);
export const stageCleared = (c: Campaign): boolean => nodesOf(c).some((n) => n.last && c.done[n.id] !== undefined);

/** Compañeros: quién es, cuánto cobra por incursión y cuándo acepta. */
export const COMPANIONS: Readonly<Record<CompanionId, { name: string; hint: string; kind: Kind; pay: number; when: (c: Campaign) => boolean }>> = {
  veterano: { name: 'Un veterano', hint: 'Espada y pocas palabras.', kind: 'merc', pay: 25, when: () => true },
  capitan: { name: 'El capitán de Zamora', hint: 'Le perdonaste la vida. No lo ha olvidado.', kind: 'captain', pay: 35, when: (c) => c.done.callejon === 'spared' },
  tuerto: { name: 'El Tuerto', hint: 'Le perdonaste la vida. Lanza cuchillos.', kind: 'chief', pay: 35, when: (c) => c.done.caravana === 'spared' },
  loba: { name: 'Brenna la Loba', hint: 'Prefiere tu oro al del general. La más rápida.', kind: 'lieutenant', pay: 45, when: (c) => c.done.aldea === 'spared' },
  gladiador: { name: 'El gladiador', hint: 'Libre por tu mano. Pega como un oso.', kind: 'clansman', pay: 30, when: (c) => c.sworn.includes('gladiador') },
};
export const COMPANION_IDS = Object.keys(COMPANIONS) as CompanionId[];

/** En la arena se entra solo. */
const alone = (id: LevelId): boolean => id === 'foso';

export interface Bid { realm: Realm; pay: number; refused: string | null }

/** Lo que ofrece cada reino por luchar de su lado. */
export function bidsAt(c: Campaign, id: LevelId): Bid[] {
  if (!nodeOf(id).bids) return [];
  return REALMS.map((realm) => ({
    realm,
    pay: 40 + (is(c, realm, 'contratan') ? 25 : 0) + (is(c, realm, 'temen') ? 10 : 0) + (c.done.foso === 'killed' ? 15 : 0),
    refused: is(c, realm, 'precio') ? 'Han puesto precio a tu cabeza' : null,
  }));
}

/** Diez años después: qué se conserva de Zamora y qué se convierte en otra cosa. */
export function comeOfAge(before: Campaign): Campaign {
  const c = structuredClone(before);
  c.stage = 'mercenario';
  c.pending = null;
  for (const [from, to] of [['guardia', 'corona'], ['cuervos', 'clanes']] as const) {
    const s = c.standing[from];
    c.standing[to] = { favor: Math.trunc(s.favor / 2), fear: Math.trunc(s.fear / 2) };
  }
  c.wine = Math.max(2, c.wine);
  c.log = ['Han pasado diez años. Aquilonia empuja su frontera hacia el norte y los clanes de Cimmeria no ceden.'];
  return c;
}

/** Para probar la segunda etapa sin jugar la primera: un ladrón que perdonó a los dos jefes. */
export const veteranCampaign = (): Campaign => comeOfAge({
  ...newCampaign(), gold: 90, wine: 3, gear: ['jubon'], raids: 3, done: { callejon: 'spared', caravana: 'spared', torre: 'killed' },
});

/** En las mazmorras te quitan lo que llevas, salvo que alguien te deba un favor. */
export const disarmed = (c: Campaign, id: LevelId): boolean => id === 'mazmorras' && c.done.callejon !== 'spared';

export function setupRaid(c: Campaign, id: LevelId, realm: Realm | null = null): Setup {
  if (c.stage === 'mercenario') return setupWar(c, id, realm);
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
    morale: {
      guardia: (is(c, 'guardia', 'temen') ? 0.7 : 1) * (c.done.callejon === 'killed' ? 0.75 : 1),
      cuervos: (is(c, 'cuervos', 'temen') ? 0.7 : 1) * (c.done.caravana === 'killed' ? 0.75 : 1),
    },
    hunter: hunted(c),
    fewerFoes: (id === 'callejon' && c.done.caravana === 'spared') || (id === 'torre' && c.done.mazmorras === 'killed'),
    bossHp: id === 'torre' && c.done.mazmorras === 'spared' ? 0.75 : 1,
  };
}

function setupWar(c: Campaign, id: LevelId, realm: Realm | null): Setup {
  // Sin contrato se pelea contra quien peor te quiera.
  const against: Realm = realm ? rivalOf(realm) as Realm : c.standing.corona.favor < c.standing.clanes.favor ? 'corona' : 'clanes';
  const pelt = c.gear.includes('piel') ? 0.85 : 1;
  const nerve = (f: Realm): number => pelt * (is(c, f, 'temen') ? 0.7 : 1) * (c.broken === f ? 0.75 : 1);
  const morale: Partial<Record<Side, number>> = {
    corona: nerve('corona'), clanes: nerve('clanes'), lobo: pelt * (c.done.aldea === 'killed' ? 0.75 : 1), cuervos: pelt,
  };
  return {
    ...DEFAULT_SETUP, morale, against, veteran: true,
    weapon: c.weapon, uses: c.uses ?? Infinity, wine: c.wine,
    maxHp: 110 + (c.gear.includes('jubon') ? 25 : 0) + (c.gear.includes('cota') ? 35 : 0),
    blockCost: (c.gear.includes('brazales') ? 0.65 : 1) * (c.gear.includes('paves') ? 0.65 : 1),
    hunter: hunted(c),
    companion: c.companion && !alone(id) ? COMPANIONS[c.companion].kind : null,
    squad: realm ? (realm === 'corona' ? 'soldier' : 'clansman') : null,
    fewerFoes: id === 'fortaleza' && c.done.puente === 'spared',
    gate: id === 'fortaleza' && c.done.foso === 'spared' ? 0.5 : 1,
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
  if (nodeOf(id).stage === 'mercenario') changesAtWar(c, id, add);
  if (id === 'torre') {
    add(!isOpen(c, id), 'La puerta no cede. Termina dos incursiones para saber cómo entrar.', false);
    add(c.done.mazmorras === 'killed', 'Sin su sacerdote, se levantan menos muertos.', true);
    add(c.done.mazmorras === 'spared', 'El sacerdote te contó cómo cansar a Yara.', true);
  }
  if (owner) add(is(c, owner, 'temen'), `Te temen: ${FACTIONS[owner].theirs} se quiebran antes.`, true);
  add(hunted(c), 'Un cazarrecompensas te sigue los pasos.', false);
  const payer = employer(c, id);
  if (payer) out.push({ text: `Contrato: ${FACTIONS[payer].theirs} pagan ${CONTRACT} de oro más por este golpe.`, good: true });
  return out;
}

function changesAtWar(c: Campaign, id: LevelId, add: (when: boolean, text: string, good: boolean) => void): void {
  if (id === 'fortaleza') {
    add(!isOpen(c, id), 'Nadie te confía un asedio todavía. Termina dos incursiones.', false);
    add(c.done.foso === 'spared', 'El simio que soltaste ha destrozado media puerta.', true);
    add(c.done.puente === 'spared', 'El campeón del puente paga su deuda: retira a parte de la guarnición.', true);
  }
  add(alone(id) && c.companion !== null, 'A la arena se entra solo: tu compañero espera fuera.', false);
  add(c.done.aldea === 'killed', 'Sin la Loba, la Compañía del Lobo pelea con menos ganas.', true);
  add(c.done.aldea === 'spared' && c.companion !== 'loba', 'La Loba ya no sirve al general. Está en la taberna.', true);
  if (nodeOf(id).bids) {
    for (const f of REALMS) add(is(c, f, 'temen') || c.broken === f, `${FACTIONS[f].name}: su gente se quiebra antes si luchas contra ellos.`, true);
    add(c.done.foso === 'killed', 'Mataste al simio gris: tu espada se paga más cara.', true);
  }
}

/** Quien te contrata paga por golpear a otros, nunca a los suyos. */
export const employer = (c: Campaign, id: LevelId): FactionId | null =>
  c.stage !== 'ladron' ? null : factionsOf(c).find((f) => f !== nodeOf(id).owner && is(c, f, 'contratan')) ?? null;

export interface Outcome {
  level: LevelId;
  /** Reino que pagaba, si alguno. */
  realm?: Realm | null;
  /** Reino contra el que se luchó. */
  against?: Realm;
  ending: Fate;
  finished: number;
  spared: number;
  robbed: number;
  weapon: WeaponId;
  uses: number;
  wine: number;
}

export const outcomeOf = (w: World): Outcome => ({
  level: w.level.id, realm: w.setup.squad === 'soldier' ? 'corona' : w.setup.squad === 'clansman' ? 'clanes' : null, against: w.setup.against, ending: w.ending ?? 'killed', finished: w.stats.finished, spared: sparedCount(w),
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
  // El contrato era por una incursión, salga como salga.
  if (!alone(o.level)) c.companion = null;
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
    spared: 'El sacerdote habla: Yara sangra como todos.',
  },
  torre: {
    killed: 'Yara ha muerto y su magia con él. Esta noche, en el Maul, se bebe a tu salud.',
    spared: 'Yara ha muerto y su magia con él. Esta noche, en el Maul, se bebe a tu salud.',
  },
  aldea: {
    killed: 'La Loba ha muerto. La Compañía del Lobo busca a quién seguir.',
    spared: 'La Loba deja al general. Dice que cobra por adelantado.',
  },
  puente: {
    killed: 'El campeón cae al río. Los suyos lo ven bajar.',
    spared: 'El campeón cruza el puente a pie, sin armas y vivo.',
  },
  foso: {
    killed: 'El simio gris ha muerto. Nadie vuelve a regatear contigo.',
    spared: 'El simio gris salta la empalizada. Lo han visto camino de la fortaleza.',
  },
  fortaleza: {
    killed: 'El general Ulmar ha muerto en su propio patio. La Compañía del Lobo ya no existe.',
    spared: 'El general Ulmar te entrega la espada y la Compañía. Te miran esperando órdenes.',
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
  const bid = o.realm ? bidsAt(c, o.level).find((b) => b.realm === o.realm) : undefined;
  if (bid) pay.push({ label: `Paga de ${FACTIONS[bid.realm].theirs}`, gold: bid.pay });
  for (const p of pay) c.gold += p.gold;

  wearAndTear(c, o);
  if (first) c.done[o.level] = o.ending;
  if (first && o.level === 'puente' && o.ending === 'killed') c.broken = o.against ?? null;
  c.raids++;
  c.pending = first && OFFERS[o.level].length ? o.level : null;
  news.push(FATES[o.level][o.ending]);

  const cruelty = Math.min(2, Math.floor(o.finished / 3));
  if (node.owner) {
    const rival = rivalOf(node.owner);
    shift(c, node.owner, -1, cruelty);
    shift(c, rival, 1, 0);
    if (o.ending === 'killed') shift(c, node.owner, -2, 2);
    else shift(c, node.owner, 3, 0);
    if (o.spared >= 2) {
      shift(c, node.owner, 1, 0);
      news.push(`${o.spared} de los suyos volvieron vivos a casa, y lo cuentan.`);
    } else if (cruelty > 0) news.push('En las esquinas se cuenta, en voz baja, cómo rematas.');
  } else if (node.bids && o.against) {
    // Un reino gana y el otro lo recuerda. Sin contrato, el favor vale menos.
    const enemy = o.against;
    shift(c, rivalOf(enemy), o.realm ? 2 : 1, 0);
    shift(c, enemy, o.ending === 'killed' ? -3 : -1, cruelty + (o.ending === 'killed' ? 1 : 0));
    if (o.spared >= 2) {
      shift(c, enemy, 1, 0);
      news.push(`${o.spared} de los suyos volvieron vivos a casa, y lo cuentan.`);
    } else if (cruelty > 0) news.push('Alrededor de las hogueras se cuenta, en voz baja, cómo rematas.');
  } else {
    // Al culto y a la Compañía los odia todo el mundo.
    for (const f of factionsOf(c)) shift(c, f, 1, 0);
  }

  for (const f of factionsOf(c)) {
    const now = attitudes(c, f);
    const { name } = FACTIONS[f];
    if (now.includes('precio') && !was[f].includes('precio')) news.push(`${name}: hay precio a tu cabeza.`);
    if (!now.includes('precio') && was[f].includes('precio')) news.push(`${name}: retiran el precio a tu cabeza.`);
    if (now.includes('contratan') && !was[f].includes('contratan')) news.push(`${name}: ahora quieren contratarte.`);
    if (now.includes('temen') && !was[f].includes('temen')) news.push(`${name}: ahora te temen.`);
  }
  const last = nodesOf(c).find((n) => n.last)!;
  if (!isOpen(before, last.id) && isOpen(c, last.id)) news.push(last.id === 'torre' ? 'Ya sabes cómo entrar en la torre.' : 'Los dos reinos quieren que mandes el asalto a la fortaleza.');
  c.log = [...news, ...c.log].slice(0, MAX_LOG);
  return { campaign: c, first, pay, news };
}

export interface Offer {
  id: string;
  kind: 'Arma' | 'Armadura' | 'Oro' | 'Vino' | 'Reputación' | 'Aliado';
  name: string;
  hint: string;
  weapon?: WeaponId;
  gear?: GearId;
  gold?: number;
  wine?: number;
  favor?: number;
  sworn?: CompanionId;
}

const arms = (id: WeaponId): Offer => ({ id, kind: 'Arma', name: WEAPONS[id].name, hint: WEAPONS[id].hint, weapon: id });
const wear = (id: GearId): Offer => ({ id, kind: 'Armadura', name: GEAR[id].name, hint: GEAR[id].hint, gear: id });

/** Uno de tres, solo la primera vez que terminas cada nodo. */
export const OFFERS: Readonly<Record<LevelId, readonly Offer[]>> = {
  callejon: [arms('axe'), wear('jubon'), { id: 'cofre', kind: 'Oro', name: 'La paga de la guardia', hint: '50 de oro.', gold: 50 }],
  caravana: [arms('spear'), wear('capa'), { id: 'barril', kind: 'Vino', name: 'Un barril de vino', hint: '3 odres.', wine: 3 }],
  mazmorras: [arms('dagger'), wear('brazales'), { id: 'presos', kind: 'Reputación', name: 'Abrir las celdas', hint: 'Los presos hablarán bien de ti a los dos bandos.', favor: 1 }],
  torre: [],
  aldea: [arms('mace'), wear('cota'), { id: 'cosecha', kind: 'Vino', name: 'La bodega de la aldea', hint: '3 odres.', wine: 3 }],
  puente: [arms('greatsword'), wear('paves'), { id: 'peaje', kind: 'Oro', name: 'El peaje del puente', hint: '80 de oro.', gold: 80 }],
  foso: [{ id: 'gladiador', kind: 'Aliado', name: 'La llave del gladiador', hint: 'Lucha contigo siempre que quieras, sin cobrar.', sworn: 'gladiador' }, wear('piel'), { id: 'fama', kind: 'Reputación', name: 'Tu nombre en la arena', hint: 'Los dos reinos te miran mejor.', favor: 2 }],
  fortaleza: [],
};

export function take(before: Campaign, offer: Offer): Campaign {
  const c = structuredClone(before);
  c.pending = null;
  if (offer.weapon) { c.weapon = offer.weapon; c.uses = WEAPONS[offer.weapon].uses; }
  if (offer.gear && !c.gear.includes(offer.gear)) c.gear.push(offer.gear);
  c.gold += offer.gold ?? 0;
  c.wine = Math.min(MAX_WINE, c.wine + (offer.wine ?? 0));
  if (offer.sworn && !c.sworn.includes(offer.sworn)) c.sworn.push(offer.sworn);
  if (offer.favor) for (const f of factionsOf(c)) shift(c, f, offer.favor, 0);
  return c;
}

export type Good = 'wine' | 'repair' | `bribe:${FactionId}` | `hire:${CompanionId}`;

/** El vino lo vende un bando y la forja es del otro. Cada uno cobra según te mire. */
const seller = (c: Campaign, good: 'wine' | 'repair'): FactionId => factionsOf(c)[good === 'wine' ? 1 : 0];
const BASE = { wine: 15, repair: 20 } as const;
const BRIBE = 40;

export function price(c: Campaign, good: Good): number {
  if (good.startsWith('hire:')) {
    const who = good.slice(5) as CompanionId;
    return c.sworn.includes(who) ? 0 : COMPANIONS[who].pay;
  }
  if (good !== 'wine' && good !== 'repair') return BRIBE;
  const f = seller(c, good);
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
  if (good.startsWith('hire:')) {
    const who = good.slice(5) as CompanionId;
    if (c.companion === who) return 'Va contigo en la próxima';
    if (!COMPANIONS[who].when(c)) return 'No está aquí';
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
  else if (good.startsWith('hire:')) {
    // Cambiar de idea no cuesta dos veces.
    if (c.companion) c.gold += price(before, `hire:${c.companion}`);
    c.companion = good.slice(5) as CompanionId;
  } else shift(c, good.slice(6) as FactionId, 2, 0);
  return c;
}

const num = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(clamp(v, min, max)) : fallback;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});

/** Las partidas de antes de que el juego fuera de Conan guardan los nombres viejos. */
const OLD_NAMES: readonly (readonly [string, string])[] = [
  ['La Corona de Karsum y los Clanes', 'Aquilonia y los clanes de Cimmeria'], ['Karsum', 'Zamora'], ['La Corona:', 'Aquilonia:'], ['Los Clanes:', 'Cimmeria:'],
  ['El hechicero', 'Yara'], ['el hechicero', 'Yara'],
];
const rename = (t: string): string => OLD_NAMES.reduce((s, [from, to]) => s.replaceAll(from, to), t);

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
    stage: r.stage === 'mercenario' ? 'mercenario' : 'ladron',
    gold: num(r.gold, 0, 9999, base.gold),
    wine: num(r.wine, 0, MAX_WINE, base.wine),
    weapon,
    uses: weapon === 'sword' ? null : num(r.uses, 1, WEAPONS[weapon].uses, WEAPONS[weapon].uses),
    gear: (Object.keys(GEAR) as GearId[]).filter((g) => Array.isArray(r.gear) && r.gear.includes(g)),
    companion: COMPANION_IDS.find((id) => id === r.companion) ?? null,
    sworn: COMPANION_IDS.filter((id) => Array.isArray(r.sworn) && r.sworn.includes(id)),
    standing, done,
    raids: num(r.raids, 0, 9999, 0),
    broken: REALMS.find((f) => f === r.broken) ?? null,
    pending: NODES.find((n) => n.id === r.pending && done[n.id] && OFFERS[n.id].length)?.id ?? null,
    log: Array.isArray(r.log) ? r.log.filter((t): t is string => typeof t === 'string').map((t) => rename(t).slice(0, 200)).slice(0, MAX_LOG) : [],
  };
}
