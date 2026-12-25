import type { StageId } from '../campaign/campaign';
import type { LevelId } from '../sim/levels';

/**
 * La partitura. Una línea es una lista de notas `D4:6` (nota y semicorcheas); `-` calla, `+` junta
 * notas en un acorde y `|` marca el compás. Una línea más corta que su sección se repite.
 *
 * El protagonista tiene un tema. De ladrón suena a oriente y a oboe; de mercenario, a norte y a trompa;
 * de rey lo toca toda la orquesta. Arpello, que se sienta en su trono, lo toca torcido.
 */
export type Who = 'cello' | 'arco' | 'violin' | 'tremolo' | 'trompa' | 'trombon' | 'golpe' | 'trompeta' | 'oboe' | 'arpa';
export type Drum = 'bombo' | 'timbal' | 'redoble' | 'gong' | 'plato' | 'yunque' | 'pandereta' | 'cascabel' | 'dum' | 'tek' | 'tambor' | 'mano' | 'caja';

/** `heat`: solo entra cuando la pelea va por esa parte (0 al empezar, 1 al final). */
export interface Part { who: Who | 'coro'; vol: number; line: string; heat?: number }
export interface Beat { drum: Drum; vol: number; line: string; heat?: number }
export interface Section { bars: number; parts: Part[]; beats: Beat[] }
/** Tras la última sección vuelve a `loop`; lo de antes es la entrada. */
export interface Piece { bpm: number; bar: number; form: Section[]; loop: number }

const part = (who: Part['who'], vol: number, line: string, heat?: number): Part => (heat === undefined ? { who, vol, line } : { who, vol, line, heat });
/** Golpes en semicorcheas: X fuerte, x medio, o flojo. */
const beat = (drum: Drum, vol: number, line: string, heat?: number): Beat => (heat === undefined ? { drum, vol, line } : { drum, vol, line, heat });
const section = (bars: number, parts: Part[], beats: Beat[] = []): Section => ({ bars, parts, beats });
const piece = (bpm: number, form: Section[], bar = 16, loop = 0): Piece => ({ bpm, bar, form, loop });
/** Una fila de notas iguales, de dos semicorcheas si no se dice otra cosa. */
const run = (notes: string, len = 2): string => notes.split(' ').map((n) => (n === '|' ? n : `${n}:${len}`)).join(' ');
const bars = (...lines: string[]): string => lines.join(' | ');
/** La misma línea, tantas octavas más arriba o más abajo. */
export const octave = (line: string, by: number): string => line.replace(/([A-G][#b]?)(\d)/g, (_, n: string, o: string) => n + (Number(o) + by));

// ——— El tema ———

const LADRON = bars(
  'D4:4 A4:6 G4:2 F#4:4', 'Eb4:2 F#4:2 G4:2 F#4:2 A4:8', 'C5:4 Bb4:2 A4:2 Bb4:2 A4:2 G4:4', 'F#4:4 Eb4:4 D4:8',
  'D4:4 A4:6 Bb4:2 A4:4', 'Bb4:4 C5:4 D5:8', 'C5:2 Bb4:2 A4:2 G4:2 A4:2 G4:2 F#4:2 Eb4:2', 'D4:16',
);
const MERCENARIO = bars(
  'D4:4 A4:6 G4:2', 'F4:4 G4:4 E4:4', 'D4:4 F4:4 G4:4', 'A4:12', 'C5:6 B4:2 A4:4', 'G4:4 A4:4 F4:4', 'E4:6 D4:2 C4:4', 'D4:12',
);
const REY_1 = bars('D4:4 A4:6 G4:2 F4:4', 'E4:4 F4:2 G4:2 A4:8', 'C5:6 A4:2 G4:4 E4:4', 'F4:4 E4:4 D4:8');
const REY_2 = bars('D4:4 A4:6 G4:2 A4:4', 'Bb4:4 C5:4 D5:8', 'E5:4 D5:4 C#5:4 A4:4', 'D5:16');
const REY = bars(REY_1, REY_2);

// ——— El mapa: aquí el tema se oye entero ———

const HARP = {
  D: run('D2 A2 D3 F#3 A3 F#3 D3 A2'), Gm: run('G2 D3 G3 Bb3 D4 Bb3 G3 D3'), Cm: run('C3 G3 C4 Eb4 G4 Eb4 C4 G3'), Eb: run('Eb2 Bb2 Eb3 G3 Bb3 G3 Eb3 Bb2'),
};
const BAZAAR = [beat('dum', 0.5, 'X.....x.X.......'), beat('tek', 0.3, '...x..x.....x.o.'), beat('pandereta', 0.14, '....x.......x...')];
const LADRON_ARP = bars(HARP.D, HARP.Eb, HARP.Gm, HARP.D, HARP.D, HARP.Gm, HARP.Cm, HARP.D);

const mapaLadron = piece(84, [
  section(8, [part('oboe', 0.6, LADRON), part('arpa', 0.5, LADRON_ARP), part('cello', 0.22, 'D2+A2:32')], BAZAAR),
  section(8, [
    part('violin', 0.4, bars('A4:6 Bb4:2 C5:4 Bb4:4', 'A4:8 F#4:4 G4:4', 'A4:16', 'F#4:16', 'G4:6 A4:2 Bb4:4 A4:4', 'G4:4 F#4:4 Eb4:8', 'F#4:4 Eb4:4 C4:4 Eb4:4', 'D4:16')),
    part('arpa', 0.5, bars(HARP.D, HARP.D, HARP.Gm, HARP.D, HARP.Gm, HARP.Eb, HARP.Cm, HARP.D)), part('cello', 0.22, 'D2+A2:32'),
  ], BAZAAR),
  section(8, [part('oboe', 0.55, LADRON), part('cello', 0.4, octave(LADRON, -1)), part('arpa', 0.45, LADRON_ARP), part('tremolo', 0.1, 'D4+A4:32')], [...BAZAAR, beat('mano', 0.3, 'X.......x.......')]),
  section(4, [part('arpa', 0.4, bars(HARP.D, HARP.Eb, HARP.D, 'D2+A2+D3:16')), part('cello', 0.25, 'D2+A2:32')], [beat('dum', 0.4, 'X.....x.X.......')]),
]);

const NORTH = run('D2 A2 D3 F3 A3 F3');
const NORTH_ARP = bars(NORTH, run('C3 G3 C4 E4 C4 G3'), run('G2 D3 G3 B3 G3 D3'), run('A2 E3 A3 C4 A3 E3'), run('A2 E3 A3 C4 A3 E3'), NORTH, run('C3 G3 C4 E4 C4 G3'), NORTH);
const NORTH_LOW = bars('D2+A2:12', 'C2+G2:12', 'G2+D3:12', 'A2+E3:12', 'A2+E3:12', 'D2+A2:12', 'C2+G2:12', 'D2+A2:12');
const WALTZ = [beat('timbal', 0.3, 'X...........'), beat('mano', 0.2, '....o...x...')];

const mapaMercenario = piece(96, [
  section(8, [part('trompa', 0.55, MERCENARIO), part('arpa', 0.4, NORTH_ARP), part('cello', 0.28, NORTH_LOW)], WALTZ),
  section(8, [
    part('violin', 0.42, bars('A4:8 C5:4', 'B4:4 A4:4 G4:4', 'A4:8 F4:4', 'E4:12', 'F4:4 G4:4 A4:4', 'G4:8 E4:4', 'F4:6 E4:2 C4:4', 'D4:12')),
    part('arpa', 0.4, bars(run('F2 C3 F3 A3 F3 C3'), run('G2 D3 G3 B3 G3 D3'), NORTH, run('A2 E3 A3 C4 A3 E3'), NORTH, run('C3 G3 C4 E4 C4 G3'), run('F2 C3 F3 A3 F3 C3'), NORTH)),
    part('cello', 0.28, bars('F2+C3:12', 'G2+D3:12', 'D2+A2:12', 'A2+E3:12', 'D2+A2:12', 'C2+G2:12', 'F2+C3:12', 'D2+A2:12')),
  ], WALTZ),
  section(8, [part('trompa', 0.55, MERCENARIO), part('violin', 0.3, octave(MERCENARIO, 1)), part('trombon', 0.22, NORTH_LOW), part('arpa', 0.35, NORTH_ARP)], [beat('timbal', 0.4, 'X.......x...'), beat('caja', 0.12, '....x.o.x.o.')]),
], 12);

const REY_LOW = bars('D2+A2:16', 'A2+E3:16', 'C2+G2:16', 'D2+A2:16', 'D2+A2:16', 'Bb2+F3:16', 'A2+E3:16', 'D2+A2:16');
const REY_MID = bars('D3+F3+A3:16', 'C3+E3+A3:16', 'C3+E3+G3:16', 'D3+F3+A3:16', 'D3+F3+A3:16', 'D3+F3+Bb3:16', 'C#3+E3+A3:16', 'D3+F3+A3:16');
const COURT = [beat('timbal', 0.4, 'X.......x.......'), beat('caja', 0.1, '........o.oox.oo')];

const mapaRey = piece(76, [
  section(8, [part('trompa', 0.55, REY), part('cello', 0.3, REY_MID), part('cello', 0.3, REY_LOW)], COURT),
  section(8, [
    part('violin', 0.42, bars('A4:8 C5:4 A4:4', 'Bb4:6 A4:2 G4:8', 'F4:4 G4:4 A4:4 C5:4', 'D5:16', 'Bb4:8 D5:4 Bb4:4', 'A4:8 F4:8', 'G4:4 F4:4 E4:4 C#4:4', 'A4:16')),
    part('cello', 0.3, bars('F2+C3+A3:16', 'G2+D3+Bb3:16', 'F2+C3+A3:16', 'Bb2+F3:16', 'G2+D3+Bb3:16', 'D2+A2+F3:16', 'A2+E3:16', 'A2+E3+C#4:16')),
    part('arpa', 0.35, bars(run('F2 C3 F3 A3 C4 A3 F3 C3'), HARP.Gm, run('F2 C3 F3 A3 C4 A3 F3 C3'), run('Bb2 F3 Bb3 D4 F4 D4 Bb3 F3'), HARP.Gm, run('D2 A2 D3 F3 A3 F3 D3 A2'), run('A2 E3 A3 C#4 E4 C#4 A3 E3'), run('A2 E3 A3 C#4 E4 C#4 A3 E3'))),
  ], [beat('timbal', 0.3, 'X...............')]),
  section(8, [part('trompeta', 0.45, REY), part('trompa', 0.4, REY), part('trombon', 0.35, REY_MID), part('cello', 0.35, REY_LOW), part('violin', 0.25, octave(REY, 1).replace(/([A-G]#?)6/g, '$15'))],
    [beat('timbal', 0.55, 'X.....x.X...x.xx'), beat('plato', 0.25, `X${'.'.repeat(63)}`), beat('caja', 0.16, 'x.oox.oox.oox.oo')]),
]);

// ——— De camino: queda el pulso y algún trozo del tema ———

const caminoLadron = piece(88, [
  section(4, [part('arpa', 0.34, bars(run('D3 A3 D3 Eb3 D3 A3 F#3 Eb3'), run('D3 A3 D3 Eb3 D3 C3 A2 C3'))), part('cello', 0.25, 'D2+A2:32')], BAZAAR),
  section(4, [part('arpa', 0.34, bars(run('D3 A3 D3 Eb3 D3 A3 F#3 Eb3'), run('D3 A3 D3 Eb3 D3 C3 A2 C3'))), part('oboe', 0.42, bars('D4:4 A4:6 G4:2 F#4:4', 'Eb4:4 F#4:4 D4:8', '-:32')), part('cello', 0.25, 'D2+A2:32')], BAZAAR),
  section(4, [part('arpa', 0.34, bars(HARP.Gm, HARP.Gm, HARP.Eb, HARP.D)), part('cello', 0.25, bars('G2+D3:32', 'Eb2+Bb2:16', 'D2+A2:16'))], BAZAAR),
  section(4, [part('arpa', 0.34, run('D3 A3 D3 Eb3 D3 A3 F#3 Eb3')), part('oboe', 0.42, bars('C5:4 Bb4:4 A4:2 G4:2 F#4:2 Eb4:2', 'D4:16', '-:32')), part('cello', 0.25, 'D2+A2:32')], BAZAAR),
]);
const TRAIL = [beat('timbal', 0.32, 'X...............'), beat('mano', 0.28, 'x.....x.....x...'), beat('cascabel', 0.08, '....x.......x...')];
const caminoMercenario = piece(92, [
  section(4, [part('cello', 0.3, bars('D2+A2:32', 'C2+G2:16', 'D2+A2:16')), part('arco', 0.24, run('D3 A2 D3 F3 D3 A2 C3 A2'))], TRAIL),
  section(4, [part('trompa', 0.42, bars('D4:4 A4:8 G4:4', 'F4:4 G4:4 E4:8', 'D4:16', '-:16')), part('cello', 0.3, bars('D2+A2:16', 'C2+G2:16', 'D2+A2:32')), part('arco', 0.24, run('D3 A2 D3 A2 D3 A2 C3 A2'))], TRAIL),
  section(4, [part('cello', 0.3, bars('G2+D3:32', 'A2+E3:32')), part('arco', 0.24, bars(run('G2 D3 G3 D3 G2 D3 B2 D3'), run('G2 D3 G3 D3 G2 D3 B2 D3'), run('A2 E3 A3 E3 A2 E3 C3 E3'), run('A2 E3 A3 E3 A2 E3 C3 E3')))], TRAIL),
  section(4, [part('violin', 0.3, bars('C5:6 B4:2 A4:8', 'G4:4 F4:4 E4:8', 'D4:16', '-:16')), part('cello', 0.3, bars('A2+E3:16', 'C2+G2:16', 'D2+A2:32')), part('arco', 0.24, run('D3 A2 D3 A2 D3 A2 C3 A2'))], TRAIL),
]);
const MARCH = [beat('timbal', 0.35, 'X.......x.......'), beat('caja', 0.13, 'x...x.oox...x.x.')];
const caminoRey = piece(84, [
  section(4, [part('cello', 0.32, bars('D2+A2:16', 'Bb2+F3:16', 'C2+G2:16', 'A2+E3:16')), part('arco', 0.26, bars('D3:4 D3:2 D3:2 D3:4 D3:4', 'D3:4 D3:2 D3:2 D3:4 D3:4', 'C3:4 C3:2 C3:2 C3:4 C3:4', 'C#3:4 C#3:2 C#3:2 C#3:4 C#3:4'))], MARCH),
  section(4, [part('trompa', 0.45, REY_1), part('cello', 0.32, bars('D2+A2:16', 'A2+E3:16', 'C2+G2:16', 'D2+A2:16')), part('arco', 0.24, 'A2:4 A2:2 A2:2 A2:4 A2:4')], MARCH),
  section(4, [part('trombon', 0.28, bars('D3+F3:16', 'D3+Bb3:16', 'C3+G3:16', 'C#3+A3:16')), part('cello', 0.32, bars('D2+A2:16', 'Bb2+F3:16', 'C2+G2:16', 'A2+E3:16'))], MARCH),
  section(4, [part('violin', 0.35, REY_2), part('cello', 0.32, bars('D2+A2:16', 'Bb2+F3:16', 'A2+E3:16', 'D2+A2:16')), part('arco', 0.24, bars('A2:4 A2:2 A2:2 A2:4 A2:4', 'Bb2:4 Bb2:2 Bb2:2 Bb2:4 Bb2:4', 'A2:4 A2:2 A2:2 A2:4 A2:4', 'A2:4 A2:2 A2:2 A2:4 A2:4'))], MARCH),
]);

/** A escondidas: un trémolo que no se decide y un corazón. */
const acecho = piece(60, [
  section(4, [part('tremolo', 0.2, bars('A4:16', 'Bb4:16', 'A4:16', 'G#4:16')), part('tremolo', 0.22, 'D2:32'), part('arpa', 0.3, bars('-:16', 'D3:4 Eb3:4 -:8', '-:16', 'D3:4 C#3:4 -:8'))], [beat('timbal', 0.35, 'x.o.............')]),
  section(4, [part('tremolo', 0.2, bars('D5:16', 'Eb5:16', 'D5:16', 'C#5:16')), part('tremolo', 0.22, 'D2:32'), part('coro', 0.35, 'D2:64')], [beat('timbal', 0.35, 'x.o.............')]),
]);
const silencio = piece(60, [section(4, [part('coro', 0.4, 'D2:32')], [beat('bombo', 0.3, `x${'.'.repeat(31)}`)])]);

// ——— Peleas ———

const L1 = 'D3:2 D3:1 D3:1 Eb3:2 D3:2 F#3:2 Eb3:2 D3:2 C3:2';
const L2 = 'G2:2 G2:1 G2:1 A2:2 G2:2 Bb2:2 A2:2 G2:2 F#2:2';
const L3 = 'Eb3:2 Eb3:1 Eb3:1 G3:2 Eb3:2 Bb3:2 G3:2 Eb3:2 G3:2';
const ALLEY = [
  beat('dum', 0.75, 'X..x..X...x.X...'), beat('tek', 0.45, '..x..x..x.x..xxx'), beat('tambor', 0.5, 'X.......X.....x.'),
  beat('pandereta', 0.2, '....x.......x...', 0.25), beat('caja', 0.2, 'x.oox.oox.oox.xx', 0.6),
];
const peleaLadron = piece(116, [
  section(4, [part('arco', 0.55, L1), part('golpe', 0.4, bars('D2:2 -:12 D2:2', 'D2:2 -:10 Eb2:4'))], ALLEY),
  section(8, [
    part('trompeta', 0.42, bars('D4:4 A4:6 G4:2 F#4:4', 'Eb4:2 F#4:2 G4:2 F#4:2 A4:8', 'Bb4:6 A4:2 Bb4:4 C5:4', 'A4:12 F#4:4', 'D5:6 C5:2 Bb4:4 A4:4', 'Bb4:4 A4:4 G4:8', 'G4:4 F#4:2 G4:2 Bb4:8', 'D4:16')),
    part('arco', 0.55, bars(L1, L1, L2, L1, L1, L2, L3, L1)), part('trombon', 0.25, bars('D3+A3:32', 'G2+D3:16', 'D3+A3:32', 'G2+D3:16', 'Bb2+G3:16', 'D3+A3:16'), 0.3),
  ], ALLEY),
  section(4, [part('oboe', 0.4, bars('D5:2 Eb5:2 D5:2 C5:2 Bb4:2 A4:2 Bb4:4', 'A4:8 -:8', 'C5:2 Bb4:2 A4:2 G4:2 F#4:2 Eb4:2 F#4:4', 'D4:8 -:8')), part('arco', 0.5, L1), part('tremolo', 0.18, 'D4+A4:32', 0.5)], ALLEY),
], 16);

const M1 = 'D3:4 D3:2 F3:2 G3:4 F3:2 C3:2';
const M2 = 'C3:4 C3:2 E3:2 G3:4 E3:2 C3:2';
const M3 = 'G2:4 G2:2 B2:2 D3:4 B2:2 G2:2';
const FRONT = [
  beat('tambor', 0.75, 'X...x..xX...x.xx'), beat('timbal', 0.5, 'X.......X.......'), beat('yunque', 0.28, '....X.......X...'),
  beat('caja', 0.2, 'x.o.x.oox.o.x.oo', 0.25), beat('bombo', 0.4, 'X.......X.......', 0.6),
];
const peleaMercenario = piece(106, [
  section(4, [part('arco', 0.55, bars(M1, M1, M2, M1)), part('golpe', 0.4, bars('D2:4 -:12', '-:12 C2:4', 'C2:4 -:12', '-:12 D2:4'))], FRONT),
  section(8, [
    part('trompa', 0.6, bars('D4:4 A4:6 G4:2 F4:4', 'G4:4 E4:4 C4:8', 'D4:4 F4:4 G4:4 A4:4', 'A4:16', 'C5:6 B4:2 A4:4 G4:4', 'B4:4 A4:2 G4:2 D4:8', 'F4:4 E4:4 C4:4 E4:4', 'D4:16')),
    part('arco', 0.5, bars(M1, M2, M1, M1, M2, M3, M2, M1)), part('trombon', 0.28, bars('D3+A3:16', 'C3+G3:16', 'D3+A3:32', 'C3+G3:16', 'G2+D3:16', 'C3+G3:16', 'D3+A3:16'), 0.3),
  ], FRONT),
  section(4, [part('violin', 0.38, bars('A4:4 D5:4 C5:4 A4:4', 'G4:4 A4:4 E4:8', 'A4:4 D5:4 E5:4 C5:4', 'D5:16')), part('arco', 0.5, bars(M1, M2, M3, M1)), part('tremolo', 0.18, 'D4+A4:32', 0.5)], FRONT),
], 16);

const gallop = (n: string): string => Array.from({ length: 4 }, () => `${n}:2 ${n}:1 ${n}:1`).join(' ');
const WAR = [
  beat('timbal', 0.6, 'X.....x.X...x...'), beat('caja', 0.26, 'x.oox.oox.oox.xx'), beat('bombo', 0.5, 'X.......X.......'),
  beat('yunque', 0.2, '....x.......x...', 0.3), beat('plato', 0.25, `X${'.'.repeat(63)}`, 0.5),
];
const peleaRey = piece(120, [
  section(4, [part('arco', 0.55, bars(gallop('D3'), gallop('Bb2'), gallop('C3'), gallop('C#3'))), part('golpe', 0.4, bars('D2+D3:2 -:14', 'Bb2+F3:2 -:14', 'C3+G3:2 -:14', 'A2+E3:2 -:10 A2+E3:4'))], WAR),
  section(8, [
    part('trompeta', 0.4, REY), part('trompa', 0.45, REY), part('arco', 0.5, bars(...['D3', 'A2', 'C3', 'D3', 'D3', 'Bb2', 'A2', 'D3'].map(gallop))),
    part('trombon', 0.28, REY_MID, 0.3),
  ], WAR),
  section(4, [part('violin', 0.38, bars('F5:6 E5:2 D5:8', 'D5:6 C5:2 Bb4:8', 'E5:6 D5:2 C5:8', 'C#5:4 D5:4 E5:8')), part('arco', 0.5, bars(gallop('D3'), gallop('Bb2'), gallop('C3'), gallop('A2'))), part('tremolo', 0.18, bars('D4+A4:16', 'D4+Bb4:16', 'C4+G4:16', 'C#4+A4:16'), 0.5)], WAR),
], 16);

// ——— Jefes: cada uno trae su motivo ———

interface Boss {
  bpm: number; bar?: number;
  /** Cuatro compases cada una. `under` es lo que suena debajo del motivo; `below`, debajo de la respuesta. */
  motif: string; answer: string; under: string; below?: string;
  lead: Who; second: Who; low: Who; reply: Who;
  beats: Beat[]; choir?: string;
}
const boss = (b: Boss): Piece => {
  const bar = b.bar ?? 16;
  const hit = `X${'.'.repeat(bar * 2 - 1)}`;
  const under = part(b.low, 0.55, b.under);
  const choir = b.choir ? [part('coro', 0.26, b.choir)] : [];
  return piece(b.bpm, [
    section(2, [part('golpe', 0.7, `D2+A2:${bar * 2}`), part(b.low, 0.4, b.under.split(' | ')[0]!), part('coro', 0.35, `D2+A2:${bar * 2}`)], [beat('gong', 0.6, hit), beat('bombo', 0.8, hit), beat('redoble', 0.35, `${'.'.repeat(bar)}X${'.'.repeat(bar - 1)}`)]),
    section(4, [part(b.lead, 0.5, b.motif), under, ...choir], b.beats),
    section(4, [part(b.lead, 0.5, b.motif), part(b.second, 0.34, b.motif), under, ...choir], b.beats),
    section(4, [part(b.reply, 0.5, b.answer), part(b.low, 0.5, b.below ?? b.under), part('tremolo', 0.18, `A4:${bar * 2}`, 0.5), ...choir], b.beats),
  ], bar, 1);
};

const STOMP = [beat('bombo', 0.7, 'X.......X.......'), beat('tambor', 0.6, 'X..x..X.x..xX.xx'), beat('caja', 0.24, 'x.oox.oox.oox.xx', 0.5)];
const RITUAL = [beat('bombo', 0.7, 'X.......x.......'), beat('cascabel', 0.16, 'x...x...x...x...'), beat('mano', 0.4, '......x...x...xx'), beat('gong', 0.3, `X${'.'.repeat(63)}`, 0.5)];

const BOSSES: Record<LevelId, Piece> = {
  // La guardia de Zamora: marcha corta y mandona.
  callejon: boss({
    bpm: 118, lead: 'trombon', second: 'trompeta', low: 'arco', reply: 'trompeta',
    motif: bars('D3:6 D3:2 Eb3:4 D3:4', 'F#3:6 G3:2 F#3:8', 'G3:6 F#3:2 Eb3:4 C3:4', 'D3:16'),
    answer: bars('A4:6 Bb4:2 A4:4 G4:4', 'F#4:6 G4:2 A4:8', 'Bb4:4 A4:4 G4:4 F#4:4', 'Eb4:8 D4:8'),
    under: bars('D3:2 D3:1 D3:1 D3:2 A2:2 Eb3:2 D3:2 C3:2 A2:2', 'D3:2 D3:1 D3:1 D3:2 A2:2 F#3:2 Eb3:2 D3:2 A2:2'), beats: STOMP,
  }),
  // El Tuerto cojea: siete por ocho.
  caravana: boss({
    bpm: 128, bar: 14, lead: 'oboe', second: 'trompeta', low: 'arco', reply: 'trombon',
    motif: bars('D4:4 Eb4:2 D4:4 C4:4', 'D4:4 F#4:2 G4:8', 'A4:4 G4:2 F#4:4 Eb4:4', 'D4:14'),
    answer: bars('D4:4 C4:2 Bb3:4 A3:4', 'Bb3:4 A3:2 G3:4 F#3:4', 'G3:4 F#3:2 Eb3:4 C3:4', 'D3:14'),
    under: 'D3:2 D3:2 A2:2 D3:2 D3:2 Eb3:2 C3:2',
    beats: [beat('dum', 0.8, 'X.....X...X...'), beat('tek', 0.45, '..x.x...x...xx'), beat('tambor', 0.55, 'X.........x...'), beat('pandereta', 0.22, '....x...x...x.', 0.5)],
  }),
  // El sacerdote de Set: un rito, semitono a semitono.
  mazmorras: boss({
    bpm: 88, lead: 'trompa', second: 'trombon', low: 'tremolo', reply: 'violin', choir: 'D2+A2:32',
    motif: bars('D3:8 Eb3:4 D3:4', 'C#3:8 D3:8', 'Bb3:8 A3:4 G3:4', 'A3:16'), answer: bars('D5:8 Eb5:8', 'C#5:16', 'Bb4:8 G4:8', 'A4:16'),
    under: bars('D2:16', 'D2:16', 'G2:16', 'D2:16'), beats: RITUAL,
  }),
  // Yara: todo gira sobre la nota que no debería estar.
  torre: boss({
    bpm: 126, lead: 'violin', second: 'oboe', low: 'arco', reply: 'trombon', choir: 'D2+A2:32',
    motif: bars('D5:4 G#4:8 A4:4', 'Bb4:4 A4:2 G#4:2 F4:8', 'D4:4 F4:4 G#4:4 B4:4', 'A4:16'), answer: bars('D3:8 G#3:8', 'A3:12 F3:4', 'Bb3:8 G#3:8', 'A3:16'),
    under: 'D3:1 D3:1 G#3:2 D3:2 A3:2 D3:1 D3:1 G#3:2 F3:2 E3:2',
    beats: [...STOMP, beat('gong', 0.35, `X${'.'.repeat(63)}`), beat('cascabel', 0.14, 'x.x.x.x.x.x.x.x.')],
  }),
  // Brenna la Loba: una partida de caza al galope.
  aldea: boss({
    bpm: 152, bar: 12, lead: 'trompa', second: 'violin', low: 'arco', reply: 'violin',
    motif: bars('D4:4 A4:4 D5:4', 'C5:6 A4:2 G4:4', 'F4:4 A4:4 C5:4', 'A4:12'), answer: bars('D5:6 C5:2 A4:4', 'B4:6 A4:2 G4:4', 'A4:4 F4:4 E4:4', 'D4:12'),
    under: bars('D3:2 D3:2 A2:2 D3:2 F3:2 E3:2', 'C3:2 C3:2 G2:2 C3:2 E3:2 G3:2', 'D3:2 D3:2 A2:2 D3:2 F3:2 E3:2', 'D3:2 D3:2 A2:2 D3:2 A2:2 C3:2'),
    beats: [beat('tambor', 0.7, 'X...x.x.x...'), beat('timbal', 0.5, 'X.......x...'), beat('caja', 0.24, 'x.oox.oox.xx'), beat('yunque', 0.2, '....x...x...', 0.5)],
  }),
  // El campeón del otro bando: un torneo.
  puente: boss({
    bpm: 110, lead: 'trompeta', second: 'trompa', low: 'arco', reply: 'trombon',
    motif: bars('A4:4 D5:6 C5:2 A4:4', 'G4:4 A4:4 E4:8', 'A4:4 D5:6 E5:2 F5:4', 'E5:16'), answer: bars('F3:6 G3:2 A3:4 F3:4', 'E3:8 C3:8', 'D3:4 F3:4 A3:4 D4:4', 'C#4:16'),
    under: bars(run('D3 D3 A2 D3 F3 D3 A2 D3'), run('C3 C3 G2 C3 E3 C3 G2 C3'), run('D3 D3 A2 D3 F3 D3 A2 D3'), run('A2 A2 E3 A2 C#3 A2 E3 C#3')),
    beats: [beat('timbal', 0.6, 'X.....x.X...x...'), beat('caja', 0.28, 'x.oox.oox.oxxxxx'), beat('bombo', 0.5, 'X.......X.......'), beat('plato', 0.25, `X${'.'.repeat(63)}`, 0.5)],
  }),
  // El simio gris: cinco golpes y ninguna idea.
  foso: boss({
    bpm: 138, bar: 20, lead: 'trombon', second: 'trompa', low: 'golpe', reply: 'trompa',
    motif: bars('D3:8 F3:4 G#3:8', 'A3:4 G#3:4 F3:4 D3:8', 'D3:8 F3:4 G#3:8', 'B3:12 A3:8'), answer: bars('A3:12 G#3:8', 'F3:12 D3:8', 'B3:12 A3:8', 'D3:20'),
    under: 'D2:4 D2:2 F2:2 D2:4 G#2:4 F2:4',
    beats: [beat('tambor', 0.85, 'X...x.x.X...X...x.xx'), beat('bombo', 0.7, 'X.......X...X.......'), beat('mano', 0.5, '..xx..x...x...x.x...'), beat('caja', 0.25, 'x.x.x.x.x.x.x.x.x.x.', 0.5)],
  }),
  // El general Ulmar: hierro y paso de asedio.
  fortaleza: boss({
    bpm: 94, lead: 'trombon', second: 'trompa', low: 'golpe', reply: 'trompeta', choir: 'D2+A2:32',
    motif: bars('D3:4 D3:4 F3:6 E3:2', 'D3:4 C3:4 D3:8', 'D3:4 D3:4 A3:6 G3:2', 'F3:4 E3:4 D3:8'), answer: bars('D4:4 F4:4 A4:6 G4:2', 'F4:4 E4:4 D4:4 C4:4', 'D4:4 F4:4 A4:4 C5:4', 'A4:16'),
    under: 'D2:4 D2:4 D2:4 D2:2 D2:2',
    beats: [beat('yunque', 0.4, 'X...x...X...x.x.'), beat('bombo', 0.8, 'X.......X.......'), beat('tambor', 0.6, 'X...X...X...X.xx'), beat('caja', 0.24, 'x.oox.oox.oox.xx', 0.5)],
  }),
  // Ascalante: dagas en un pasillo.
  alcoba: boss({
    bpm: 140, lead: 'violin', second: 'oboe', low: 'arco', reply: 'trombon',
    motif: bars('D5:2 F5:2 E5:2 C#5:2 D5:4 A4:4', 'Bb4:2 D5:2 C5:2 Bb4:2 F4:8', 'D5:2 F5:2 E5:2 C#5:2 D5:4 F5:4', 'E5:4 C#5:4 A4:8'), answer: bars('D3:8 F3:8', 'Bb2:8 D3:8', 'D3:4 E3:4 F3:8', 'E3:16'),
    under: bars(run('D3 A2 F3 A2 D3 A2 F3 A2'), run('Bb2 F3 D3 F3 Bb2 F3 D3 F3'), run('D3 A2 F3 A2 D3 A2 F3 A2'), run('A2 E3 C#3 E3 A2 E3 C#3 E3')),
    beats: [beat('mano', 0.55, 'X..x..x.X..x..x.'), beat('tek', 0.3, '..x..x....x..x.x'), beat('timbal', 0.5, 'X.......X.......'), beat('caja', 0.24, 'x.oox.oox.oox.xx', 0.5)],
  }),
  // Strabonus: un ejército entero.
  shamar: boss({
    bpm: 112, lead: 'trompa', second: 'trombon', low: 'golpe', reply: 'trompeta',
    motif: bars('D3:6 A3:2 Bb3:8', 'A3:4 G3:2 F3:2 E3:4 C#3:4', 'D3:6 A3:2 D4:8', 'C#4:4 Bb3:4 A3:8'), answer: bars('F4:6 G4:2 A4:8', 'Bb4:4 A4:4 G4:4 E4:4', 'F4:4 A4:4 D5:8', 'C#5:16'),
    under: bars('D2:2 -:2 D2:2 D2:2 F2:2 -:2 D2:2 D2:2', 'A2:2 -:2 A2:2 A2:2 C#3:2 -:2 E2:2 E2:2', 'D2:2 -:2 D2:2 D2:2 F2:2 -:2 D2:2 D2:2', 'A2:2 -:2 A2:2 A2:2 E2:2 -:2 A2:2 A2:2'),
    beats: [beat('bombo', 0.75, 'X.......X.......'), beat('caja', 0.34, 'x.oox.oox.x.xxxx'), beat('timbal', 0.5, 'X.....x.X.....x.'), beat('plato', 0.28, `X${'.'.repeat(31)}`, 0.5)],
  }),
  // Tsotha-lanti: no hay suelo donde pisar.
  shamu: boss({
    bpm: 96, lead: 'trompa', second: 'tremolo', low: 'tremolo', reply: 'oboe', choir: 'D2:32',
    motif: bars('D4:8 F4:8', 'G#4:12 A4:4', 'B4:8 G#4:8', 'F4:4 E4:4 D4:8'), answer: bars('D5:4 C#5:4 D5:8', 'B4:4 A#4:4 B4:8', 'G#4:4 A4:4 F4:8', 'D4:16'),
    under: bars('D2:16', 'D2:16', 'G#2:16', 'D2:16'), beats: RITUAL,
  }),
  // Arpello lleva tu corona y tu tema, y los dos le quedan mal. La respuesta es tuya.
  trono: boss({
    bpm: 124, lead: 'trompeta', second: 'trompa', low: 'arco', reply: 'trompa', choir: 'D2:32',
    motif: bars('D4:4 G#4:6 G4:2 F4:4', 'Eb4:4 F4:2 G4:2 G#4:8', 'Bb4:6 G#4:2 G4:4 Eb4:4', 'F4:4 Eb4:4 D4:8'), answer: REY_2,
    under: bars(gallop('D3'), gallop('Eb3'), gallop('Eb3'), gallop('D3')), below: bars(gallop('D3'), gallop('Bb2'), gallop('A2'), gallop('D3')),
    beats: [...WAR.slice(0, 3), beat('plato', 0.28, `X${'.'.repeat(31)}`, 0.5)],
  }),
};

// ——— Avisos: suenan una vez ———

const WIN: Record<StageId, Section> = {
  ladron: section(3, [part('oboe', 0.55, bars('D4:2 F#4:2 G4:2 F#4:2 A4:8', 'Bb4:4 C5:4 D5:8', 'D5:16')), part('arpa', 0.6, bars(HARP.D, HARP.Gm, 'D2+A2+D3+F#3:16')), part('cello', 0.35, bars('D2+A2:16', 'G2+D3:16', 'D2+A2:16'))], [beat('dum', 0.6, `X...x...X...x...X...x...X.xxX.xxX${'.'.repeat(15)}`), beat('pandereta', 0.25, `....x.......x.......x.......x...X${'.'.repeat(15)}`)]),
  mercenario: section(3, [part('trompa', 0.65, bars('D4:4 A4:8 G4:4', 'B4:4 A4:4 C5:8', 'D5:16')), part('trombon', 0.35, bars('D3+A3:16', 'G2+D3:8 C3+G3:8', 'D3+A3:16')), part('cello', 0.35, bars('D2+A2:16', 'G2:8 C2:8', 'D2+A2:16'))], [beat('timbal', 0.6, `X.......X.......X.......X...x.xxX${'.'.repeat(15)}`), beat('plato', 0.35, `${'.'.repeat(32)}X${'.'.repeat(15)}`)]),
  rey: section(3, [part('trompeta', 0.5, bars('D4:4 A4:8 A4:4', 'Bb4:4 C5:4 C#5:8', 'D5:16')), part('trompa', 0.5, bars('D4:4 F4:8 F4:4', 'D4:8 E4:8', 'F#4:16')), part('trombon', 0.4, bars('D3+A3:16', 'Bb2+F3:8 A2+E3:8', 'D3+A3:16')), part('cello', 0.35, bars('D2+A2:16', 'Bb2:8 A2:8', 'D2+A2:16'))], [beat('timbal', 0.65, `X.......X.......X.......XxxxXxxxX${'.'.repeat(15)}`), beat('plato', 0.4, `${'.'.repeat(32)}X${'.'.repeat(15)}`), beat('caja', 0.25, `x.oox.oox.oox.xxx.oox.ooxxxxxxxxX${'.'.repeat(15)}`)]),
};

/** `victoria` al acabar una incursión; `ascenso` al cerrar una etapa; `caida` cuando te matan. */
export type Cue = 'victoria' | 'ascenso' | 'caida';
export const CUES: Record<StageId, Record<Cue, Piece>> = (() => {
  const caida = piece(66, [section(2, [part('trombon', 0.5, bars('A3:4 G3:4 F3:4 Eb3:4', 'D3:16')), part('cello', 0.45, bars('D2+A2:16', 'D2+A2:16')), part('coro', 0.7, 'D2+A2:32')], [beat('gong', 0.6, `X${'.'.repeat(31)}`), beat('bombo', 0.7, `X...............X${'.'.repeat(15)}`)])]);
  const ascenso = piece(84, [section(5, [
    part('trompeta', 0.45, bars(REY_2, 'D5:16')), part('trompa', 0.5, bars(REY_2, 'A4:16')), part('trombon', 0.38, bars('D3+A3:16', 'D3+Bb3:16', 'C#3+A3:16', 'D3+A3:16', 'D3+A3:16')),
    part('cello', 0.4, bars('D2+A2:16', 'Bb2+F3:16', 'A2+E3:16', 'D2+A2:16', 'D2+A2:16')), part('violin', 0.35, bars('F4+A4:16', 'F4+Bb4:16', 'E4+A4:16', 'F#4+A4:16', 'F#4+A4:16')),
  ], [beat('timbal', 0.6, `${'X.......X...x.xx'.repeat(3)}XxxxXxxxXxxxXxxxX${'.'.repeat(15)}`), beat('plato', 0.4, `X${'.'.repeat(47)}X${'.'.repeat(15)}X${'.'.repeat(15)}`)])]);
  const of = (s: StageId): Record<Cue, Piece> => ({ victoria: piece({ ladron: 104, mercenario: 96, rey: 96 }[s], [WIN[s]]), ascenso, caida });
  return { ladron: of('ladron'), mercenario: of('mercenario'), rey: of('rey') };
})();

/** `silencio`: justo antes del jefe no suena casi nada; es el aviso. */
export type Mood = 'mapa' | 'camino' | 'acecho' | 'pelea' | 'jefe' | 'silencio';

const STAGES: Record<StageId, Record<'mapa' | 'camino' | 'pelea', Piece>> = {
  ladron: { mapa: mapaLadron, camino: caminoLadron, pelea: peleaLadron },
  mercenario: { mapa: mapaMercenario, camino: caminoMercenario, pelea: peleaMercenario },
  rey: { mapa: mapaRey, camino: caminoRey, pelea: peleaRey },
};

export function pieceFor(mood: Mood, stage: StageId, place: LevelId | null): Piece {
  if (mood === 'jefe') return place ? BOSSES[place] : STAGES[stage].pelea;
  if (mood === 'acecho') return acecho;
  if (mood === 'silencio') return silencio;
  return STAGES[stage][mood];
}

// ——— Lectura ———

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(note: string): number {
  const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(note) ?? [];
  if (!n) throw new Error(`Nota ilegible: ${note}`);
  return 12 * (Number(o) + 1) + STEP[n]! + (a === '#' ? 1 : a === 'b' ? -1 : 0);
}

export interface Note { at: number; len: number; keys: number[] }
/** Pasa una línea a notas y dice cuánto dura. Exige que las barras caigan en su sitio. */
export function read(line: string, bar: number): { notes: Note[]; len: number } {
  const notes: Note[] = [];
  let at = 0;
  for (const word of line.trim().split(/\s+/)) {
    if (word === '|') { if (at % bar) throw new Error(`Compás descuadrado en ${at}: ${line}`); continue; }
    const [what, n] = word.split(':');
    const len = Number(n);
    if (!(len > 0)) throw new Error(`Duración ilegible: ${word}`);
    if (what !== '-') notes.push({ at, len, keys: what!.split('+').map(midi) });
    at += len;
  }
  return { notes, len: at };
}
