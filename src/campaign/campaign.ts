import { BAG, DEFAULT_SETUP, ITEMS, KINDS, WEAPONS, type Side } from '../sim/tuning';
import { LEVELS, type LevelId } from '../sim/levels';
import { featsOf, marked, marksBefore, type Feat } from '../sim/goals';
import type { ItemId, Kind, Setup, WeaponId, World } from '../sim/types';
import { begun, resumeAt, sparedCount } from '../sim/world';

/** Reglas del mapa: qué queda de cada incursión y qué cambia en la siguiente. Sin pantalla ni azar. */

export type StageId = 'ladron' | 'mercenario' | 'rey';
export type FactionId = 'guardia' | 'cuervos' | 'corona' | 'clanes' | 'nobles' | 'pueblo';
export type Realm = 'corona' | 'clanes';
export type CompanionId = 'veterano' | 'capitan' | 'tuerto' | 'loba' | 'gladiador' | 'prospero' | 'ulmar';
/** La tropa que el rey se lleva. */
export type TroopId = 'dragones' | 'bosonios' | 'cimmerios';
export type Fate = 'killed' | 'spared';
export type Attitude = 'temen' | 'precio' | 'contratan' | 'indiferentes';
export type GearId = 'jubon' | 'capa' | 'brazales' | 'cota' | 'paves' | 'piel' | 'coraza' | 'estandarte';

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
  /** Venenos y magia robada. */
  bag: ItemId[];
  /** Compañero contratado para la próxima incursión, y los que ya no cobran. */
  companion: CompanionId | null;
  sworn: CompanionId[];
  standing: Record<FactionId, Standing>;
  /** Incursiones terminadas y qué fue de su jefe la primera vez. */
  done: Partial<Record<LevelId, Fate>>;
  raids: number;
  /** Reino cuyo campeón cayó en el puente. */
  broken: Realm | null;
  /** Ya se han subido los impuestos desde la última incursión. */
  taxed: boolean;
  /** Incursión terminada cuyo botín falta por elegir. */
  pending: LevelId | null;
  /** Incursión de la que se huyó y pelea en la que se quedó: se retoma ahí. */
  halfway: { id: LevelId; at: number; broken?: number[]; falls?: number; marks?: string[] } | null;
  /** Peleas ya registradas de cada incursión sin terminar: sus monedas se cobran una vez. */
  searched: Partial<Record<LevelId, number>>;
  /** Lo que el mapa recuerda, de lo último a lo primero. */
  log: string[];
  /** Ya sabe pelear: la primera pelea no enseña otra vez. */
  taught: boolean;
  /** Consejos que ya se le han dado. */
  told: string[];
}

export const FACTIONS: Readonly<Record<FactionId, { name: string; theirs: string }>> = {
  guardia: { name: 'La Guardia', theirs: 'la Guardia' },
  cuervos: { name: 'Los Cuervos', theirs: 'los Cuervos' },
  corona: { name: 'Aquilonia', theirs: 'Aquilonia' },
  clanes: { name: 'Cimmeria', theirs: 'los clanes' },
  nobles: { name: 'Los nobles', theirs: 'los nobles' },
  pueblo: { name: 'El pueblo', theirs: 'el pueblo' },
};
const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];
const STAGE_FACTIONS: Readonly<Record<StageId, readonly [FactionId, FactionId]>> = { ladron: ['guardia', 'cuervos'], mercenario: ['corona', 'clanes'], rey: ['nobles', 'pueblo'] };
/** Los dos bandos que cuentan en la etapa actual. */
export const factionsOf = (c: Campaign): readonly [FactionId, FactionId] => STAGE_FACTIONS[c.stage];
export const REALMS: readonly Realm[] = ['corona', 'clanes'];
const rivalOf = (f: FactionId): FactionId => ({ guardia: 'cuervos', cuervos: 'guardia', corona: 'clanes', clanes: 'corona', nobles: 'pueblo', pueblo: 'nobles' } as const)[f];

export const GEAR: Readonly<Record<GearId, { name: string; hint: string }>> = {
  jubon: { name: 'Jubón de cuero', hint: '25 más de vida.' },
  capa: { name: 'Capa gris', hint: 'Los centinelas tardan más en verte.' },
  brazales: { name: 'Brazales de bronce', hint: 'Bloquear cansa un tercio menos.' },
  cota: { name: 'Cota de malla', hint: '35 más de vida.' },
  paves: { name: 'Escudo grande', hint: 'Bloquear cansa un tercio menos. Se suma a los brazales.' },
  piel: { name: 'Piel de lobo', hint: 'Todos los enemigos se quiebran antes.' },
  coraza: { name: 'Coraza real', hint: '40 más de vida.' },
  estandarte: { name: 'Estandarte del león', hint: 'Un hombre más pelea a tu lado.' },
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
  /** Etapa de rey: cuántos hombres puedes llevar. */
  men?: number;
  /** Sitio en el mapa, de 0 a 1. */
  at: readonly [number, number];
}

export const RISK = ['', 'Bajo', 'Medio', 'Alto', 'Mortal'] as const;

export const NODES: readonly NodeInfo[] = [
  { id: 'callejon', stage: 'ladron', name: 'El callejón de la torre', what: 'Cinco patrullas entre tú y la bolsa del capitán.', risk: 2, gold: 40, owner: 'guardia', boss: 'Capitán de la guardia', at: [0.34, 0.60] },
  { id: 'caravana', stage: 'ladron', name: 'La caravana', what: 'Los Cuervos duermen junto a lo que robaron ayer.', risk: 2, gold: 60, owner: 'cuervos', boss: 'El Tuerto', at: [0.14, 0.40] },
  { id: 'mazmorras', stage: 'ladron', name: 'Las mazmorras', what: 'Te encierran bajo el templo de Set, y no estás solo. Hay que salir.', risk: 3, gold: 50, owner: null, holder: 'El culto de Set', boss: 'Sacerdote de Set', at: [0.24, 0.84] },
  { id: 'torre', stage: 'ladron', name: 'La Torre del Elefante', what: 'Yara guarda aquí el Corazón del Elefante. De él saca su magia.', risk: 4, gold: 100, owner: null, holder: 'Yara, el sacerdote', last: true, boss: 'Yara', at: [0.5, 0.30] },
  { id: 'aldea', stage: 'mercenario', name: 'La aldea', what: 'La Compañía del Lobo viene a quemar el granero. No lo dejes arder.', risk: 2, gold: 50, owner: null, holder: 'La Compañía del Lobo', boss: 'Brenna la Loba', at: [0.10, 0.60] },
  { id: 'puente', stage: 'mercenario', name: 'El puente', what: 'Aquilonia quiere pasar y Cimmeria no la deja. Los clanes son tu gente. El oro no es de nadie.', risk: 3, gold: 40, owner: null, holder: 'Nadie, todavía', bids: true, boss: 'El campeón del otro bando', at: [0.46, 0.63] },
  { id: 'foso', stage: 'mercenario', name: 'El foso', what: 'Cuatro rondas en la arena. Nadie ha visto acabar la última.', risk: 3, gold: 70, owner: null, holder: 'Quien apuesta', boss: 'El simio gris', at: [0.27, 0.84] },
  { id: 'fortaleza', stage: 'mercenario', name: 'La fortaleza', what: 'El general Ulmar espera detrás de una puerta que nadie ha tirado.', risk: 4, gold: 100, owner: null, holder: 'La Compañía del Lobo', bids: true, last: true, boss: 'El general Ulmar', at: [0.50, 0.34] },
  { id: 'alcoba', stage: 'rey', name: 'La alcoba real', what: 'Medianoche en Tarantia. Hay hombres armados en tu pasillo y no los has llamado tú.', risk: 2, gold: 60, owner: null, holder: 'Los conjurados', men: 3, boss: 'Ascalante', at: [0.31, 0.39] },
  { id: 'shamar', stage: 'rey', name: 'Las puertas de Shamar', what: 'El ejército de Koth trae antorchas. Si la puerta arde, la ciudad cae.', risk: 3, gold: 80, owner: null, holder: 'Koth, a las puertas', men: 9, boss: 'Strabonus, rey de Koth', at: [0.46, 0.63] },
  { id: 'shamu', stage: 'rey', name: 'La llanura de Shamu', what: 'Tsotha-lanti ha elegido el campo de batalla. Le gustan los sitios con muchos muertos.', risk: 3, gold: 90, owner: null, holder: 'Tsotha-lanti, el hechicero', men: 10, boss: 'Tsotha-lanti', at: [0.11, 0.71] },
  { id: 'trono', stage: 'rey', name: 'La sala del trono', what: 'Te dieron por muerto y Arpello se ha sentado en tu sitio. Quítaselo.', risk: 4, gold: 200, owner: null, holder: 'Arpello, el usurpador', men: 9, last: true, boss: 'Arpello de Pellia', at: [0.50, 0.34] },
];
export const nodesOf = (c: Campaign): readonly NodeInfo[] => NODES.filter((n) => n.stage === c.stage);
export const nodeOf = (id: LevelId): NodeInfo => NODES.find((n) => n.id === id)!;

export const MAX_WINE = 5;
const LAST_NEEDS = 2;
const LOOT_PER_ROBBERY = 8;
/** De ahí en adelante, los que duermen llevan calderilla: robar a todo un campamento no puede valer más que la paga. */
const FULL_PURSES = 5;
const CONTRACT = 30;
const MAX_LOG = 12;

export const newCampaign = (): Campaign => ({
  version: 1, stage: 'ladron', gold: 20, wine: 2, weapon: 'sword', uses: null, gear: [], bag: [], companion: null, sworn: [],
  standing: Object.fromEntries(FACTION_IDS.map((f) => [f, { favor: 0, fear: 0 }])) as Record<FactionId, Standing>,
  done: {}, raids: 0, broken: null, taxed: false, pending: null, halfway: null, searched: {}, log: [], taught: false, told: [],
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
  capitan: { name: 'El capitán de Zamora', hint: 'Le perdonaste la vida. No lo ha olvidado.', kind: 'captain', pay: 35, when: (c) => c.stage !== 'rey' && c.done.callejon === 'spared' },
  tuerto: { name: 'El Tuerto', hint: 'Le perdonaste la vida. Lanza cuchillos.', kind: 'chief', pay: 35, when: (c) => c.stage !== 'rey' && c.done.caravana === 'spared' },
  loba: { name: 'Brenna la Loba', hint: 'Prefiere tu oro al del general. La más rápida.', kind: 'lieutenant', pay: 45, when: (c) => c.done.aldea === 'spared' },
  gladiador: { name: 'El gladiador', hint: 'Libre por tu mano. Pega como un oso.', kind: 'clansman', pay: 30, when: (c) => c.sworn.includes('gladiador') },
  prospero: { name: 'Próspero', hint: 'Tu mejor general. Escudo, lanza y ninguna pregunta.', kind: 'knight', pay: 40, when: (c) => c.stage === 'rey' },
  ulmar: { name: 'El general Ulmar', hint: 'Le perdonaste la vida y le diste un ejército. Viene sin cobrar.', kind: 'general', pay: 0, when: (c) => c.stage === 'rey' && c.done.fortaleza === 'spared' },
};
export const COMPANION_IDS = Object.keys(COMPANIONS) as CompanionId[];

/** En la arena se entra solo, y en tu alcoba duermes solo. */
const alone = (id: LevelId): boolean => id === 'foso' || id === 'alcoba';

/** Las tropas del rey: cuántos pelean a la vez y quién decide si vienen. */
export const TROOPS: Readonly<Record<TroopId, { name: string; hint: string; kind: Kind; size: number; hp: number; from: FactionId | null; refused: string }>> = {
  dragones: { name: 'Dragones Negros', hint: 'Tres lanceros con escudo', kind: 'soldier', size: 3, hp: 1.3, from: null, refused: '' },
  bosonios: { name: 'Arqueros bosonios', hint: 'Tres arcos de lejos', kind: 'archer', size: 3, hp: 1.3, from: 'pueblo', refused: 'El pueblo no te manda a sus hijos' },
  cimmerios: { name: 'Guerreros cimmerios', hint: 'Dos hachas de tu tierra', kind: 'clansman', size: 2, hp: 1.6, from: 'clanes', refused: 'Cimmeria no olvida lo del puente' },
};
export const TROOP_IDS = Object.keys(TROOPS) as TroopId[];
/** Por qué una tropa no acude, o `null` si acude. */
export const declines = (c: Campaign, t: TroopId): string | null => (TROOPS[t].from && is(c, TROOPS[t].from, 'precio') ? TROOPS[t].refused : null);
/** Hombres de los que dispones en un nodo, contando los primeros. */
export const menAt = (c: Campaign, id: LevelId): number =>
  (nodeOf(id).men ?? 0) + (alone(id) ? 0 : (is(c, 'pueblo', 'contratan') ? 2 : 0) - (is(c, 'pueblo', 'precio') ? 2 : 0));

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
  c.halfway = null;
  for (const [from, to] of [['guardia', 'corona'], ['cuervos', 'clanes']] as const) {
    const s = c.standing[from];
    c.standing[to] = { favor: Math.trunc(s.favor / 2), fear: Math.trunc(s.fear / 2) };
  }
  c.wine = Math.max(2, c.wine);
  c.log = ['Han pasado diez años. Aquilonia empuja su frontera hacia el norte y los clanes de Cimmeria no ceden.'];
  return c;
}

/** Años después: el mercenario con ejército se queda la corona. Aquilonia se parte en dos: los nobles y el pueblo. */
export function takeCrown(before: Campaign): Campaign {
  const c = structuredClone(before);
  c.stage = 'rey';
  c.pending = null;
  c.halfway = null;
  c.companion = null;
  c.taxed = false;
  for (const [from, to] of [['corona', 'nobles'], ['clanes', 'pueblo']] as const) {
    const s = c.standing[from];
    c.standing[to] = { favor: Math.trunc(s.favor / 2), fear: Math.trunc(s.fear / 2) };
  }
  c.wine = Math.max(3, c.wine);
  c.log = ['Numedides murió en su trono, con tus manos en el cuello. Han pasado los años. Koth y un hechicero juntan ejércitos en la frontera, y en palacio se habla bajo.'];
  return c;
}

/** Lo que toca al cerrar una etapa. */
export const nextStage = (c: Campaign): Campaign => (c.stage === 'ladron' ? comeOfAge(c) : takeCrown(c));

/** Para probar la tercera etapa sin jugar las otras dos. */
export const kingCampaign = (): Campaign => {
  const c = veteranCampaign();
  return takeCrown({
    ...c, gold: 160, gear: ['jubon', 'cota'], raids: 7, sworn: ['gladiador'],
    done: { ...c.done, aldea: 'spared', puente: 'spared', foso: 'killed', fortaleza: 'spared' },
    standing: { ...c.standing, corona: { favor: 2, fear: 0 }, clanes: { favor: 2, fear: 0 } },
  });
};

/** Para probar la segunda etapa sin jugar la primera: un ladrón que perdonó a los dos jefes. */
export const veteranCampaign = (): Campaign => comeOfAge({
  ...newCampaign(), taught: true, gold: 90, wine: 3, gear: ['jubon'], raids: 3, done: { callejon: 'spared', caravana: 'spared', torre: 'killed' },
});

/** En las mazmorras te quitan lo que llevas, salvo que alguien te deba un favor o que ya lo hayas recuperado y vuelvas a por el resto. */
export const disarmed = (c: Campaign, id: LevelId): boolean =>
  id === 'mazmorras' && c.done.callejon !== 'spared' && !(c.halfway?.id === id && c.halfway.marks?.some((m) => m.startsWith('cosas@')));

export function setupRaid(c: Campaign, id: LevelId, realm: Realm | null = null, troop: TroopId = 'dragones'): Setup {
  // Lo que hay escondido en cada sitio se encuentra una vez.
  const lent = disarmed(c, id);
  return { ...raidAt(c, id, realm, troop), bag: lent ? [] : [...c.bag], stash: lent ? { weapon: c.weapon, uses: c.uses ?? Infinity, wine: c.wine, bag: [...c.bag] } : null, finds: c.done[id] === undefined, tutorial: id === 'callejon' && !c.taught, novice: c.stage === 'ladron' && c.raids === 0, searched: c.stage === 'rey' || c.done[id] !== undefined ? Infinity : c.searched[id] ?? 0,
    kept: c.halfway?.id === id ? { at: c.halfway.at, broken: c.halfway.broken ?? [], falls: c.halfway.falls ?? 0 } : null,
    marks: c.halfway?.id === id ? c.halfway.marks ?? [] : [] };
}

function raidAt(c: Campaign, id: LevelId, realm: Realm | null, troop: TroopId): Setup {
  if (c.stage === 'rey') return setupCrown(c, id, declines(c, troop) ? 'dragones' : troop);
  if (c.stage === 'mercenario') return setupWar(c, id, realm);
  const lent = disarmed(c, id);
  const weapon = lent ? 'dagger' : c.weapon;
  return {
    ...DEFAULT_SETUP,
    weapon,
    uses: lent ? WEAPONS.dagger.uses : c.uses ?? Infinity,
    wine: lent ? 2 : c.wine,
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

function setupCrown(c: Campaign, id: LevelId, troop: TroopId): Setup {
  const pelt = c.gear.includes('piel') ? 0.85 : 1;
  const plot = pelt * (is(c, 'nobles', 'temen') ? 0.7 : 1) * (c.done.alcoba === 'killed' ? 0.75 : 1);
  // De la cama se sale sin escudo y sin armadura.
  const bare = id === 'alcoba';
  const t = TROOPS[troop];
  return {
    ...DEFAULT_SETUP, veteran: true, king: true, bare,
    morale: { guardia: plot, cuervos: plot, culto: pelt, lobo: pelt * (c.done.shamar === 'killed' ? 0.75 : 1) * (c.done.fortaleza === 'killed' ? 0.85 : 1) },
    weapon: c.weapon, uses: c.uses ?? Infinity, wine: c.wine,
    maxHp: bare ? 130 : 120 + (c.gear.includes('jubon') ? 25 : 0) + (c.gear.includes('cota') ? 35 : 0) + (c.gear.includes('coraza') ? 40 : 0),
    blockCost: bare ? 1 : (c.gear.includes('brazales') ? 0.65 : 1) * (c.gear.includes('paves') ? 0.65 : 1),
    hunter: hunted(c),
    companion: c.companion && !alone(id) ? COMPANIONS[c.companion].kind : null,
    squad: t.kind, squadHp: t.hp,
    squadSize: t.size + (c.gear.includes('estandarte') ? 1 : 0),
    reserve: menAt(c, id),
    fewerFoes: (id === 'shamu' && c.done.shamar === 'spared') || (id === 'trono' && c.done.alcoba === 'spared'),
    sorcery: id === 'trono' && c.done.shamu === undefined,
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
    add(disarmed(c, id), 'Te quitarán las armas, el vino y la bolsa hasta que salgas, si no los recuperas antes. Solo escondes una daga y dos tragos.', false);
  }
  if (nodeOf(id).stage === 'mercenario') changesAtWar(c, id, add);
  if (nodeOf(id).stage === 'rey') changesAtCrown(c, id, add);
  if (id === 'torre') {
    add(!isOpen(c, id), 'La puerta no cede. Termina dos incursiones para saber cómo entrar.', false);
    add(c.done.mazmorras === 'killed', 'Sin su sacerdote, se levantan menos muertos.', true);
    add(c.done.mazmorras === 'spared', 'El sacerdote te contó cómo cansar a Yara.', true);
  }
  if (owner) add(is(c, owner, 'temen'), `Te temen: ${FACTIONS[owner].theirs} se quiebran antes.`, true);
  add(hunted(c), c.stage === 'rey' ? 'Alguien ha pagado a un asesino. Irá a por ti en plena pelea.' : 'Un cazarrecompensas te sigue los pasos.', false);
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

function changesAtCrown(c: Campaign, id: LevelId, add: (when: boolean, text: string, good: boolean) => void): void {
  if (id === 'trono') {
    add(!isOpen(c, id), 'Antes hay que quitarse enemigos de encima. Termina dos incursiones.', false);
    add(c.done.alcoba === 'spared', 'Ascalante dio nombres: faltan traidores en la guardia de Arpello.', true);
    add(c.done.shamu !== undefined, 'Tsotha-lanti ha caído: nadie levantará muertos por Arpello.', true);
    add(isOpen(c, id) && c.done.shamu === undefined, 'Tsotha-lanti sigue vivo y le presta sus muertos a Arpello.', false);
  }
  if (id === 'alcoba') {
    add(true, 'Te pillan sin escudo ni armadura. Tu guardia tardará en llegar.', false);
    add(c.companion !== null, 'Duermes solo: tu compañero no estará.', false);
  } else add(c.done.alcoba === 'killed' && id === 'trono', 'Sin Ascalante, los conjurados pelean con menos ganas.', true);
  if (id === 'shamu') {
    add(c.done.shamar === 'spared', 'Strabonus pagó su rescate y se llevó a parte de los suyos.', true);
    add(c.done.shamar === 'killed', 'Koth se ha quedado sin rey: sus hombres se quiebran antes.', true);
  }
  add(is(c, 'nobles', 'temen') && id !== 'shamar' && id !== 'shamu', 'Los nobles te temen: los traidores se quiebran antes.', true);
  if (!alone(id)) {
    add(is(c, 'pueblo', 'contratan'), 'El pueblo está contigo: dos hombres más.', true);
    add(is(c, 'pueblo', 'precio'), 'El pueblo te da la espalda: dos hombres menos.', false);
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
  /** Hombres del rey que no vuelven. */
  lost?: number;
  /** Lo que queda en la bolsa, y los pergaminos leídos. */
  bag?: readonly ItemId[];
  spells?: number;
  /** Monedas de las peleas ganadas. */
  purse?: number;
  /** Objetivos cumplidos que dan para cobrar algo más. */
  feats?: readonly Feat[];
  /** En las mazmorras: recuperaste lo tuyo, y lo que hayas gastado desde entonces, gastado está. */
  regained?: boolean;
}

export const outcomeOf = (w: World): Outcome => ({
  level: w.level.id, realm: w.setup.king ? null : w.setup.squad === 'soldier' ? 'corona' : w.setup.squad === 'clansman' ? 'clanes' : null, against: w.setup.against, ending: w.ending ?? 'killed', finished: w.stats.finished, spared: sparedCount(w),
  robbed: w.stats.robbed, lost: w.stats.lost, weapon: w.weapon, uses: w.uses, wine: w.wine, bag: [...w.bag], spells: w.stats.spells, purse: w.stats.purse, feats: featsOf(w), regained: marked(w, 'cosas'),
});

/** Lo que se cobra por hacerlo bien, además de por hacerlo. */
const FEATS: Readonly<Record<Feat, { label: string; gold: number }>> = {
  paga: { label: 'El cofre, sin abrir', gold: 20 }, sigilo: { label: 'Nadie dio la voz', gold: 15 },
  granero: { label: 'El granero, casi entero', gold: 20 }, antorchas: { label: 'Ninguna antorcha pasó', gold: 10 },
  puerta: { label: 'La puerta, casi entera', gold: 20 }, estandarte: { label: 'El estandarte en la puerta', gold: 15 },
  bolsa: { label: 'La bolsa, sin que se enterara', gold: 20 }, aviso: { label: 'Nadie avisó al capitán', gold: 10 },
  cuerno: { label: 'El cuerno, callado a tiempo', gold: 15 }, rio: { label: 'Al río con ellos', gold: 15 }, hombres: { label: 'Tu gente, de vuelta', gold: 15 },
  publico: { label: 'La bolsa de las apuestas', gold: 30 }, cautivo: { label: '', gold: 0 }, presos: { label: '', gold: 0 },
  catapultas: { label: 'Las catapultas, del revés', gold: 15 }, muralla: { label: 'La muralla, tomada', gold: 20 },
  puertas: { label: 'Las puertas, atrancadas', gold: 10 }, arnes: { label: 'Armado como un rey', gold: 10 },
  altar: { label: 'El fuego de Tsotha, apagado', gold: 25 }, fosa: { label: 'La fosa, cerrada', gold: 15 },
  leales: { label: 'Los leales, libres', gold: 15 }, clemencia: { label: 'Nadie rendido murió', gold: 15 }, rostro: { label: 'La Serpiente, desenmascarada', gold: 30 },
  corazon: { label: 'El Corazón, robado a su dueño', gold: 25 }, fuegos: { label: 'La torre, a oscuras', gold: 10 },
};

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

function shift(c: Campaign, f: FactionId, favor: number, fear: number): void {
  const s = c.standing[f];
  s.favor = clamp(s.favor + favor, -6, 6);
  s.fear = clamp(s.fear + fear, 0, 6);
}

/** Lo gastado se gasta también si huyes: el arma se mella y el vino se bebe. */
function wearAndTear(c: Campaign, o: Pick<Outcome, 'level' | 'weapon' | 'uses' | 'wine' | 'bag' | 'regained'>): void {
  if (disarmed(c, o.level) && !o.regained) { c.bag = [...c.bag, ...o.bag ?? []].slice(0, BAG); return; }
  if (o.bag) c.bag = [...o.bag];
  c.weapon = o.weapon;
  c.uses = o.weapon === 'sword' ? null : o.uses;
  c.wine = Math.min(c.wine, o.wine);
  // El contrato era por una incursión, salga como salga.
  if (!alone(o.level)) c.companion = null;
  c.taxed = false;
}

export function flee(before: Campaign, w: World): Campaign {
  const c = structuredClone(before);
  const o = outcomeOf(w);
  // Lo encontrado se queda atrás con el resto del botín.
  const had = [...before.bag];
  // Lo que se recuperó en la pelea que se deja a medias vuelve a estar tras la puerta.
  o.regained = marksBefore(w.marks, w.encounter).some((m) => m.startsWith('cosas@'));
  o.bag = disarmed(c, o.level) && !o.regained ? [] : o.bag!.filter((i) => { const at = had.indexOf(i); if (at >= 0) had.splice(at, 1); return at >= 0; });
  wearAndTear(c, o);
  // Las monedas de las peleas ganadas ya son tuyas.
  c.gold += w.stats.purse;
  if (!w.ending && w.encounter > 0) c.searched[o.level] = Math.max(c.searched[o.level] ?? 0, w.encounter);
  // Lo peleado no se pierde: al volver se sigue por aquí.
  const { broken, falls } = begun(w);
  if (!w.ending && (w.encounter > 0 || broken.length || falls)) {
    // De lo conseguido se guarda lo de las peleas acabadas.
    const marks = marksBefore(w.marks, w.encounter);
    c.halfway = { id: o.level, ...(marks.length && { marks }), at: Math.min(w.encounter, w.level.encounters.length - 1), ...(broken.length && { broken: [...broken] }), ...(falls && { falls }) };
  }
  return c;
}

/** Pelea por la que se empezaría ahora esta incursión. */
export const startOf = (c: Campaign, id: LevelId): number => (c.halfway?.id === id ? resumeAt(LEVELS[id], c.halfway.at) : 0);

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
  alcoba: {
    killed: 'Ascalante muere en tu alfombra. Los demás conjurados queman sus cartas.',
    spared: 'Ascalante habla hasta el amanecer. Arpello encabeza la lista.',
  },
  shamar: {
    killed: 'Strabonus muere ante la puerta que quería quemar. Koth no tiene heredero.',
    spared: 'Strabonus vuelve a Koth a pie, después de pagar por el paseo.',
  },
  shamu: {
    killed: 'Tsotha-lanti ha muerto. En la llanura, los muertos vuelven a estar quietos.',
    spared: 'Tsotha-lanti ha muerto. En la llanura, los muertos vuelven a estar quietos.',
  },
  trono: {
    killed: 'Lo que se hacía llamar Arpello muere en los escalones del trono. No llegó a calentarlo.',
    spared: 'Lo que se hacía llamar Arpello sale de Tarantia encadenado y con una manta por encima.',
  },
};

export function settle(before: Campaign, o: Outcome): Report {
  const c = structuredClone(before);
  const node = nodeOf(o.level);
  const first = c.done[o.level] === undefined;
  const news: string[] = [];
  const was = Object.fromEntries(FACTION_IDS.map((f) => [f, attitudes(c, f)])) as Record<FactionId, Attitude[]>;

  const pay = [{ label: first ? 'Botín' : 'Botín de repaso', gold: first ? node.gold : Math.round(node.gold / 2) }];
  if (o.purse) pay.push({ label: 'Monedas del camino', gold: o.purse });
  if (o.robbed) pay.push({ label: `Bolsas robadas (${o.robbed})`, gold: Math.min(o.robbed, FULL_PURSES) * LOOT_PER_ROBBERY + Math.max(0, o.robbed - FULL_PURSES) * 2 });
  for (const f of o.feats ?? []) if (FEATS[f].gold) pay.push({ label: FEATS[f].label, gold: first ? FEATS[f].gold : Math.round(FEATS[f].gold / 2) });
  const payer = employer(c, o.level);
  if (payer) pay.push({ label: `Contrato de ${FACTIONS[payer].theirs}`, gold: CONTRACT });
  const bid = o.realm ? bidsAt(c, o.level).find((b) => b.realm === o.realm) : undefined;
  if (bid) pay.push({ label: `Paga de ${FACTIONS[bid.realm].theirs}`, gold: bid.pay });
  if (o.level === 'shamar' && first && o.ending === 'spared') pay.push({ label: 'Rescate de Strabonus', gold: 70 });
  for (const p of pay) c.gold += p.gold;

  wearAndTear(c, o);
  if (c.halfway?.id === o.level) c.halfway = null;
  delete c.searched[o.level];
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
  } else if (c.stage === 'rey') {
    // Defender el reino gusta a los dos; cómo lo hagas, no tanto.
    const lost = o.lost ?? 0;
    shift(c, 'pueblo', 1 + (o.spared >= 2 ? 1 : 0) + (lost <= 1 ? 1 : lost >= 5 ? -3 : 0), cruelty);
    shift(c, 'nobles', o.level === 'alcoba' && o.ending === 'killed' ? -2 : 1, cruelty + (o.ending === 'killed' && canPardon(o.level) ? 1 : 0));
    if (lost >= 5) news.push(`${lost} hombres no vuelven. En las aldeas saben el número.`);
    else if (lost <= 1 && node.men) news.push('Casi todos los tuyos vuelven a casa, y lo cuentan.');
  } else {
    // Al culto y a la Compañía los odia todo el mundo.
    for (const f of factionsOf(c)) shift(c, f, 1, 0);
  }

  if (first && o.feats?.includes('cautivo')) {
    shift(c, 'clanes', 1, 0);
    news.push('El cimmerio al que no mataste ha vuelto a su aldea. Allí se dice tu nombre.');
  }
  if (first && o.feats?.includes('presos')) {
    shift(c, 'cuervos', 1, 0);
    news.push('Los que sacaste de las celdas eran gente del Maul. Los Cuervos lo saben.');
  }
  const crown = c.stage === 'rey';
  if (crown && o.spells) {
    shift(c, 'pueblo', -Math.min(3, o.spells * 2), 0);
    news.push('Tus hombres te vieron leer un pergamino. El pueblo no quiere un rey hechicero.');
  }
  const kept = [...before.bag];
  const found = c.bag.filter((i) => { const at = kept.indexOf(i); if (at >= 0) kept.splice(at, 1); return at < 0; });
  if (found.length) news.push(`En la bolsa te llevas: ${found.map((i) => ITEMS[i].name.toLowerCase().replace(/ (set|xuthal)$/, (m) => ` ${m[1]!.toUpperCase()}${m.slice(2)}`)).join(' y ')}.`);
  for (const f of factionsOf(c)) {
    const now = attitudes(c, f);
    const { name } = FACTIONS[f];
    if (now.includes('precio') && !was[f].includes('precio')) news.push(f === 'pueblo' ? `${name}: te da la espalda.` : crown ? `${name}: conspiran contra ti.` : `${name}: hay precio a tu cabeza.`);
    if (!now.includes('precio') && was[f].includes('precio')) news.push(f === 'pueblo' ? `${name}: vuelve a escucharte.` : crown ? `${name}: ya no conspiran.` : `${name}: retiran el precio a tu cabeza.`);
    if (now.includes('contratan') && !was[f].includes('contratan')) news.push(crown ? `${name}: de tu lado.` : `${name}: ahora quieren contratarte.`);
    if (now.includes('temen') && !was[f].includes('temen')) news.push(f === 'pueblo' ? `${name}: ahora te teme.` : `${name}: ahora te temen.`);
  }
  const last = nodesOf(c).find((n) => n.last)!;
  if (!isOpen(before, last.id) && isOpen(c, last.id)) news.push({ ladron: 'Ya sabes cómo entrar en la torre.', mercenario: 'Los dos reinos quieren que mandes el asalto a la fortaleza.', rey: 'Mientras luchabas, Arpello se ha sentado en tu trono.' }[c.stage]);
  c.log = [...news, ...c.log].slice(0, MAX_LOG);
  return { campaign: c, first, pay, news };
}

/** Qué se juega con el jefe de rodillas: una pista por cada botón. Lo cumplen `settle`, `setupRaid` y `COMPANIONS`. */
const STAKES: Partial<Record<LevelId, Record<Fate, string>>> = {
  callejon: { killed: 'La Guardia peleará con menos ganas, pero irá a por ti', spared: 'Te deberá un favor, y es hombre de palabra' },
  caravana: { killed: 'Los Cuervos, sin jefe, se quebrarán antes. Irán a por ti', spared: 'Los Cuervos pagan sus deudas' },
  mazmorras: { killed: 'Menos muertos se levantarán en la torre', spared: 'Sabe cómo cansar a Yara' },
  aldea: { killed: 'La Compañía del Lobo peleará con menos ganas', spared: 'Dejará al general. Quizá luche por ti' },
  puente: { killed: 'Los suyos se quebrarán antes, y no lo olvidarán', spared: 'Pagará su deuda en la fortaleza' },
  foso: { killed: 'Tu espada se pagará más cara', spared: 'Irá derecho a la fortaleza' },
  fortaleza: { killed: 'La Compañía del Lobo se acaba con él', spared: 'La Compañía será tuya, y él también' },
  alcoba: { killed: 'Los conjurados pelearán con menos ganas. Los nobles te temerán', spared: 'Dará nombres: menos traidores en palacio' },
  shamar: { killed: 'Koth, sin rey, se quebrará antes', spared: 'Un rescate, y parte de Koth vuelve a casa' },
  trono: { killed: 'Los nobles te temerán', spared: 'Vivirá encerrado, y firmando como rey' },
};
export function stakes(c: Campaign, id: LevelId): Record<Fate, string> {
  if (c.done[id] === undefined) return STAKES[id] ?? { killed: '', spared: '' };
  // Lo que cambia el mapa se decidió la primera vez; el trato con su bando, cada vez.
  return nodeOf(id).owner || nodeOf(id).bids ? { killed: 'Te odiarán más', spared: 'Te mirarán mejor' } : { killed: '', spared: '' };
}

/** A los hechiceros no se les perdona, así que rematarlos no es crueldad. */
const canPardon = (id: LevelId): boolean => id !== 'torre' && id !== 'shamu';

/** Cómo se cuenta tu historia: lo que decidiste en las tres etapas. */
export function epilogue(c: Campaign): string[] {
  const out: string[] = [];
  const tell = (id: LevelId, killed: string, spared: string): void => { const f = c.done[id]; if (f) out.push(f === 'killed' ? killed : spared); };
  tell('trono', 'Nadie más ha vuelto a sentarse en tu sitio.', 'Lo que fue Arpello vive en una torre sin ventanas al camino. Todavía firma como rey.');
  tell('callejon', 'En Zamora aún hay una patrulla que jura encontrarte. Ya no recuerdan por qué.', 'En una taberna de Zamora, un capitán viejo cuenta que un rey le perdonó la vida. Nadie le cree.');
  tell('fortaleza', 'De la Compañía del Lobo queda una bandera en tu salón.', 'Ulmar guarda tu frontera norte con los que fueron sus lobos.');
  tell('shamar', 'Koth sigue buscando rey.', 'Strabonus no ha vuelto a cruzar el río.');
  out.push(is(c, 'pueblo', 'precio') ? 'En Tarantia, el pueblo cierra las puertas cuando pasas.'
    : is(c, 'pueblo', 'contratan') ? 'En Tarantia, el pueblo te saluda por tu nombre, sin títulos.'
    : is(c, 'pueblo', 'temen') ? 'En Tarantia se callan cuando pasas.' : 'En Tarantia discuten si eres mejor que el anterior. Casi siempre ganas.');
  out.push('Hay noches en que cambiarías la corona por una espada vieja y un muro que trepar.');
  return out;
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
  mazmorras: [arms('dagger'), wear('brazales'), { id: 'presos', kind: 'Reputación', name: 'Dejar las rejas abiertas', hint: 'Aquí no vuelven a encerrar a nadie, y se hablará bien de ti en los dos bandos.', favor: 1 }],
  torre: [],
  aldea: [arms('mace'), wear('cota'), { id: 'cosecha', kind: 'Vino', name: 'La bodega de la aldea', hint: '3 odres.', wine: 3 }],
  puente: [arms('greatsword'), wear('paves'), { id: 'peaje', kind: 'Oro', name: 'El peaje del puente', hint: '80 de oro.', gold: 80 }],
  foso: [{ id: 'gladiador', kind: 'Aliado', name: 'La llave del gladiador', hint: 'Lucha contigo siempre que quieras, sin cobrar.', sworn: 'gladiador' }, wear('piel'), { id: 'fama', kind: 'Reputación', name: 'Tu nombre en la arena', hint: 'Los dos reinos te miran mejor.', favor: 2 }],
  fortaleza: [],
  alcoba: [arms('axe'), wear('coraza'), { id: 'conjura', kind: 'Oro', name: 'El oro de los conjurados', hint: '100 de oro.', gold: 100 }],
  shamar: [arms('greatsword'), wear('estandarte'), { id: 'murallas', kind: 'Reputación', name: 'Reparar la ciudad', hint: 'Los nobles y el pueblo te miran mejor.', favor: 2 }],
  shamu: [arms('mace'), wear('paves'), { id: 'campamento', kind: 'Vino', name: 'Las carretas del enemigo', hint: '3 odres.', wine: 3 }],
  trono: [],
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

export type Good = 'wine' | 'repair' | 'tax' | `item:${ItemId}` | `bribe:${FactionId}` | `hire:${CompanionId}`;

/** El vino lo vende un bando y la forja es del otro. Cada uno cobra según te mire. */
const seller = (c: Campaign, good: 'wine' | 'repair'): FactionId => factionsOf(c)[good === 'wine' ? 1 : 0];
const BASE = { wine: 15, repair: 20 } as const;
const BRIBE = 40;

/** Lo que trae el mercader de Estigia en cada etapa. */
const WARES: Readonly<Record<StageId, readonly ItemId[]>> = { ladron: ['veneno', 'loto'], mercenario: ['veneno', 'loto', 'set'], rey: ['veneno', 'loto', 'set', 'fuego'] };
export const waresOf = (c: Campaign): readonly ItemId[] => WARES[c.stage];

/** Lo que se saca de golpe subiendo los impuestos. */
export const TAX = 60;

export function price(c: Campaign, good: Good): number {
  if (good === 'tax') return 0;
  // Al mercader le da igual quién seas.
  if (good.startsWith('item:')) return ITEMS[good.slice(5) as ItemId].price ?? 0;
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
  if (good.startsWith('item:')) {
    if (!waresOf(c).includes(good.slice(5) as ItemId)) return 'No lo tiene';
    if (c.bag.length >= BAG) return 'Solo caben dos en la bolsa';
  }
  if (good === 'tax' && c.stage !== 'rey') return 'No eres rey';
  if (good === 'tax' && c.taxed) return 'Ya los has subido. Espera a la próxima incursión';
  if (good === 'repair') {
    if (c.weapon === 'sword') return 'Tu espada vieja no se mella. Es para las armas que ganes';
    if ((c.uses ?? 0) >= WEAPONS[c.weapon].uses) return 'Está como nueva';
  }
  if (good.startsWith('hire:')) {
    const who = good.slice(5) as CompanionId;
    if (c.companion === who) return 'Va contigo en la próxima';
    if (!COMPANIONS[who].when(c)) return 'No está aquí';
  }
  if (good.startsWith('bribe:') && c.standing[good.slice(6) as FactionId].favor >= 0) return 'No tienen nada contra ti. Sirve cuando te cobran de más o mandan a alguien a por ti';
  return c.gold < price(c, good) ? 'No te llega el oro' : null;
}

export function buy(before: Campaign, good: Good): Campaign {
  if (refusal(before, good)) return before;
  const c = structuredClone(before);
  c.gold -= price(before, good);
  if (good === 'wine') c.wine++;
  else if (good === 'tax') { c.gold += TAX; c.taxed = true; shift(c, 'pueblo', -2, 0); }
  else if (good === 'repair') c.uses = WEAPONS[c.weapon].uses;
  else if (good.startsWith('item:')) c.bag.push(good.slice(5) as ItemId);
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
/** Lo que llevan encima los de esas peleas. */
const coinsIn = (id: LevelId, from: number, to: number): number =>
  LEVELS[id].encounters.slice(from, to).filter((e) => !e.stealth).flatMap((e) => e.foes).reduce((n, f) => n + (KINDS[f.kind].coins ?? 0), 0);

/** Para quien prueba el juego: el callejón, desde la pelea `n`, con las monedas de las anteriores. No hace retroceder a nadie. */
export function skipTo(c: Campaign, n: number): Campaign {
  const at = Math.min(Math.floor(n) - 1, LEVELS.callejon.encounters.length - 1);
  if (!(at > 0) || c.stage !== 'ladron' || c.done.callejon || (c.halfway && (c.halfway.id !== 'callejon' || c.halfway.at >= at))) return c;
  const paid = c.searched.callejon ?? 0;
  return { ...c, gold: c.gold + coinsIn('callejon', paid, at), halfway: { id: 'callejon', at }, searched: { ...c.searched, callejon: Math.max(paid, at) } };
}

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
  const searched: Campaign['searched'] = {};
  for (const n of NODES) {
    const at = num(rec(r.searched)[n.id], 0, LEVELS[n.id].encounters.length, 0);
    if (at > 0) searched[n.id] = at;
  }
  const left = rec(r.halfway);
  const lost = NODES.find((n) => n.id === left.id);
  const broken = (Array.isArray(left.broken) ? left.broken : []).filter((i): i is number => Number.isInteger(i) && i >= 0 && i < 12).slice(0, 12);
  const falls = num(left.falls, 0, 99, 0);
  const marks = (Array.isArray(left.marks) ? left.marks : []).filter((m): m is string => typeof m === 'string' && /^[a-z0-9]{1,12}@\d$/.test(m)).slice(0, 40);
  // Partidas de antes de que las peleas pagaran: se abona lo ya peleado.
  let owed = 0;
  if (lost && r.searched === undefined && r.stage !== 'rey' && !done[lost.id]) {
    const past = Math.min(num(left.at, 0, 9, 0), LEVELS[lost.id].encounters.length);
    owed = coinsIn(lost.id, 0, past);
    if (past) searched[lost.id] = past;
  }
  return {
    version: 1,
    halfway: lost && (num(left.at, 0, 9, 0) > 0 || broken.length || falls) ? { id: lost.id, at: Math.min(num(left.at, 0, 9, 0), LEVELS[lost.id].encounters.length - 1), ...(broken.length && { broken }), ...(falls && { falls }), ...(marks.length && { marks }) } : null,
    searched,
    stage: r.stage === 'rey' || r.stage === 'mercenario' ? r.stage : 'ladron',
    gold: num(r.gold, 0, 9999, base.gold) + owed,
    wine: num(r.wine, 0, MAX_WINE, base.wine),
    weapon,
    uses: weapon === 'sword' ? null : num(r.uses, 1, WEAPONS[weapon].uses, WEAPONS[weapon].uses),
    gear: (Object.keys(GEAR) as GearId[]).filter((g) => Array.isArray(r.gear) && r.gear.includes(g)),
    bag: (Array.isArray(r.bag) ? r.bag : []).filter((i): i is ItemId => typeof i === 'string' && Object.hasOwn(ITEMS, i)).slice(0, BAG),
    companion: COMPANION_IDS.find((id) => id === r.companion) ?? null,
    sworn: COMPANION_IDS.filter((id) => Array.isArray(r.sworn) && r.sworn.includes(id)),
    standing, done,
    raids: num(r.raids, 0, 9999, 0),
    broken: REALMS.find((f) => f === r.broken) ?? null,
    taxed: r.taxed === true,
    pending: NODES.find((n) => n.id === r.pending && done[n.id] && OFFERS[n.id].length)?.id ?? null,
    log: Array.isArray(r.log) ? r.log.filter((t): t is string => typeof t === 'string').map((t) => rename(t).slice(0, 200)).slice(0, MAX_LOG) : [],
    // Quien ya venía jugando no vuelve a la escuela.
    taught: typeof r.taught === 'boolean' ? r.taught : r.stage === 'rey' || r.stage === 'mercenario' || num(r.raids, 0, 9999, 0) > 0 || Object.keys(done).length > 0 || Object.keys(searched).length > 0,
    told: (Array.isArray(r.told) ? r.told : []).filter((t): t is string => typeof t === 'string').map((t) => t.slice(0, 20)).slice(0, 20),
  };
}
