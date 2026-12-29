import type { Pattern } from './patterns';
import type { Level } from './levels';
import type { Side, Tuning } from './tuning';

export type Kind =
  | 'hero' | 'guard' | 'bandit' | 'brute' | 'captain'
  | 'archer' | 'cultist' | 'undead' | 'hunter'
  | 'chief' | 'priest' | 'sorcerer'
  | 'soldier' | 'clansman' | 'merc' | 'wolf' | 'torcher'
  | 'lieutenant' | 'knight' | 'warlord' | 'ape' | 'general' | 'gate'
  | 'outlaw' | 'overlord' | 'warlock' | 'usurper' | 'severed'
  | 'fiend' | 'iron' | 'naga' | 'spider';
export type AttackId =
  | 'light' | 'heavy' | 'roll' | 'leap' | 'whirl' | 'cry' | 'slash' | 'stab' | 'smash' | 'cut' | 'sweep' | 'execute'
  | 'claw' | 'pierce' | 'shoot' | 'throwKnife' | 'serpents' | 'bolt' | 'eruption'
  | 'bash' | 'chop' | 'bite' | 'burn' | 'charge' | 'pound' | 'signal' | 'swoop'
  | 'pounce' | 'rake' | 'hammer' | 'cuff' | 'ram' | 'tail' | 'fang' | 'drop' | 'sting' | 'silk';
/** Magia robada y venenos: se gastan al usarlos. */
export type ItemId = 'xuthal' | 'loto' | 'veneno' | 'set' | 'fuego';
export type WeaponId = 'sword' | 'axe' | 'spear' | 'dagger' | 'mace' | 'greatsword';

export type State =
  | 'idle' | 'walk' | 'sneak' | 'attack' | 'block' | 'dodge' | 'stagger' | 'down' | 'drink' | 'use'
  | 'reach' | 'grab' | 'held' | 'finish' | 'finished' | 'mercy'
  | 'surrender' | 'kneel' | 'dead' | 'out' | 'gone'
  /** Con las manos ocupadas: registrar, abrir, apagar. */
  | 'toil';

/** Lo que el rey manda a los suyos. */
export type Order = 'follow' | 'charge' | 'hold';

/** Lo que se viene a hacer en una incursión. */
export type GoalId = 'paga' | 'sacos' | 'sigilo' | 'granero' | 'antorchas' | 'puerta' | 'estandarte' | 'jefe'
  | 'bolsa' | 'aviso' | 'orilla' | 'cuerno' | 'rio' | 'hombres' | 'rondas' | 'publico' | 'cautivo'
  | 'salida' | 'llaves' | 'cosas' | 'presos' | 'corazon' | 'fuegos'
  | 'porton' | 'catapultas' | 'muralla' | 'guardia' | 'puertas' | 'arnes' | 'altar' | 'fosa' | 'sala' | 'leales' | 'clemencia' | 'rostro';
export type GoalState = 'open' | 'done' | 'lost';

/** Algo que se hace con las manos y cuántos fotogramas pide. */
export interface Chore { id: string; x: number; z: number; need: number }
/**
 * Un carro o una tienda que registrar, y a qué pelea pertenece. Lo demás que pide las manos lleva `kind`: una celda cerrada, la puerta
 * tras la que guardan tus cosas, un fuego de brujo que apagar, el Corazón del Elefante, una catapulta, la escalera de la muralla, una puerta
 * que atrancar, la armadura, una fosa abierta, una puerta con leales detrás o un escudo tapado. Los de `HOT`, también en plena pelea.
 * `when`: solo durante su pelea, o desde que empieza.
 */
export interface Spot extends Chore { of: number; gold?: number; kind?: SpotKind; when?: 'fight' | 'after' }
export type SpotKind = 'cell' | 'gear' | 'fire' | 'heart' | 'engine' | 'stair' | 'bar' | 'armour' | 'grave' | 'loyal' | 'mirror';

export type Mood = 'firm' | 'doubt' | 'flee' | 'surrender';

export interface Fighter {
  id: number;
  kind: Kind;
  /** Encuentro al que pertenece; -1 para el héroe. */
  encounter: number;
  x: number;
  /** Profundidad: 0 al fondo del callejón, DEPTH delante. */
  z: number;
  vx: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  stamina: number;
  /** Fotogramas desde el último gasto de estamina. */
  rested: number;
  exhausted: boolean;
  shield: number;
  state: State;
  /** Fotogramas en el estado actual. */
  t: number;
  /** Duración de los estados con final fijo (aturdido, en el suelo). */
  duration: number;
  attack: AttackId | null;
  /** Variante del golpe ligero, para la animación. */
  swing: number;
  /** Fotograma del último golpe ligero, para encadenar variantes. */
  swungAt: number;
  hitIds: number[];
  /** Golpes ligeros seguidos recibidos y tiempo desde el último. */
  hitsTaken: number;
  sinceHit: number;
  /** Aguanta golpes ligeros sin aturdirse. */
  armor: number;
  /** Invulnerable. */
  safe: number;
  /** Sale despedido y arrolla a otros. */
  thrown: boolean;
  /** A quién sujeta, o quién le sujeta. */
  partner: number | null;
  morale: number;
  /** Moral de partida, ya con lo que el mapa le haya quitado. */
  baseMorale: number;
  mood: Mood;
  cooldown: number;
  engaged: number;
  drift: number;
  /** Su sitio en el corro: por qué lado de su presa (0, aún sin sitio), a qué distancia y por qué calle. */
  flank: 1 | -1 | 0;
  stand: number;
  lane: number;
  /** Distancia caminada, para animar los pasos. */
  walked: number;
  /** Ya sabe que estás ahí. */
  aware: boolean;
  /** 0 a 1: cuánto le falta para verte. */
  suspicion: number;
  /** Puesto que vigila y si se pasea. */
  post: number;
  patrols: boolean;
  /** Reloj de la ronda. */
  round: number;
  /** Muerto que ya se ha levantado una vez. */
  risen: boolean;
  /** Se había rendido antes de salir corriendo: cuenta como perdonado. */
  yielded?: boolean;
  /** Copia del hechicero: se deshace al tocarla. */
  illusion: boolean;
  /** Pasos ya dados por un jefe (llamar refuerzos, copias...). */
  stage: number;
  /** La serie que tiene entre manos, por qué golpe va, y cuántas lleva dadas (de 100 en adelante, las de la segunda parte). */
  combo: Pattern | null;
  beat: number;
  turn: number;
  /** En qué fotograma la empezó. */
  since: number;
  /** Le han cortado una serie de un mazazo: la siguiente no se la cortan. */
  wise: boolean;
  /** Fotogramas que le quedan vendido: todo lo que le entre duele más. */
  bare: number;
  /** Lucha a tu lado. */
  ally: boolean;
  /** Compañero contratado: si cae, se levanta al acabar la pelea. */
  companion: boolean;
  /** A quién ha elegido un enemigo; 0 es el héroe. */
  prey: number;
  /** Altura a la que flota, en píxeles de mundo. */
  lift: number;
  /** Metido en las sombras: ni se le ve ni se le toca. */
  hidden: boolean;
  /** Fotogramas de veneno en la sangre. */
  poison: number;
  /** Lo que se le cae cuando deja de pelear. */
  carries: ItemId | null;
  /** Quien no ve: dónde te oyó por última vez. */
  heard: { x: number; z: number } | null;
  /** Ya le has vaciado la bolsa. */
  robbed?: boolean;
  /** Corre a lo suyo, con la antorcha o con el aviso: no se para a pelear si no le obligan. */
  runs?: boolean;
  /** Toca el cuerno: mientras lo haga, caen flechas. */
  calls?: boolean;
  /** Pelea porque le obligan: vencido, se rinde, y lo que sea de él lo decides tú. */
  captive?: boolean;
  /** Ha caído al río: ni cuerpo ni bolsa. */
  overboard?: boolean;
  /** Viene a tirar el estandarte, no a por ti. */
  hunts?: boolean;
  /** Se ha dormido en la guardia: no ve, pero oye. */
  dozes?: boolean;
  /** Lleva las llaves de las celdas al cinto. */
  keys?: boolean;
  /** Se marcha, hasta aquí: los presos no se quedan. */
  leaves?: number;
  /** Viene por una sola pelea. */
  guest?: boolean;
  /** Lleva el estandarte: no pelea, y hay que llevarlo entero. */
  bearer?: boolean;
  /** De tu guardia, encerrado por no servir a otro: no es de la tropa que trajiste. */
  sworn?: boolean;
}

export interface Input {
  x: number;
  z: number;
  block: boolean;
  light: boolean;
  heavy: boolean;
  dodge: boolean;
  grab: boolean;
  drink: boolean;
  order: boolean;
  item: boolean;
  cry: boolean;
}

export type Action = 'light' | 'heavy' | 'dodge' | 'grab' | 'drink' | 'item' | 'cry';

/** Quién lo ha soltado y en qué serie, para poder contarlo al caer. */
export interface Source { kind: Kind; combo?: string }

export interface Projectile {
  id: number;
  kind: 'arrow' | 'knife' | 'bolt' | 'silk' | 'axe';
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  life: number;
  /** La lanzó un aliado: solo hiere a enemigos. */
  ally: boolean;
  by?: Source;
  /** De quién es, si vuelve a él: el hacha de Murtagh y los orbes de Tsotha-lanti. */
  owner?: number;
  /** El hacha ya viene de vuelta; el orbe ya ha ido y venido una vez. */
  back?: boolean;
  /** Ya te ha dado en este viaje. */
  struck?: boolean;
  /** Salió con otros a la vez: si uno te da, los demás ya no. */
  pack?: number;
  /** Devuelto: va contra quien lo soltó. */
  mine?: boolean;
}

/** Lo que brota del suelo o cae del cielo: avisa, estalla y se apaga. */
export interface Hazard {
  id: number;
  kind: 'serpent' | 'fire' | 'arrows' | 'quake' | 'lotus' | 'blaze';
  x: number;
  z: number;
  /** Fotogramas desde que apareció; negativo si aún espera su turno. */
  t: number;
  damage: number;
  hit: boolean;
  /** La has soltado tú: va contra los demás. */
  mine?: boolean;
  /** La antorcha: desde dónde viene por el aire, y cuándo te quemó por última vez. */
  from?: { x: number; z: number };
  burnt?: number;
  /** A quién sigue por debajo del suelo. */
  prey?: number;
  /** A quiénes ha dado ya, cuando puede dar a varios. */
  struck?: number[];
  by?: Source;
  /** Quién las pidió: si pisa donde caen, también le dan. */
  owner?: number;
}

/** Algo que ha quedado en el suelo. */
export interface Drop {
  item: ItemId;
  x: number;
  z: number;
  t: number;
  /** Ya se ha avisado de que no cabe. */
  told: boolean;
}

/** Lo que enseña la primera pelea, por orden. */
export type LessonId = 'move' | 'light' | 'heavy' | 'block' | 'counter' | 'dodge' | 'roll' | 'two';
export interface Lesson {
  step: LessonId;
  /** Fotogramas con el consejo a la vista. */
  t: number;
  /** 0 hasta que sale; luego, cuánto hace. */
  done: number;
  count: number;
  mark: number;
  /** Veces que le han dado mientras lo intentaba, y rato que lleva haciendo otra cosa. */
  misses: number;
  stray: number;
  /** Lecciones que ha dejado pasar. */
  lapses: number;
}

/** Cómo te ha entrado un golpe: de frente, por la espalda, a medio gesto tuyo, sin aliento o con magia, que no se para. */
export type Hurt = 'front' | 'back' | 'open' | 'spent' | 'magic';

/** Por qué no se deja agarrar: lleva escudo, es un jefe entero o no hay por dónde. */
export type Refusal = 'shield' | 'boss' | 'beast';

/** Por qué lo que tienes cerca no se puede tocar aún: estás lejos, demasiado delante, sin llaves, con gente encima o no es el momento. */
export type Snag = 'far' | 'deep' | 'keys' | 'foes' | 'later';

type At = { x: number; z: number };
export type SimEvent =
  | { type: 'swing'; id: number; attack: AttackId } & At
  | { type: 'hit'; id: number; dir: 1 | -1; damage: number; heavy: boolean; by?: Kind; from?: number; how?: Hurt; combo?: string } & At
  | { type: 'block' | 'clang' | 'guardBreak' | 'shieldBreak'; id: number; dir: 1 | -1; from?: number; heavy?: boolean } & At
  | {
    type: 'finisher' | 'death' | 'surrender' | 'flee' | 'doubt' | 'grab' | 'throw' | 'fall' | 'dodge' | 'exhausted' | 'kneel' | 'mercy'
    | 'robbed' | 'keys' | 'raised' | 'alarm' | 'drink' | 'drunk' | 'noWine' | 'sated' | 'spilt' | 'weaponBreak' | 'collapse' | 'rise' | 'summon' | 'blink' | 'vanish' | 'cast' | 'shove'
    | 'order' | 'reinforced' | 'fallen' | 'howl' | 'signal' | 'thud' | 'gateBreak' | 'wardHit' | 'wardLost' | 'behead'
    | 'fiend' | 'lurk' | 'emerge' | 'crack' | 'molten' | 'mend' | 'unmask' | 'climb' | 'webbed' | 'respite'
    | 'turned' | 'quiet' | 'crash' | 'climbs' | 'sworn'
    | 'wheel' | 'caught' | 'returned' | 'early'
    | 'cry' | 'furious' | 'notYet' | 'cantDrink' | 'noItem' | 'noTarget' | 'asleep' | 'dazed' | 'fester';
    id: number;
  } & At
  | { type: 'found' | 'spill' | 'full' | 'swap' | 'use'; id: number; item: ItemId } & At
  /** Un jefe empieza una serie, o queda vendido al fallarla. */
  | { type: 'pattern'; id: number; shout: string } & At
  | { type: 'bare'; id: number } & At
  | { type: 'refused'; id: number; why: Refusal } & At
  | { type: 'snag'; id: number; why: Snag } & At
  | { type: 'coins'; id: number; gold: number } & At
  | { type: 'erupt'; kind: Hazard['kind'] } & At
  /** Un objetivo se cumple, se pierde o, `late`, se complica. */
  | { type: 'goal'; goal: GoalId; state: GoalState | 'late' }
  | { type: 'took'; id: number; spot: string; gold: number; kind?: SpotKind } & At
  /** Los presos que has soltado llegan a la pelea. */
  | { type: 'riot'; id: number; men: number } & At
  /** `doused`: menos fuego. `slipped`: uno de las antorchas ha pasado. `wall`: tiran desde la muralla. */
  | { type: 'doused' | 'slipped' | 'wall'; id: number } & At
  /** `warns`: uno echa a correr con el aviso. `splash`: al río. `freed`: el gladiador se pone a tu lado. `bored`: el público pide otro lobo. */
  | { type: 'warns' | 'splash' | 'freed' | 'bored'; id: number } & At
  /** El público te tira algo: vino, lo que haya a mano y, al final, oro. */
  | { type: 'gift'; id: number; gift: 1 | 2 | 3 } & At
  | { type: 'learnt'; step: LessonId }
  | { type: 'schooled' }
  | { type: 'guest'; id: number; ally: boolean; line: string } & At
  | { type: 'encounter'; index: number }
  | { type: 'clear'; index: number; unseen: boolean };

/** `prowl`: hay enemigos delante que aún no te han visto. */
export type Phase = 'walk' | 'prowl' | 'fight' | 'choice' | 'dead' | 'end';

/** Una pelea a medias: a quién le rompiste el escudo, por orden de entrada, cuántas veces has caído y cuánto le queda, de cien, a la puerta que estabas tirando. */
export interface Begun { broken: readonly number[]; falls: number; door?: number }

/** Alguien de tu pasado que se presenta en la pelea `at`: con los tuyos o en tu contra. */
export interface Guest { at: number; kind: Kind; ally: boolean; line: string }

/** Lo que llevas puesto y lo que el mapa ha cambiado antes de entrar. */
export interface Setup {
  weapon: WeaponId;
  /** Golpes que aguanta el arma antes de romperse. */
  uses: number;
  maxHp: number;
  /** Cuánto cuesta parar golpes (1 es lo normal). */
  blockCost: number;
  /** Lo mismo, solo con el escudo en la mano. */
  shieldCost: number;
  /** Cuánto cansa rodar y lo deprisa que se anda (1 es lo normal). */
  dodgeCost: number;
  pace: number;
  /** Alcance de la vista enemiga (1 es lo normal). */
  sight: number;
  wine: number;
  /** Moral de cada bando; lo que falte vale 1. */
  morale: Partial<Record<Side, number>>;
  /** Un cazarrecompensas va a por ti. */
  hunter: boolean;
  /** Encuentros con un enemigo menos. */
  fewerFoes: boolean;
  bossHp: number;
  /** Etapa de mercenario: lleva escudo y no se agacha. */
  veteran: boolean;
  /** Etapa de rey: manda a los suyos con órdenes. */
  king: boolean;
  /** Sin escudo ni armadura: te han sacado de la cama. */
  bare: boolean;
  /** Compañero contratado para esta incursión. */
  companion: Kind | null;
  companionHp: number;
  guests: readonly Guest[];
  /** Tropa del reino que paga. */
  squad: Kind | null;
  /** Cuántos luchan a la vez y cuántos hay en total para cubrir bajas. */
  squadSize: number;
  reserve: number;
  /** Vida de la tropa (1 es lo normal). */
  squadHp: number;
  /** Hay un hechicero vivo que levanta muertos para el usurpador. */
  sorcery: boolean;
  /** Reino contra el que se lucha, donde el nivel deja elegir. */
  against: 'corona' | 'clanes';
  /** Lo que queda de la puerta de la fortaleza (1 es entera). */
  gate: number;
  /** Lo que llevas en la bolsa. */
  bag: readonly ItemId[];
  /** Lo que te quitaron al encerrarte, y que está en algún sitio. */
  stash: Pick<Setup, 'weapon' | 'uses' | 'wine' | 'bag'> | null;
  /** Queda algo por encontrar: solo la primera vez. */
  finds: boolean;
  /** Peleas de esta incursión cuyas monedas ya se cobraron. */
  searched: number;
  /** Lo que ya habías hecho en la pelea por la que se retoma. */
  kept: { at: number } & Begun | null;
  /** Lo que ya se había conseguido o perdido, si se retoma. */
  marks: readonly string[];
  /** La primera pelea enseña a pelear. */
  tutorial: boolean;
  /** Primera incursión: los enemigos avisan con más tiempo en las primeras peleas. */
  novice: boolean;
}

/** Lo que hay que defender. */
export interface Ward {
  x: number; z: number; hp: number; maxHp: number;
  /** Lo que aún arde: se come otro tanto si nadie lo apaga. */
  fire: number;
}

/** Una piedra en el aire: de dónde sale, contra qué va (`null`, las almenas) y cuánto lleva. */
export interface Boulder { x: number; to: number | null; t: number }

export interface Stats {
  frames: number; deaths: number; finished: number; killed: number; fled: number; hitsTaken: number; robbed: number; unseen: number;
  /** Hombres tuyos que han caído. */
  lost: number;
  /** De esos, los que no eran de la tropa elegida: quien llevaba el estandarte y los guardias a los que has soltado. */
  others: number;
  /** Veces que ha caído tu compañero. */
  felled: number;
  /** Pergaminos leídos. */
  spells: number;
  /** Monedas recogidas en las peleas ganadas. */
  purse: number;
}

export interface World {
  tuning: Tuning;
  level: Level;
  setup: Setup;
  rng: number;
  frame: number;
  hitstop: number;
  shake: number;
  camX: number;
  boulder: Boulder | null;
  /** Donde se clava la cámara durante la pelea. */
  lockX: number;
  /** El cazarrecompensas ronda este encuentro y aún no ha entrado. */
  stalked: boolean;
  /** Dónde se plantó la cámara al empezar la pelea: `lockX` se corre desde aquí. */
  arena: number;
  hero: Fighter;
  weapon: WeaponId;
  uses: number;
  wine: number;
  /** Fotogramas de borrachera acumulados. */
  drunk: number;
  /** Fotogramas que le quedan al héroe enredado en seda. */
  webbed: number;
  bag: ItemId[];
  /** Lo que tiene en la mano mientras lo usa. */
  using: ItemId | null;
  drops: Drop[];
  /** Golpes que le quedan al veneno de la hoja. */
  venom: number;
  /** Vida que se han cobrado los pergaminos. */
  scar: number;
  /** Veces que se ha caído en la pelea actual. */
  falls: number;
  /** 0 a 100: llena, da para un grito de guerra. */
  fury: number;
  /** Fotogramas que a los tuyos les dura el grito. */
  heart: number;
  /** Fotogramas desde que acabó la última voltereta. */
  rolled: number;
  foes: Fighter[];
  allies: Fighter[];
  /** La última orden del rey, y dónde se planta quien aguanta. */
  order: Order;
  rally: number;
  /** Lo contento que está el público de la arena, de 0 a 100, y lo último que ha visto. */
  crowd: number;
  tricks: string[];
  /** Hombres que quedan por entrar. */
  reserve: number;
  ward: Ward | null;
  /** Lo que queda por registrar, lo ya ocurrido y cómo iba cada objetivo la última vez que se miró. Lo llevan `goals.ts` y `chores.ts`. */
  spots: readonly Spot[];
  marks: string[];
  goals: Partial<Record<GoalId, GoalState | 'late'>>;
  effort: Record<string, number>;
  shots: Projectile[];
  hazards: Hazard[];
  /** Encuentro actual o el siguiente por empezar. */
  encounter: number;
  phase: Phase;
  phaseT: number;
  ending: 'killed' | 'spared' | null;
  buffer: { action: Action; ttl: number } | null;
  blockHeld: boolean;
  /** A quién va el golpe que está dando el héroe. */
  aim: number | null;
  /** Fotogramas desde que se bajó la guardia. */
  guard: number;
  events: SimEvent[];
  nextId: number;
  /** Lo que se llevaba al empezar el encuentro, para reintentarlo igual. */
  checkpoint: { weapon: WeaponId; uses: number; wine: number; ward: number; reserve: number; lost: number; others: number; felled: number; bag: ItemId[]; venom: number; scar: number; fury: number; spells: number; crowd: number; drops: Drop[] };
  stats: Stats;
  /** Lo que se está enseñando, si es que se enseña. */
  lesson: Lesson | null;
}
