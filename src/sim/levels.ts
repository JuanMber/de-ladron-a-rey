import type { ItemId, Kind } from './types';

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
  /** Se cae de la lista si el mapa ha debilitado al enemigo. */
  spare?: boolean;
  /** Lo que se le cae, la primera vez que juegas la incursión. */
  carries?: ItemId;
}

export interface Encounter {
  x: number;
  /** Empieza sin que te hayan visto. */
  stealth?: boolean;
  /** Oleada: empieza sola en el mismo sitio, pasados estos fotogramas. */
  wait?: number;
  /** Caen flechas mientras dura. */
  volley?: boolean;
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
  encounters: readonly Encounter[];
}

export const LEVELS: Readonly<Record<LevelId, Level>> = {
  callejon: {
    id: 'callejon', name: 'El callejón de la torre', width: 5000, boss: 'captain',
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
      { x: 2500, foes: [
        { kind: 'brute', from: 'right', z: 55 },
        { kind: 'bandit', from: 'left', z: 25, far: 120 },
      ] },
      { x: 3350, foes: [
        { kind: 'guard', from: 'right', z: 20 },
        { kind: 'brute', from: 'right', z: 75, far: 120 },
        { kind: 'bandit', from: 'left', z: 45 },
        { kind: 'guard', from: 'left', z: 95, far: 160, spare: true },
      ] },
      { x: 4300, foes: [
        { kind: 'captain', from: 'right', z: 55 },
        { kind: 'guard', from: 'right', z: 95, far: 140 },
      ] },
    ],
  },
  caravana: {
    id: 'caravana', name: 'La caravana', width: 5200, boss: 'chief',
    encounters: [
      { x: 1000, stealth: true, foes: [
        { kind: 'bandit', from: 'right', z: 30, at: 40, looks: 1 },
        { kind: 'bandit', from: 'right', z: 80, at: 330, looks: 1, patrols: true },
      ] },
      { x: 1950, foes: [
        { kind: 'archer', from: 'right', z: 30, carries: 'loto' },
        { kind: 'bandit', from: 'right', z: 75, far: 60 },
        { kind: 'bandit', from: 'left', z: 50, far: 60 },
      ] },
      { x: 2850, stealth: true, foes: [
        { kind: 'archer', from: 'right', z: 25, at: 20, looks: 1 },
        { kind: 'bandit', from: 'right', z: 60, at: 250, looks: 1, patrols: true },
        { kind: 'archer', from: 'right', z: 90, at: 430, looks: 1 },
      ] },
      { x: 3750, foes: [
        { kind: 'brute', from: 'right', z: 55 },
        { kind: 'archer', from: 'right', z: 95, far: 420 },
        { kind: 'bandit', from: 'left', z: 20, far: 60 },
      ] },
      { x: 4600, foes: [
        { kind: 'chief', from: 'right', z: 55 },
        { kind: 'archer', from: 'right', z: 15, far: 160 },
      ] },
    ],
  },
  mazmorras: {
    id: 'mazmorras', name: 'Las mazmorras', width: 5000, boss: 'priest',
    encounters: [
      { x: 900, stealth: true, foes: [
        { kind: 'cultist', from: 'right', z: 50, at: 80, looks: 1 },
      ] },
      { x: 1700, stealth: true, foes: [
        { kind: 'cultist', from: 'right', z: 25, at: 20, looks: 1, patrols: true },
        { kind: 'cultist', from: 'right', z: 85, at: 330, looks: 1 },
      ] },
      { x: 2600, foes: [
        { kind: 'undead', from: 'right', z: 40 },
        { kind: 'undead', from: 'left', z: 80 },
        { kind: 'cultist', from: 'right', z: 70, far: 180, carries: 'set' },
      ] },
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
      { x: 3650, foes: [
        { kind: 'sorcerer', from: 'right', z: 55 },
      ] },
    ],
  },
  aldea: {
    id: 'aldea', name: 'La aldea', width: 3300, boss: 'lieutenant', ward: 2760,
    encounters: [
      { x: 800, foes: [
        { kind: 'wolf', from: 'right', z: 30 },
        { kind: 'wolf', from: 'left', z: 80, far: 60 },
        { kind: 'merc', from: 'right', z: 60, far: 120 },
      ] },
      { x: 1650, foes: [
        { kind: 'merc', from: 'right', z: 30, carries: 'veneno' },
        { kind: 'merc', from: 'right', z: 85, far: 140 },
        { kind: 'archer', from: 'right', z: 60, far: 220, spare: true },
      ] },
      { x: 2500, foes: [
        { kind: 'torcher', from: 'right', z: 30 },
        { kind: 'torcher', from: 'right', z: 80, far: 260 },
        { kind: 'merc', from: 'left', z: 50, far: 40 },
      ] },
      { x: 2500, wait: 170, foes: [
        { kind: 'torcher', from: 'left', z: 30 },
        { kind: 'torcher', from: 'right', z: 60, far: 160 },
        { kind: 'wolf', from: 'right', z: 90, far: 40 },
        { kind: 'merc', from: 'right', z: 25, far: 240, spare: true },
      ] },
      { x: 2500, wait: 190, foes: [
        { kind: 'lieutenant', from: 'right', z: 55 },
        { kind: 'torcher', from: 'right', z: 20, far: 420 },
        { kind: 'merc', from: 'left', z: 85, far: 200 },
      ] },
    ],
  },
  puente: {
    id: 'puente', name: 'El puente', width: 4300, boss: 'knight',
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
      { x: 2650, volley: true, foes: [
        { kind: 'soldier', from: 'right', z: 35 },
        { kind: 'brute', from: 'right', z: 75, far: 90 },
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
    encounters: [
      { x: 400, foes: [
        { kind: 'wolf', from: 'right', z: 25 },
        { kind: 'wolf', from: 'left', z: 85 },
        { kind: 'wolf', from: 'right', z: 60, far: 200 },
      ] },
      { x: 400, wait: 170, foes: [
        { kind: 'clansman', from: 'right', z: 55 },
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
      { x: 3250, foes: [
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
    encounters: [
      { x: 700, foes: [
        { kind: 'bandit', from: 'right', z: 30 },
        { kind: 'guard', from: 'right', z: 80, far: 120 },
      ] },
      { x: 1550, foes: [
        { kind: 'bandit', from: 'right', z: 25, carries: 'veneno' },
        { kind: 'bandit', from: 'left', z: 85, far: 60 },
        { kind: 'guard', from: 'right', z: 55, far: 180, spare: true },
      ] },
      { x: 2500, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'bandit', from: 'left', z: 90, far: 100 },
        { kind: 'guard', from: 'right', z: 20, far: 220, spare: true },
      ] },
      { x: 2500, wait: 190, foes: [
        { kind: 'outlaw', from: 'right', z: 55 },
        { kind: 'guard', from: 'right', z: 95, far: 120 },
        { kind: 'guard', from: 'left', z: 20, far: 260 },
      ] },
    ],
  },
  shamar: {
    id: 'shamar', name: 'Las puertas de Shamar', width: 3300, boss: 'overlord', ward: 2760,
    encounters: [
      { x: 800, foes: [
        { kind: 'merc', from: 'right', z: 25 },
        { kind: 'merc', from: 'right', z: 60, far: 80 },
        { kind: 'merc', from: 'right', z: 95, far: 160 },
        { kind: 'archer', from: 'right', z: 40, far: 260, spare: true },
      ] },
      { x: 1650, foes: [
        { kind: 'brute', from: 'right', z: 50 },
        { kind: 'merc', from: 'right', z: 90, far: 60, carries: 'fuego' },
        { kind: 'merc', from: 'left', z: 20, far: 120 },
        { kind: 'archer', from: 'right', z: 75, far: 240 },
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
    encounters: [
      { x: 800, foes: [
        { kind: 'merc', from: 'right', z: 20 },
        { kind: 'merc', from: 'right', z: 55, far: 50 },
        { kind: 'merc', from: 'right', z: 90, far: 110 },
        { kind: 'cultist', from: 'right', z: 40, far: 220 },
      ] },
      { x: 1700, volley: true, foes: [
        { kind: 'merc', from: 'right', z: 30 },
        { kind: 'brute', from: 'right', z: 75, far: 60 },
        { kind: 'merc', from: 'left', z: 55, far: 120 },
        { kind: 'archer', from: 'right', z: 20, far: 220, spare: true },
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
      ] },
    ],
  },
  trono: {
    id: 'trono', name: 'La sala del trono', width: 4300, boss: 'usurper',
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
      ] },
      { x: 2650, foes: [
        { kind: 'merc', from: 'right', z: 20, carries: 'xuthal' },
        { kind: 'merc', from: 'left', z: 90, far: 60 },
        { kind: 'guard', from: 'right', z: 55, far: 80 },
        { kind: 'archer', from: 'right', z: 85, far: 220 },
        { kind: 'guard', from: 'left', z: 30, far: 260, spare: true },
      ] },
      { x: 3600, foes: [
        { kind: 'usurper', from: 'right', z: 55 },
        { kind: 'guard', from: 'right', z: 95, far: 120 },
        { kind: 'guard', from: 'right', z: 20, far: 220, spare: true },
      ] },
    ],
  },
};
