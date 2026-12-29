import type { AttackId, Fighter, Kind } from './types';

/**
 * Los jefes que se aprenden: pelean en series fijas y siempre en el mismo orden.
 * Cada serie empieza con una postura y un grito que no se repiten en otra, y al fallarla el jefe queda vendido.
 */
export interface Beat {
  attack: AttackId;
  /** Lo que tarda de más: quien rueda por reflejo sale de la voltereta cuando llega el golpe. */
  hold?: number;
  /** Amago: a estos fotogramas lo suelta sin dar y pasa al siguiente. */
  feint?: number;
  /** Mientras lo arma cambia de sitio: te cruza y queda a tu espalda, o salta atrás si estás encima. */
  go?: 'past' | 'away';
  /** Corre hasta dar contigo o con la pared. */
  run?: true;
  /** Un rezo: si llega al final, trae a otro muerto y lo cura; si le das antes, se corta. */
  chant?: true;
  /** Baja la guardia y provoca: a quien pica le responde con `riposte`. */
  bait?: true;
  /** En una serie a ciegas, este lo da hacia el otro lado. */
  turns?: true;
  /** Aparece con dos copias. */
  mirror?: true;
  /** Lanza el hacha y no puede hacer nada hasta que vuelva. */
  waits?: true;
}

/** Lo que hay que hacer para abrirlo, si no basta con que falle. Lo resuelve `tricks.ts`. */
export type Key = 'parry' | 'behind' | 'arrows' | 'chant' | 'mirror' | 'return' | 'crash' | 'axe';

export interface Pattern {
  id: string;
  /** Lo que grita al empezar. */
  shout: string;
  beats: readonly Beat[];
  /** Cuánto queda vendido si el último golpe no te da. Sin él, la abertura es la recuperación del propio golpe. */
  open?: number;
  /** Con esto, fallar no lo abre: hay que encontrarle el truco. */
  key?: Key;
  /** Ya no se vuelve hacia ti hasta acabarla. */
  blind?: true;
  /** Pega a quien pille, también a los suyos. */
  wild?: true;
  /** Con lo que castiga a quien pica en un `bait`. */
  riposte?: Beat;
  /** Lo que se cuenta a quien cae con ella. */
  tip: string;
}

interface Book {
  /** De los que pelean de lejos: el acero le entra como a cualquiera, y el reto es llegar. */
  frail?: true;
  /** Lo único que le queda cuando le quitan aquello de donde salen sus trucos. */
  spent?: Pattern;
  /** Con lo que contesta a quien le pega de frente en su guardia, aunque no esté en ninguna serie. */
  answer?: Pattern;
  first: readonly Pattern[];
  /** Por debajo de `at`, la segunda parte de la pelea. */
  then?: { at: number; book: readonly Pattern[] };
}

const CAPTAIN: Book = {
  first: [
    { id: 'cuenta', shout: '¡Uno, dos…!', open: 92, beats: [{ attack: 'cut', hold: 14 }, { attack: 'sweep' }, { attack: 'cut', hold: 30 }],
      tip: 'Cuando el capitán cuenta «uno, dos», el tercer tajo llega tarde. No ruedes: aguanta en guardia hasta que caiga, y entonces está vendido' },
    { id: 'rodillas', shout: '¡De rodillas!', open: 84, beats: [{ attack: 'execute', hold: 8 }, { attack: 'sweep', hold: 18 }],
      tip: 'Con «¡De rodillas!» viene un golpe rojo y, detrás, un revés. Rueda en el primero y cúbrete en el segundo' },
  ],
  then: {
    at: 0.5,
    book: [
      { id: 'amago', shout: '¡Quieto ahí!', open: 88, beats: [{ attack: 'execute', feint: 34 }, { attack: 'sweep', hold: 16 }, { attack: 'cut', hold: 30 }],
        tip: 'Con «¡Quieto ahí!» el golpe rojo es mentira. No ruedes: en guardia para los dos tajos de verdad' },
      { id: 'sentencia', shout: '¡Se acabó!', open: 96, beats: [{ attack: 'sweep', hold: 14 }, { attack: 'cut' }, { attack: 'execute', hold: 30 }],
        tip: 'Con «¡Se acabó!» cúbrete en los dos primeros y guarda la voltereta para el último, que es rojo y llega tarde' },
    ],
  },
};

const USURPER: Book = {
  first: [
    { id: 'estocadas', shout: '¡Atrás, bárbaro!', open: 84, beats: [{ attack: 'pierce', hold: 12 }, { attack: 'pierce' }, { attack: 'pierce', hold: 30 }],
      tip: 'Las tres estocadas de Arpello llegan muy lejos: huir hacia atrás no sirve. Aguanta en guardia; la tercera se hace esperar' },
    { id: 'embestidas', shout: '¡Por mi trono!', open: 90, beats: [{ attack: 'charge' }, { attack: 'charge', hold: 8 }],
      tip: 'Con «¡Por mi trono!» embiste dos veces, ida y vuelta. Muévete arriba o abajo para salirte de su línea y espera la segunda' },
    { id: 'corona', shout: '¡La corona es mía!', open: 84, beats: [{ attack: 'execute', feint: 36 }, { attack: 'pierce', hold: 4 }, { attack: 'execute', hold: 16 }],
      tip: 'Con «¡La corona es mía!» el primer golpe rojo es un amago. Cúbrete de la estocada y rueda en el último, que sí cae' },
  ],
};

const NAGA: Book = {
  first: [
    { id: 'coletazo', shout: '', beats: [{ attack: 'tail', hold: 8 }, { attack: 'fang' }],
      tip: 'Cuando la serpiente se enrosca, primero barre con la cola: cúbrete. Luego muerde: rueda, y pégale con la cabeza en el suelo' },
    { id: 'siseo', shout: '', beats: [{ attack: 'fang', feint: 34 }, { attack: 'tail' }, { attack: 'fang', hold: 18 }],
      tip: 'Si la serpiente se yergue y se encoge, el mordisco era un amago: cúbrete de la cola y guarda la voltereta para el de verdad' },
  ],
  then: {
    at: 0.25,
    book: [
      { id: 'torbellino', shout: '', beats: [{ attack: 'tail', hold: 8 }, { attack: 'tail' }, { attack: 'fang', hold: 26 }],
        tip: 'Herida, la serpiente barre dos veces y muerde con retraso. Dos veces en guardia, y rueda solo cuando baje la cabeza' },
      { id: 'siseo', shout: '', beats: [{ attack: 'fang', feint: 30 }, { attack: 'tail' }, { attack: 'fang', hold: 18 }],
        tip: 'Si la serpiente se yergue y se encoge, el mordisco era un amago: cúbrete de la cola y guarda la voltereta para el de verdad' },
    ],
  },
};

const LEAP: Pattern = { id: 'salto', shout: '¡Quieto, rata!', open: 90, beats: [{ attack: 'cut', hold: 10 }, { attack: 'throwKnife', go: 'away', hold: 8 }],
  tip: 'Con «¡Quieto, rata!» El Tuerto da un tajo, salta atrás y lanza un cuchillo. No bajes la guardia al verlo saltar' };

/** El Tuerto: hay que contarle los cuchillos. */
const CHIEF: Book = {
  first: [
    { id: 'tres', shout: '¡Tres para ti!', open: 120, beats: [{ attack: 'throwKnife', go: 'away', hold: 12 }, { attack: 'throwKnife' }, { attack: 'throwKnife', hold: 22 }],
      tip: 'El Tuerto dice cuántos cuchillos va a lanzar. Cúbrete y cuéntalos: con el último, corre a por él, que se queda sin ninguno' },
    LEAP,
  ],
  then: {
    at: 0.55,
    book: [
      { id: 'cinco', shout: '¡Cinco, y todos tuyos!', open: 140, beats: [{ attack: 'throwKnife', go: 'away', hold: 12 }, { attack: 'throwKnife' }, { attack: 'throwKnife', hold: 20 }, { attack: 'throwKnife' }, { attack: 'throwKnife', hold: 24 }],
        tip: 'Ahora El Tuerto lanza cinco cuchillos y para en medio para engañarte. Cuéntalos todos antes de correr a por él' },
      LEAP,
    ],
  },
};

/** El Sacerdote de Set: hay que cortarle el rezo. */
const PRIEST: Book = {
  frail: true,
  first: [
    { id: 'filas', shout: '¡Arrastraos!', beats: [{ attack: 'serpents' }, { attack: 'serpents', hold: 10 }],
      tip: 'Las serpientes del sacerdote salen en fila, y dos veces. Muévete arriba o abajo, y vuelve a moverte' },
    { id: 'rezo', shout: '¡Padre Set, escúchame!', open: 110, key: 'chant', beats: [{ attack: 'serpents', hold: 130, chant: true }],
      tip: 'Cuando el sacerdote reza a Set, corre y dale un golpe antes de que acabe: se queda vendido. Si lo dejas terminar, se cura y levanta a otro muerto' },
  ],
};

const FLAMES: Pattern = { id: 'llamas', shout: '¡Arde!', beats: [{ attack: 'eruption' }, { attack: 'bolt', hold: 26 }],
  tip: 'El fuego de Yara busca tus pies y el rayo llega después. No te pares, y cambia de calle cuando lo suelte' };

/** Yara: hay que saber cuál es. */
const SORCERER: Book = {
  frail: true,
  spent: { id: 'agotado', shout: '¡Mi Corazón!', open: 90, beats: [{ attack: 'eruption' }, { attack: 'bolt', hold: 30 }],
    tip: 'Sin el Corazón, Yara no puede hacer copias y se agota: esquiva el fuego y el rayo sin que te toquen y se quedará vendido' },
  first: [
    FLAMES,
  ],
  then: {
    at: 0.75,
    book: [
      { id: 'espejo', shout: '¿Cuál soy yo?', open: 110, key: 'mirror', beats: [{ attack: 'bolt', hold: 124, mirror: true }],
        tip: 'De los tres Yaras, solo el de verdad tiene sombra en el suelo. Ve a por él: las copias estallan en llamas si las tocas' },
      FLAMES,
    ],
  },
};

const ROUND: Pattern = { id: 'ronda', shout: '¡Baila, perro!', open: 110, beats: [{ attack: 'sweep', go: 'past', hold: 32 }, { attack: 'sweep', go: 'past', hold: 30 }, { attack: 'cut', hold: 20 }],
  tip: 'Con «¡Baila, perro!» Brenna te cruza dos veces y la tercera se queda donde está. Gírate dos veces, no tres' };

/** Brenna: hay que girarse a tiempo. */
const LIEUTENANT: Book = {
  first: [
    { id: 'espalda', shout: '¡Detrás de ti!', open: 108, beats: [{ attack: 'cut', hold: 8 }, { attack: 'cut', go: 'past', hold: 26 }],
      tip: 'Brenna da un tajo, te cruza y vuelve a darte por detrás. Gírate con ella y mantén la guardia mirando a donde vaya' },
    ROUND,
  ],
  then: {
    at: 0.5,
    book: [
      { id: 'colmillo', shout: '¡Ahora, manada!', open: 110, beats: [{ attack: 'cut', hold: 8 }, { attack: 'execute', go: 'past', hold: 12 }],
        tip: 'Con «¡Ahora, manada!» Brenna te cruza y descarga un golpe rojo por detrás. Gírate, y rueda cuando baje la espada' },
      ROUND,
    ],
  },
};

/** El caballero de bronce: hay que parar en el momento justo. */
const KNIGHT: Book = {
  first: [
    { id: 'lanza', shout: '¡Muro de bronce!', open: 100, key: 'parry', beats: [{ attack: 'pierce', hold: 14 }, { attack: 'pierce', hold: 6 }, { attack: 'pierce', hold: 26 }],
      tip: 'Al caballero de bronce no lo cansa una guardia quieta. Levanta el escudo justo cuando la lanza sale: si la paras en el momento, se abre entero' },
    { id: 'finta', shout: '¡Por la Corona!', open: 100, key: 'parry', beats: [{ attack: 'execute', feint: 34 }, { attack: 'pierce', hold: 16 }],
      tip: 'Con «¡Por la Corona!» el golpe rojo es un amago. No ruedes: espera la lanzada y levanta el escudo justo cuando salga' },
  ],
};

const SHEARS: Pattern = { id: 'tijera', shout: '¡Dos hachas tengo!', open: 88, beats: [{ attack: 'cut', hold: 6 }, { attack: 'sweep', hold: 4 }, { attack: 'execute', hold: 20 }],
  tip: 'Con «¡Dos hachas tengo!» Murtagh da dos tajos seguidos y un hachazo rojo que se hace esperar. Dos en guardia, y rueda en el tercero' };

/** Murtagh Dos Hachas: lo que lanza, vuelve. */
const WARLORD: Book = {
  first: [
    { id: 'vuelve', shout: '¡Va… y vuelve!', key: 'axe', beats: [{ attack: 'throwKnife', hold: 12, waits: true }],
      tip: 'El hacha de Murtagh va y vuelve por la misma calle. Cámbiate de calle y pégale mientras espera, pero no te quedes en medio cuando regrese' },
    SHEARS,
  ],
  then: {
    at: 0.5,
    book: [
      { id: 'dos', shout: '¡Y ahora, las dos!', key: 'axe', beats: [{ attack: 'throwKnife', hold: 8 }, { attack: 'throwKnife', hold: 10, waits: true }],
        tip: 'Murtagh lanza las dos hachas, una detrás de otra, y las dos vuelven. Sal de su calle y no entres hasta que pasen' },
      SHEARS,
    ],
  },
};

const DRUM: Pattern = { id: 'tambor', shout: '¡Hu, hu, hu!', open: 70, beats: [{ attack: 'pound' }, { attack: 'pound', hold: 14 }, { attack: 'smash', hold: 16 }],
  tip: 'Cuando el simio golpea el suelo, la grieta corre en línea recta: sal de su calle dos veces. Después salta sobre ti, y eso se rueda' };

/** El simio gris: hay que hacer que se estrelle. */
const APE: Book = {
  first: [
    { id: 'embiste', shout: '¡GRRRAAAH!', open: 210, key: 'crash', beats: [{ attack: 'charge', hold: 10, run: true }],
      tip: 'Cuando el simio embiste no para hasta la pared. Apártate arriba o abajo en el último momento y deja que se estrelle' },
    DRUM,
  ],
  then: {
    at: 0.5,
    book: [
      { id: 'rebota', shout: '¡GRAAH, GRAAH!', open: 220, key: 'crash', beats: [{ attack: 'charge', hold: 6, run: true }, { attack: 'charge', run: true }],
        tip: 'Herido, el simio embiste, rebota en la pared y vuelve. Apártate dos veces: solo se estrella de verdad en la segunda' },
      DRUM,
    ],
  },
};

const VOLLEY: Pattern = { id: 'andanada', shout: '¡Arqueros, ahí!', open: 110, key: 'arrows', beats: [{ attack: 'signal' }, { attack: 'execute', hold: 34 }],
  tip: 'Las flechas de Ulmar caen donde estabas cuando dio la orden. Retrocede y deja que venga a por ti: le lloverán a él' };

/** El general Ulmar: que le caigan sus propias flechas. */
const GENERAL: Book = {
  first: [
    VOLLEY,
    { id: 'maza', shout: '¡Lobos, conmigo!', open: 84, beats: [{ attack: 'charge' }, { attack: 'cut', hold: 22 }],
      tip: 'Con «¡Lobos, conmigo!» Ulmar embiste y, al volverse, da un tajo que llega tarde. Apártate de la embestida y cúbrete después' },
  ],
  then: {
    at: 0.5,
    book: [
      VOLLEY,
      { id: 'remate', shout: '¡Sin cuartel!', open: 90, beats: [{ attack: 'charge' }, { attack: 'execute', feint: 34 }, { attack: 'sweep', hold: 20 }],
        tip: 'Con «¡Sin cuartel!» Ulmar embiste, amaga un golpe rojo y barre. Apártate, no ruedes con el amago y cúbrete' },
    ],
  },
};

const FENCING: Pattern = { id: 'esgrima', shout: '¡En guardia!', open: 80, beats: [{ attack: 'cut', hold: 4 }, { attack: 'cut', hold: 28 }],
  tip: 'Ascalante da dos tajos, y el segundo se lo guarda. Mantén la guardia hasta que caiga' };

/** Ascalante: hay que saber no pegarle. */
const OUTLAW: Book = {
  answer: { id: 'respuesta', shout: '¡Picaste!', riposte: { attack: 'sweep' }, beats: [{ attack: 'sweep' }],
    tip: 'A Ascalante no se le entra de frente: a cada golpe en su guardia contesta con otro. Pégale solo cuando lo veas vendido' },
  first: [
    { id: 'reto', shout: '¿A qué esperas?', open: 100, riposte: { attack: 'sweep' }, beats: [{ attack: 'cut', hold: 200, feint: 84, bait: true }, { attack: 'execute' }],
      tip: 'Cuando Ascalante baja la espada y te provoca, no le pegues: es una trampa. Espera a que pierda la paciencia y rueda en su golpe rojo' },
    FENCING,
  ],
  then: {
    at: 0.5,
    book: [
      { id: 'burla', shout: 'Vamos, pega', open: 100, riposte: { attack: 'sweep' }, beats: [{ attack: 'cut', hold: 200, feint: 56, bait: true }, { attack: 'cut', hold: 6 }, { attack: 'cut', hold: 200, feint: 50, bait: true }, { attack: 'execute' }],
        tip: 'Ascalante te provoca dos veces en la misma serie, con un tajo en medio. No le pegues en ninguna: cúbrete del tajo y rueda en el golpe rojo' },
      FENCING,
    ],
  },
};

/** Strabonus: hay que ganarle la espalda. */
const OVERLORD: Book = {
  first: [
    { id: 'muro', shout: '¡Koth no retrocede!', open: 110, key: 'behind', blind: true, beats: [{ attack: 'sweep', hold: 18 }, { attack: 'sweep', hold: 14 }, { attack: 'execute', hold: 14 }],
      tip: 'Cuando Strabonus avanza a golpes no se vuelve hasta acabar. Rueda a través de él y pégale por la espalda' },
    { id: 'paso', shout: '¡Paso al rey!', open: 100, key: 'behind', blind: true, beats: [{ attack: 'charge', hold: 6 }, { attack: 'execute', hold: 24 }],
      tip: 'Con «¡Paso al rey!» Strabonus te pasa de largo y descarga al aire. Apártate de la embestida y ve a por su espalda' },
  ],
};

const PLAGUE: Pattern = { id: 'plaga', shout: '¡La tierra es mía!', beats: [{ attack: 'serpents' }, { attack: 'eruption', hold: 8 }],
  tip: 'Después de las serpientes viene el fuego. Sal de su calle y sigue moviéndote: el fuego busca tus pies' };

/** Tsotha-lanti: hay que devolverle el conjuro. */
const WARLOCK: Book = {
  frail: true,
  first: [
    { id: 'orbe', shout: '¡Míralo venir!', open: 120, key: 'return', beats: [{ attack: 'bolt', go: 'away', hold: 16 }, { attack: 'bolt', hold: 20 }],
      tip: 'Los orbes de Tsotha-lanti llevan un corazón dorado: dales un golpe cuando estén a un paso y volverán contra él' },
    PLAGUE,
  ],
  then: {
    at: 0.55,
    book: [
      { id: 'pulso', shout: '¡Yo también sé jugar!', open: 120, key: 'return', beats: [{ attack: 'bolt', go: 'away', hold: 20 }],
        tip: 'Ahora Tsotha-lanti te devuelve el orbe, y más deprisa. No te muevas del sitio y golpéalo otra vez: a la segunda ya no puede pararlo' },
      PLAGUE,
    ],
  },
};

const BOOKS: Partial<Record<Kind, Book>> = {
  captain: CAPTAIN, chief: CHIEF, priest: PRIEST, sorcerer: SORCERER,
  lieutenant: LIEUTENANT, knight: KNIGHT, warlord: WARLORD, ape: APE, general: GENERAL,
  outlaw: OUTLAW, overlord: OVERLORD, warlock: WARLOCK, usurper: USURPER, naga: NAGA,
};

/** Pelea por series, y no a lo que salga. */
export const isTaught = (f: Fighter): boolean => !f.ally && !f.illusion && BOOKS[f.kind] !== undefined;

/** Pelea por series y, además, de frente apenas le entra el acero. Ni la serpiente ni los magos. */
export const isWary = (f: Fighter): boolean => isTaught(f) && !BOOKS[f.kind]!.frail && f.kind !== 'naga';

const second = (f: Fighter, book: Book): boolean => book.then !== undefined && f.hp < f.maxHp * book.then.at;

/** Entero y de cara, para lo que le llega: ni está armando un golpe ni vendido ni aturdido. */
export const isSet = (f: Fighter): boolean => isWary(f) && f.bare <= 0 && (f.state === 'idle' || f.state === 'walk' || f.state === 'block');

/** La que toca ahora. Al cambiar de parte se empieza por la primera de la nueva. `spent`: ya no le queda de dónde sacar sus trucos. */
export function nextPattern(f: Fighter, spent = false): Pattern {
  const book = BOOKS[f.kind]!;
  const late = second(f, book);
  if (late && f.turn < 100) f.turn = 100;
  if (spent && book.spent) return book.spent;
  const list = late ? book.then!.book : book.first;
  return list[(f.turn % 100) % list.length]!;
}

/** El golpe de la serie en curso, si hay serie. */
export const beatOf = (f: Fighter): Beat | undefined => (f.beat < 0 ? f.combo?.riposte : f.combo?.beats[f.beat]);

/** Lo que el golpe en curso tarda de más. También lo usa el dibujo. */
export const holdOf = (f: Fighter): number => beatOf(f)?.hold ?? 0;

export const answerOf = (f: Fighter): Pattern | undefined => BOOKS[f.kind]?.answer;

export const ALL_PATTERNS: readonly (readonly [Kind, Pattern])[] = (Object.entries(BOOKS) as [Kind, Book][])
  .flatMap(([k, b]) => [...new Set([...b.first, ...(b.then?.book ?? []), ...(b.spent ? [b.spent] : []), ...(b.answer ? [b.answer] : [])])].map((p) => [k, p] as const));

export const tipOf = (kind: Kind, id: string): string => ALL_PATTERNS.find(([k, p]) => k === kind && p.id === id)?.[1].tip ?? '';
