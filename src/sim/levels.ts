import type { GoalId, ItemId, Kind, Spot } from './types';

export type LevelId = 'callejon' | 'caravana' | 'mazmorras' | 'torre' | 'aldea' | 'puente' | 'foso' | 'fortaleza'
  | 'alcoba' | 'shamar' | 'shamu' | 'trono';

export interface Spawn {
  kind: Kind;
  /** Por qué lado entra. En los encuentros de sigilo no se usa: ya están ahí. */
  from: 'left' | 'right';
  z: number;
  far?: number;
  /** Sigilo: distancia al punto del encuentro, hacia dónde mira y si se pasea. */
  at?: number;
  looks?: 1 | -1;
  patrols?: boolean;
  dozes?: boolean;
  /** No viene a pelear: corre de lado a lado con la antorcha o, si te han visto, a dar aviso. */
  runs?: boolean;
  /** Lleva el cuerno: con él llama a las flechas. */
  calls?: boolean;
  /** Pelea a la fuerza. */
  captive?: boolean;
  /** Lleva las llaves de las celdas. */
  keys?: boolean;
  /** Va derecho a por quien lleva el estandarte. */
  hunts?: boolean;
  /** Entra por aquí: si se ha cerrado, no viene. */
  via?: string;
  /** Se cae de la lista si el mapa ha debilitado al enemigo. */
  spare?: boolean;
  /** Lo que se le cae, la primera vez que juegas la incursión. */
  carries?: ItemId;
}

export interface Encounter {
  x: number;
  /** Empieza sin que te hayan visto. */
  stealth?: boolean;
  /** Quiénes hay, y dónde, si a la pelea anterior no la oyó nadie: tampoco te esperan. */
  asleep?: readonly Spawn[];
  /** Lo de `asleep` no depende de la pelea anterior, sino de que esto no haya pasado. */
  unless?: string;
  /** Lo de `asleep` pide que no quede encendido ningún fuego de brujo. */
  dark?: boolean;
  /** Oleada: empieza sola en el mismo sitio, pasados estos fotogramas. */
  wait?: number;
  /** Caen flechas mientras dura, o mientras quede en pie alguno de estos. */
  volley?: true | Kind;
  foes: readonly Spawn[];
}

export interface Level {
  id: LevelId;
  name: string;
  width: number;
  boss: Kind;
  /** Dónde está lo que hay que defender. */
  ward?: number;
  /** Desde qué encuentro está tu tropa contigo. */
  relief?: number;
  /** A qué se viene. Los principales, primero. */
  goals?: readonly { id: GoalId; main?: boolean; spare?: number }[];
  /** Lo que se puede registrar, y los tramos donde un carro tapa a quien va agachado. */
  spots?: readonly Spot[];
  shade?: readonly (readonly [number, number])[];
  /** Hasta qué pelea hay camino por el que se cuelan las antorchas. */
  road?: number;
  /** Dónde se clava el estandarte, y en qué pelea ya está clavado. */
  escort?: { x: number; until: number };
  /** En qué pelea aparecen los presos que hayas soltado, y por dónde se van al acabar. */
  riot?: { at: number; out: number };
  /** Boquetes del pretil: por ahí se cae al río. */
  gaps?: readonly (readonly [number, number])[];
  encounters: readonly Encounter[];
}

export const LEVELS: Readonly<Record<LevelId, Level>> = {
  callejon: {
    id: 'callejon', name: 'El callejón de la torre', width: 5000, boss: 'captain',
    goals: [{ id: 'bolsa', main: true }, { id: 'jefe', main: true }, { id: 'aviso' }, { id: 'sacos' }],
    spots: [
      { id: 'saco1', x: 1312, z: 8, need: 40, of: 0, gold: 3 },
      { id: 'saco2', x: 1984, z: 8, need: 50, of: 1, gold: 4 },
      { id: 'saco3', x: 2848, z: 8, need: 55, of: 2, gold: 7 },
      { id: 'saco4', x: 3690, z: 8, need: 55, of: 3, gold: 8 },
    ],
    // Portales, arcos y puestos cerrados.
    shade: [1984, 2443, 2848, 3042, 3262, 3480, 3700, 3945, 4142].map((x) => [x - 105, x + 105] as const),
    encounters: [
      { x: 800, foes: [
        { kind: 'guard', from: 'right', z: 40 },
        { kind: 'guard', from: 'right', z: 85, far: 160, spare: true },
      ] },
      { x: 1650, foes: [
        { kind: 'bandit', from: 'right', z: 30, carries: 'veneno' },
        { kind: 'bandit', from: 'left', z: 80 },
        { kind: 'guard', from: 'right', z: 70, far: 180, spare: true },
      ] },
      // La patrulla: si te ven, el más cercano corre a avisar al capitán.
      { x: 2500, stealth: true, foes: [
        { kind: 'guard', from: 'right', z: 30, at: 60, looks: 1, runs: true },
        { kind: 'guard', from: 'right', z: 85, at: 290, looks: 1, patrols: true, spare: true },
        { kind: 'brute', from: 'right', z: 50, at: 430, looks: 1 },
      ] },
      { x: 3350, foes: [
        { kind: 'guard', from: 'right', z: 20 },
        { kind: 'brute', from: 'right', z: 75, far: 120 },
        { kind: 'bandit', from: 'left', z: 45 },
        { kind: 'guard', from: 'left', z: 95, far: 160, spare: true, runs: true },
      ], asleep: [
        { kind: 'bandit', from: 'right', z: 35, at: 110, looks: -1, dozes: true },
        { kind: 'guard', from: 'right', z: 80, at: 260, looks: 1, patrols: true, runs: true },
        { kind: 'brute', from: 'right', z: 95, at: 410, looks: 1, dozes: true },
      ] },
      // Sin aviso, el capitán cuenta lo suyo de espaldas a la calle.
      { x: 4300, unless: 'paso', foes: [
        { kind: 'captain', from: 'right', z: 55 },
        { kind: 'guard', from: 'right', z: 95, far: 140 },
        { kind: 'guard', from: 'left', z: 25, far: 260, spare: true },
      ], asleep: [
        { kind: 'guard', from: 'right', z: 90, at: 90, looks: 1, patrols: true },
        { kind: 'captain', from: 'right', z: 40, at: 330, looks: 1 },
      ] },
    ],
  },
  caravana: {
    id: 'caravana', name: 'La caravana', width: 5200, boss: 'chief',
    goals: [{ id: 'paga', main: true }, { id: 'jefe', main: true }, { id: 'sigilo' }, { id: 'sacos' }],
    spots: [
      { id: 'saco1', x: 604, z: 8, need: 40, of: 0, gold: 5 },
      { id: 'saco2', x: 1457, z: 8, need: 55, of: 0, gold: 8 },
      { id: 'saco3', x: 2334, z: 8, need: 55, of: 1, gold: 8 },
      { id: 'saco4', x: 3407, z: 8, need: 55, of: 2, gold: 12 },
      { id: 'paga', x: 4000, z: 8, need: 110, of: 3 },
    ],
    shade: [996, 1457, 1841, 2334, 2956, 3407, 3971, 4314, 4771].map((x) => [x - 150, x + 150] as const),
    encounters: [
      { x: 1000, stealth: true, foes: [
        { kind: 'bandit', from: 'right', z: 30, at: 40, looks: 1 },
        { kind: 'bandit', from: 'right', z: 80, at: 330, looks: 1, patrols: true },
      ] },
      { x: 1950, foes: [
        { kind: 'archer', from: 'right', z: 30, carries: 'loto' },
        { kind: 'bandit', from: 'right', z: 75, far: 60 },
        { kind: 'archer', from: 'left', z: 85, far: 120 },
      ], asleep: [
        // Dormidos alrededor de la lumbre: no ven, pero oyen los pasos.
        { kind: 'archer', from: 'right', z: 25, at: 300, looks: 1, dozes: true, carries: 'loto' },
        { kind: 'bandit', from: 'right', z: 95, at: 375, looks: -1, dozes: true },
        { kind: 'bandit', from: 'right', z: 45, at: 470, looks: 1, dozes: true },
      ] },
      { x: 2850, stealth: true, asleep: [
        { kind: 'archer', from: 'right', z: 30, at: 325, looks: 1 },
        { kind: 'bandit', from: 'right', z: 70, at: 410, looks: 1, patrols: true },
        { kind: 'archer', from: 'right', z: 95, at: 490, looks: 1 },
      ], foes: [
        { kind: 'archer', from: 'right', z: 25, at: 20, looks: 1 },
        { kind: 'bandit', from: 'right', z: 60, at: 250, looks: 1, patrols: true },
        { kind: 'archer', from: 'right', z: 90, at: 430, looks: 1 },
      ] },
      { x: 3750, foes: [
        { kind: 'brute', from: 'right', z: 55 },
        { kind: 'archer', from: 'right', z: 95, far: 420 },
        { kind: 'bandit', from: 'left', z: 20, far: 60 },
      ], asleep: [
        // La guardia de la paga: el bruto ronca, y el que pasea mira hacia el carro a la vuelta.
        { kind: 'bandit', from: 'right', z: 30, at: 335, looks: 1, patrols: true },
        { kind: 'brute', from: 'right', z: 85, at: 400, looks: 1, dozes: true },
        { kind: 'archer', from: 'right', z: 60, at: 480, looks: 1 },
      ] },
      { x: 4600, asleep: [
        { kind: 'chief', from: 'right', z: 55, at: 365, looks: 1 },
        { kind: 'archer', from: 'right', z: 15, at: 450, looks: 1, patrols: true },
      ], foes: [
        { kind: 'chief', from: 'right', z: 55 },
        { kind: 'archer', from: 'right', z: 15, far: 160 },
      ] },
    ],
  },
  mazmorras: {
    id: 'mazmorras', name: 'Las mazmorras', width: 5000, boss: 'priest', riot: { at: 3, out: 3500 },
    goals: [{ id: 'salida', main: true }, { id: 'llaves' }, { id: 'cosas' }, { id: 'presos' }],
    spots: [
      { id: 'celda1', kind: 'cell', x: 226, z: 8, need: 60, of: 0 },
      { id: 'cosas', kind: 'gear', x: 1816, z: 8, need: 75, of: 1 },
      { id: 'celda2', kind: 'cell', x: 2774, z: 8, need: 60, of: 2 },
      { id: 'celda3', kind: 'cell', x: 3184, z: 8, need: 60, of: 2 },
    ],
    // Los pilares, la celda abierta y el arco del desagüe.
    shade: [[660, 860], [925, 1075], [1385, 1615], [1925, 2075], [2130, 2330], [2925, 3075]],
    encounters: [
      // El carcelero, solo y de espaldas.
      { x: 900, stealth: true, foes: [
        { kind: 'cultist', from: 'right', z: 50, at: 80, looks: 1, keys: true },
      ] },
      // Entre uno que pasea y otro que vigila, la puerta tras la que guardan tus cosas. El del fondo tiene otro juego de llaves.
      { x: 1700, stealth: true, foes: [
        { kind: 'cultist', from: 'right', z: 25, at: 20, looks: 1, patrols: true },
        { kind: 'cultist', from: 'right', z: 85, at: 330, looks: 1, keys: true },
      ] },
      { x: 2600, foes: [
        { kind: 'undead', from: 'right', z: 40 },
        { kind: 'undead', from: 'left', z: 80 },
        { kind: 'cultist', from: 'right', z: 70, far: 180, carries: 'set' },
      ], asleep: [
        // En silencio, aún no han levantado a los muertos.
        { kind: 'cultist', from: 'right', z: 75, at: -140, looks: 1, patrols: true },
        { kind: 'cultist', from: 'right', z: 40, at: 350, looks: 1, carries: 'set' },
      ] },
      // El motín: por la izquierda, con los suyos, llegan los presos que hayas soltado.
      { x: 3450, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'cultist', from: 'left', z: 25, far: 80 },
        { kind: 'cultist', from: 'right', z: 90, far: 160 },
      ] },
      { x: 4350, foes: [
        { kind: 'priest', from: 'right', z: 55 },
        { kind: 'undead', from: 'right', z: 95, far: 120 },
        { kind: 'cultist', from: 'left', z: 30, far: 200 },
      ] },
    ],
  },
  torre: {
    id: 'torre', name: 'La Torre del Elefante', width: 4300, boss: 'sorcerer',
    goals: [{ id: 'corazon', main: true }, { id: 'jefe', main: true }, { id: 'fuegos' }, { id: 'sacos' }],
    spots: [
      { id: 'fuego1', kind: 'fire', x: 500, z: 8, need: 50, of: 0 },
      { id: 'joya1', x: 790, z: 8, need: 60, of: 0, gold: 8 },
      { id: 'joya2', x: 1500, z: 8, need: 60, of: 1, gold: 6 },
      { id: 'fuego2', kind: 'fire', x: 1679, z: 8, need: 70, of: 1 },
      { id: 'joya3', x: 2210, z: 8, need: 60, of: 1, gold: 8 },
      { id: 'fuego3', kind: 'fire', x: 2500, z: 8, need: 70, of: 2 },
      { id: 'corazon', kind: 'heart', x: 3763, z: 8, need: 90, of: 4 },
    ],
    // Los pilares, las hornacinas y la librería. Con su fuego apagado, también lo que alumbraba.
    shade: [[700, 880], [925, 1075], [1925, 2075], [2940, 3330]],
    encounters: [
      { x: 900, stealth: true, foes: [
        { kind: 'cultist', from: 'right', z: 30, at: 30, looks: 1, patrols: true, carries: 'loto' },
        { kind: 'cultist', from: 'right', z: 80, at: 260, looks: 1 },
        { kind: 'archer', from: 'right', z: 50, at: 440, looks: 1 },
      ] },
      { x: 1800, foes: [
        { kind: 'undead', from: 'right', z: 30 },
        { kind: 'undead', from: 'left', z: 85, spare: true },
        { kind: 'cultist', from: 'right', z: 60, far: 140 },
        { kind: 'archer', from: 'right', z: 95, far: 220 },
      ] },
      { x: 2700, foes: [
        { kind: 'brute', from: 'right', z: 55 },
        { kind: 'undead', from: 'left', z: 30, far: 60, spare: true },
        { kind: 'cultist', from: 'left', z: 90, far: 160, carries: 'fuego' },
      ] },
      { x: 2700, wait: 200, foes: [
        { kind: 'spider', from: 'right', z: 55 },
      ] },
      // Con los tres fuegos apagados, Yara no ha visto nada: sueña con el loto en su trono, y el Corazón está al otro lado.
      { x: 3650, dark: true, foes: [
        { kind: 'sorcerer', from: 'right', z: 55 },
      ], asleep: [
        { kind: 'sorcerer', from: 'right', z: 30, at: -140, looks: -1, dozes: true },
      ] },
    ],
  },
  aldea: {
    id: 'aldea', name: 'La aldea', width: 3300, boss: 'lieutenant', ward: 2760, road: 2,
    goals: [{ id: 'granero', main: true }, { id: 'jefe', main: true }, { id: 'antorchas' }],
    encounters: [
      { x: 800, foes: [
        { kind: 'wolf', from: 'right', z: 30 },
        { kind: 'wolf', from: 'left', z: 80, far: 60 },
        { kind: 'merc', from: 'right', z: 60, far: 120 },
      ] },
      { x: 1650, foes: [
        { kind: 'merc', from: 'right', z: 30, carries: 'veneno' },
        // Los de las antorchas vienen por detrás y no se paran: van al granero.
        { kind: 'torcher', from: 'left', z: 80, far: 240, runs: true },
        { kind: 'merc', from: 'right', z: 85, far: 140 },
        { kind: 'torcher', from: 'left', z: 35, far: 760, runs: true, spare: true },
      ] },
      { x: 2500, foes: [
        { kind: 'torcher', from: 'right', z: 30 },
        { kind: 'torcher', from: 'right', z: 80, far: 260 },
        { kind: 'merc', from: 'left', z: 50, far: 40 },
      ] },
      { x: 2500, wait: 230, foes: [
        { kind: 'torcher', from: 'left', z: 30 },
        { kind: 'torcher', from: 'right', z: 60, far: 160 },
        { kind: 'wolf', from: 'right', z: 90, far: 40 },
        { kind: 'merc', from: 'right', z: 25, far: 240, spare: true },
      ] },
      { x: 2500, wait: 250, foes: [
        { kind: 'lieutenant', from: 'right', z: 55 },
        { kind: 'torcher', from: 'right', z: 20, far: 420 },
        { kind: 'merc', from: 'left', z: 85, far: 200 },
      ] },
    ],
  },
  puente: {
    id: 'puente', name: 'El puente', width: 4300, boss: 'knight',
    goals: [{ id: 'orilla', main: true }, { id: 'jefe', main: true }, { id: 'cuerno' }, { id: 'rio' }, { id: 'hombres' }],
    gaps: [[1614, 1812], [2664, 2862]],
    encounters: [
      { x: 800, foes: [
        { kind: 'soldier', from: 'right', z: 30 },
        { kind: 'soldier', from: 'right', z: 80, far: 60 },
        { kind: 'archer', from: 'right', z: 55, far: 200, spare: true },
      ] },
      { x: 1700, foes: [
        { kind: 'soldier', from: 'right', z: 25 },
        { kind: 'merc', from: 'right', z: 60, far: 70, carries: 'loto' },
        { kind: 'soldier', from: 'right', z: 95, far: 160 },
        { kind: 'wolf', from: 'left', z: 45, far: 40 },
      ] },
      // El del cuerno, detrás de los escudos: o vas a por él, o peleas bajo las flechas.
      { x: 2650, foes: [
        { kind: 'soldier', from: 'right', z: 35 },
        { kind: 'brute', from: 'right', z: 75, far: 90 },
        { kind: 'archer', from: 'right', z: 50, far: 150, calls: true },
        { kind: 'merc', from: 'right', z: 20, far: 210, spare: true },
      ] },
      { x: 3600, foes: [
        { kind: 'knight', from: 'right', z: 55 },
        { kind: 'soldier', from: 'right', z: 20, far: 120 },
        { kind: 'archer', from: 'right', z: 90, far: 200 },
      ] },
    ],
  },
  foso: {
    id: 'foso', name: 'El foso', width: 960, boss: 'ape',
    goals: [{ id: 'rondas', main: true }, { id: 'jefe', main: true }, { id: 'publico' }, { id: 'cautivo' }],
    encounters: [
      { x: 400, foes: [
        { kind: 'wolf', from: 'right', z: 25 },
        { kind: 'wolf', from: 'left', z: 85 },
        { kind: 'wolf', from: 'right', z: 60, far: 200 },
      ] },
      { x: 400, wait: 170, foes: [
        { kind: 'clansman', from: 'right', z: 55, captive: true },
        { kind: 'merc', from: 'left', z: 40, far: 80, carries: 'veneno' },
        { kind: 'wolf', from: 'left', z: 85, far: 220 },
      ] },
      { x: 400, wait: 170, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'wolf', from: 'left', z: 20, far: 60 },
        { kind: 'wolf', from: 'left', z: 90, far: 160 },
      ] },
      { x: 400, wait: 210, foes: [
        { kind: 'ape', from: 'right', z: 55 },
      ] },
    ],
  },
  fortaleza: {
    id: 'fortaleza', name: 'La fortaleza', width: 4700, boss: 'general',
    goals: [{ id: 'porton', main: true }, { id: 'jefe', main: true }, { id: 'catapultas' }, { id: 'muralla' }, { id: 'hombres' }],
    // Las catapultas son suyas: la primera apunta a las almenas y la otra, a la puerta. Dentro, la escalera de la muralla.
    spots: [
      { id: 'catapulta1', x: 745, z: 8, need: 80, of: 0, kind: 'engine' },
      { id: 'catapulta2', x: 2345, z: 8, need: 90, of: 2, kind: 'engine', when: 'fight' },
      { id: 'escalera', x: 3527, z: 6, need: 130, of: 3, kind: 'stair' },
    ],
    encounters: [
      { x: 800, foes: [
        { kind: 'soldier', from: 'right', z: 30 },
        { kind: 'merc', from: 'right', z: 80, far: 80 },
        { kind: 'soldier', from: 'right', z: 55, far: 200, spare: true },
      ] },
      { x: 1650, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'merc', from: 'right', z: 90, far: 120 },
        { kind: 'wolf', from: 'left', z: 20, far: 60 },
        { kind: 'archer', from: 'right', z: 30, far: 220, spare: true },
      ] },
      { x: 2350, volley: true, foes: [
        { kind: 'gate', from: 'right', z: 55, at: 400 },
        { kind: 'merc', from: 'left', z: 50, far: 260 },
      ] },
      { x: 3250, volley: true, foes: [
        { kind: 'merc', from: 'right', z: 30, carries: 'xuthal' },
        { kind: 'soldier', from: 'right', z: 75, far: 60 },
        { kind: 'soldier', from: 'right', z: 20, far: 180, spare: true },
        { kind: 'merc', from: 'left', z: 90, far: 140 },
      ] },
      { x: 4150, foes: [
        { kind: 'general', from: 'right', z: 55 },
        { kind: 'merc', from: 'right', z: 95, far: 160 },
      ] },
    ],
  },
  alcoba: {
    id: 'alcoba', name: 'La alcoba real', width: 3200, boss: 'outlaw', relief: 3,
    goals: [{ id: 'guardia', main: true }, { id: 'jefe', main: true }, { id: 'puertas' }, { id: 'arnes' }],
    spots: [
      { id: 'puerta1', x: 230, z: 8, need: 70, of: 0, kind: 'bar' },
      { id: 'puerta2', x: 1774, z: 8, need: 70, of: 1, kind: 'bar' },
      { id: 'arnes', x: 2182, z: 8, need: 170, of: 2, kind: 'armour', when: 'after' },
    ],
    encounters: [
      { x: 700, foes: [
        { kind: 'bandit', from: 'right', z: 30 },
        { kind: 'guard', from: 'right', z: 80, far: 120 },
      ] },
      { x: 1550, foes: [
        { kind: 'bandit', from: 'right', z: 25, carries: 'veneno' },
        { kind: 'bandit', from: 'left', z: 85, far: 60, via: 'puerta1' },
        { kind: 'guard', from: 'right', z: 55, far: 180, spare: true },
      ] },
      { x: 2300, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'bandit', from: 'left', z: 90, far: 100, via: 'puerta2' },
        { kind: 'guard', from: 'right', z: 20, far: 220, spare: true },
      ] },
      { x: 2300, wait: 190, foes: [
        { kind: 'outlaw', from: 'right', z: 55 },
        { kind: 'guard', from: 'right', z: 95, far: 120 },
        { kind: 'guard', from: 'left', z: 20, far: 260, via: 'puerta2' },
      ] },
    ],
  },
  shamar: {
    id: 'shamar', name: 'Las puertas de Shamar', width: 3300, boss: 'overlord', ward: 2760, escort: { x: 2580, until: 2 },
    goals: [{ id: 'puerta', main: true }, { id: 'jefe', main: true }, { id: 'estandarte' }],
    encounters: [
      { x: 800, foes: [
        { kind: 'merc', from: 'right', z: 25 },
        { kind: 'merc', from: 'right', z: 60, far: 80 },
        { kind: 'merc', from: 'right', z: 95, far: 160, hunts: true },
        { kind: 'archer', from: 'right', z: 40, far: 260, spare: true },
      ] },
      { x: 1650, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'merc', from: 'right', z: 90, far: 60, carries: 'fuego', hunts: true },
        { kind: 'merc', from: 'left', z: 20, far: 120, hunts: true },
        { kind: 'archer', from: 'right', z: 75, far: 240 },
        { kind: 'merc', from: 'left', z: 70, far: 330, spare: true },
      ] },
      { x: 2500, foes: [
        { kind: 'torcher', from: 'right', z: 30 },
        { kind: 'torcher', from: 'left', z: 80, far: 60 },
        { kind: 'merc', from: 'right', z: 55, far: 140 },
        { kind: 'merc', from: 'left', z: 25, far: 220, spare: true },
      ] },
      { x: 2500, wait: 170, foes: [
        { kind: 'torcher', from: 'right', z: 20 },
        { kind: 'torcher', from: 'right', z: 90, far: 180 },
        { kind: 'iron', from: 'left', z: 55, far: 60 },
        { kind: 'torcher', from: 'left', z: 35, far: 380, spare: true },
      ] },
      { x: 2500, wait: 190, foes: [
        { kind: 'overlord', from: 'right', z: 55 },
        { kind: 'merc', from: 'right', z: 20, far: 120 },
        { kind: 'merc', from: 'left', z: 90, far: 220 },
      ] },
    ],
  },
  shamu: {
    id: 'shamu', name: 'La llanura de Shamu', width: 4300, boss: 'warlock',
    goals: [{ id: 'altar', main: true }, { id: 'jefe', main: true }, { id: 'fosa' }, { id: 'hombres', spare: 4 }],
    spots: [
      { id: 'losa', x: 2555, z: 8, need: 110, of: 2, kind: 'grave', when: 'fight' },
      { id: 'altar', x: 3796, z: 10, need: 80, of: 3, kind: 'fire' },
    ],
    encounters: [
      { x: 800, foes: [
        { kind: 'merc', from: 'right', z: 20 },
        { kind: 'merc', from: 'right', z: 55, far: 50 },
        { kind: 'merc', from: 'right', z: 90, far: 110 },
        { kind: 'cultist', from: 'right', z: 40, far: 220 },
      ] },
      // Las flechas son de esos dos: calladas ellas, callado el cielo.
      { x: 1700, volley: 'archer', foes: [
        { kind: 'merc', from: 'right', z: 30 },
        { kind: 'brute', from: 'right', z: 75, far: 60 },
        { kind: 'merc', from: 'left', z: 55, far: 120 },
        { kind: 'archer', from: 'right', z: 20, far: 200 },
        { kind: 'archer', from: 'right', z: 95, far: 280, spare: true },
      ] },
      { x: 2650, foes: [
        { kind: 'undead', from: 'right', z: 25 },
        { kind: 'undead', from: 'right', z: 85, far: 60 },
        { kind: 'undead', from: 'left', z: 50, far: 40 },
        { kind: 'cultist', from: 'right', z: 60, far: 160, carries: 'set' },
        { kind: 'merc', from: 'right', z: 95, far: 260, spare: true },
      ] },
      { x: 3600, foes: [
        { kind: 'warlock', from: 'right', z: 55 },
        { kind: 'cultist', from: 'right', z: 20, far: 120 },
        { kind: 'merc', from: 'right', z: 90, far: 60 },
        // Lo que siga saliendo de la fosa viene detrás de ti.
        { kind: 'undead', from: 'left', z: 30, far: 60, via: 'losa' },
      ] },
    ],
  },
  trono: {
    id: 'trono', name: 'La sala del trono', width: 4300, boss: 'usurper',
    goals: [{ id: 'sala', main: true }, { id: 'jefe', main: true }, { id: 'leales' }, { id: 'clemencia' }, { id: 'rostro' }],
    spots: [
      { id: 'leal1', x: 1774, z: 8, need: 70, of: 1, kind: 'loyal' },
      { id: 'leal2', x: 2230, z: 8, need: 70, of: 1, kind: 'loyal' },
      { id: 'espejo', x: 3890, z: 8, need: 130, of: 3, kind: 'mirror' },
    ],
    encounters: [
      { x: 800, foes: [
        { kind: 'guard', from: 'right', z: 25 },
        { kind: 'guard', from: 'right', z: 80, far: 60 },
        { kind: 'bandit', from: 'left', z: 50, far: 80 },
        { kind: 'archer', from: 'right', z: 55, far: 240, spare: true },
      ] },
      { x: 1700, foes: [
        { kind: 'brute', from: 'right', z: 30 },
        { kind: 'brute', from: 'left', z: 85, far: 140 },
        { kind: 'guard', from: 'right', z: 60, far: 120 },
        { kind: 'archer', from: 'right', z: 90, far: 260 },
      ] },
      { x: 2650, foes: [
        { kind: 'brute', from: 'right', z: 60, far: 30 },
        { kind: 'merc', from: 'right', z: 20, carries: 'xuthal' },
        { kind: 'merc', from: 'left', z: 90, far: 60 },
        { kind: 'guard', from: 'right', z: 55, far: 80 },
        { kind: 'archer', from: 'right', z: 85, far: 220 },
        { kind: 'guard', from: 'left', z: 30, far: 260, spare: true },
      ] },
      { x: 3600, foes: [
        { kind: 'usurper', from: 'right', z: 55 },
        { kind: 'guard', from: 'right', z: 95, far: 120 },
        { kind: 'brute', from: 'left', z: 30, far: 200 },
        { kind: 'guard', from: 'right', z: 20, far: 220, spare: true },
      ] },
    ],
  },
};

/** El mismo sitio, pero se puede empezar por la pelea del jefe aunque llegue en oleada. Para medir y para la versión de prueba. */
export const bossOnly = (l: Level): Level => ({ ...l, encounters: l.encounters.map((e, i, all) => (i === all.length - 1 ? { ...e, wait: undefined } : e)) });
