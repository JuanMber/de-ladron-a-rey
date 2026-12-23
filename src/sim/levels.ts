import type { Kind } from './types';

export type LevelId = 'callejon' | 'caravana' | 'mazmorras' | 'torre';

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
}

export interface Encounter {
  x: number;
  /** Empieza sin que te hayan visto. */
  stealth?: boolean;
  foes: readonly Spawn[];
}

export interface Level {
  id: LevelId;
  name: string;
  width: number;
  boss: Kind;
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
        { kind: 'bandit', from: 'right', z: 30 },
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
        { kind: 'archer', from: 'right', z: 30 },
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
        { kind: 'archer', from: 'right', z: 95, far: 100 },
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
        { kind: 'cultist', from: 'right', z: 70, far: 180 },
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
    id: 'torre', name: 'La torre', width: 4300, boss: 'sorcerer',
    encounters: [
      { x: 900, stealth: true, foes: [
        { kind: 'cultist', from: 'right', z: 30, at: 30, looks: 1, patrols: true },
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
        { kind: 'cultist', from: 'left', z: 90, far: 160 },
      ] },
      { x: 3650, foes: [
        { kind: 'sorcerer', from: 'right', z: 55 },
      ] },
    ],
  },
};
