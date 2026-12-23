import type { Tuning } from './tuning';

export type Kind = 'hero' | 'guard' | 'bandit' | 'brute' | 'captain';
export type AttackId = 'light' | 'heavy' | 'slash' | 'stab' | 'smash' | 'cut' | 'sweep' | 'execute';

export type State =
  | 'idle' | 'walk' | 'attack' | 'block' | 'dodge' | 'stagger' | 'down'
  | 'reach' | 'grab' | 'held' | 'finish' | 'finished'
  | 'surrender' | 'kneel' | 'dead' | 'gone';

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
  mood: Mood;
  cooldown: number;
  engaged: number;
  drift: number;
  /** Distancia caminada, para animar los pasos. */
  walked: number;
}

export interface Input {
  x: number;
  z: number;
  block: boolean;
  light: boolean;
  heavy: boolean;
  dodge: boolean;
  grab: boolean;
}

export type Action = 'light' | 'heavy' | 'dodge' | 'grab';

export type SimEvent =
  | { type: 'swing'; id: number; attack: AttackId; x: number; z: number }
  | { type: 'hit'; id: number; x: number; z: number; dir: 1 | -1; damage: number; heavy: boolean }
  | { type: 'block' | 'clang' | 'guardBreak' | 'shieldBreak'; id: number; x: number; z: number; dir: 1 | -1 }
  | { type: 'finisher' | 'death' | 'surrender' | 'flee' | 'doubt' | 'grab' | 'throw' | 'fall' | 'dodge' | 'exhausted' | 'kneel'; id: number; x: number; z: number }
  | { type: 'encounter'; index: number }
  | { type: 'clear'; index: number };

export type Phase = 'walk' | 'fight' | 'choice' | 'dead' | 'end';

export interface World {
  tuning: Tuning;
  rng: number;
  frame: number;
  hitstop: number;
  shake: number;
  camX: number;
  hero: Fighter;
  foes: Fighter[];
  /** Encuentro actual o el siguiente por empezar. */
  encounter: number;
  phase: Phase;
  phaseT: number;
  ending: 'killed' | 'spared' | null;
  buffer: { action: Action; ttl: number } | null;
  blockHeld: boolean;
  events: SimEvent[];
  nextId: number;
  stats: { frames: number; deaths: number; finished: number; fled: number; hitsTaken: number };
}
