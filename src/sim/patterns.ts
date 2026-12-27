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
}

export interface Pattern {
  id: string;
  /** Lo que grita al empezar. */
  shout: string;
  beats: readonly Beat[];
  /** Cuánto queda vendido si el último golpe no te da. Sin él, la abertura es la recuperación del propio golpe. */
  open?: number;
  /** Lo que se cuenta a quien cae con ella. */
  tip: string;
}

interface Book {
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

const BOOKS: Partial<Record<Kind, Book>> = { captain: CAPTAIN, usurper: USURPER, naga: NAGA };

/** Pelea por series, y no a lo que salga. */
export const isTaught = (f: Fighter): boolean => !f.ally && BOOKS[f.kind] !== undefined;

const second = (f: Fighter, book: Book): boolean => book.then !== undefined && f.hp < f.maxHp * book.then.at;

/** Entero y de cara, para lo que le llega: ni está armando un golpe ni vendido ni aturdido. */
export const isSet = (f: Fighter): boolean => isTaught(f) && f.bare <= 0 && (f.state === 'idle' || f.state === 'walk' || f.state === 'block');

/** La que toca ahora. Al cambiar de parte se empieza por la primera de la nueva. */
export function nextPattern(f: Fighter): Pattern {
  const book = BOOKS[f.kind]!;
  const late = second(f, book);
  if (late && f.turn < 100) f.turn = 100;
  const list = late ? book.then!.book : book.first;
  return list[(f.turn % 100) % list.length]!;
}

/** El golpe de la serie en curso, si hay serie. */
export const beatOf = (f: Fighter): Beat | undefined => f.combo?.beats[f.beat];

/** Lo que el golpe en curso tarda de más. También lo usa el dibujo. */
export const holdOf = (f: Fighter): number => beatOf(f)?.hold ?? 0;

export const ALL_PATTERNS: readonly (readonly [Kind, Pattern])[] = (Object.entries(BOOKS) as [Kind, Book][])
  .flatMap(([k, b]) => [...b.first, ...(b.then?.book ?? [])].map((p) => [k, p] as const));

export const tipOf = (kind: Kind, id: string): string => ALL_PATTERNS.find(([k, p]) => k === kind && p.id === id)?.[1].tip ?? '';
