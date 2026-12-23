/**
 * Todos los números que deciden cómo se siente el combate.
 * Tiempos en fotogramas (60 por segundo), distancias en píxeles de mundo.
 */
import type { AttackId, Kind, Setup, WeaponId } from './types';

/** Lo que se puede ajustar en vivo desde el panel. */
export interface Tuning {
  /** Multiplicadores del peso. */
  hitstop: number;
  shake: number;
  knockback: number;
  heroWindup: number;
  foeWindup: number;
  /** Daño y resistencia. */
  lightDamage: number;
  heavyDamage: number;
  foeDamage: number;
  staminaRegen: number;
  /** Enemigos. */
  maxAttackers: number;
  fearOnFinish: number;
}

export const DEFAULT_TUNING: Readonly<Tuning> = {
  hitstop: 1,
  shake: 1,
  knockback: 1,
  heroWindup: 1,
  foeWindup: 1,
  lightDamage: 10,
  heavyDamage: 26,
  foeDamage: 1,
  staminaRegen: 0.6,
  maxAttackers: 2,
  fearOnFinish: 45,
};

export interface TuningField {
  key: keyof Tuning;
  label: string;
  group: 'Peso' | 'Daño y estamina' | 'Enemigos';
  min: number;
  max: number;
  step: number;
}

export const TUNING_FIELDS: readonly TuningField[] = [
  { key: 'hitstop', label: 'Pausa al impactar', group: 'Peso', min: 0, max: 3, step: 0.1 },
  { key: 'shake', label: 'Sacudida de cámara', group: 'Peso', min: 0, max: 3, step: 0.1 },
  { key: 'knockback', label: 'Retroceso', group: 'Peso', min: 0, max: 3, step: 0.1 },
  { key: 'heroWindup', label: 'Anticipación del héroe', group: 'Peso', min: 0.4, max: 2, step: 0.1 },
  { key: 'foeWindup', label: 'Anticipación enemiga', group: 'Peso', min: 0.4, max: 2, step: 0.1 },
  { key: 'lightDamage', label: 'Daño del golpe ligero', group: 'Daño y estamina', min: 2, max: 30, step: 1 },
  { key: 'heavyDamage', label: 'Daño del golpe pesado', group: 'Daño y estamina', min: 5, max: 80, step: 1 },
  { key: 'foeDamage', label: 'Daño enemigo', group: 'Daño y estamina', min: 0, max: 3, step: 0.1 },
  { key: 'staminaRegen', label: 'Recuperación de estamina', group: 'Daño y estamina', min: 0.1, max: 2, step: 0.05 },
  { key: 'maxAttackers', label: 'Atacantes a la vez', group: 'Enemigos', min: 1, max: 4, step: 1 },
  { key: 'fearOnFinish', label: 'Miedo tras un remate', group: 'Enemigos', min: 0, max: 100, step: 5 },
];

/** Acepta cualquier cosa (ajustes guardados, texto pegado) y devuelve ajustes válidos. */
export function sanitizeTuning(raw: unknown): Tuning {
  const out: Tuning = { ...DEFAULT_TUNING };
  if (typeof raw !== 'object' || raw === null) return out;
  for (const f of TUNING_FIELDS) {
    const v = (raw as Record<string, unknown>)[f.key];
    if (typeof v === 'number' && Number.isFinite(v)) out[f.key] = Math.min(f.max, Math.max(f.min, v));
  }
  out.maxAttackers = Math.round(out.maxAttackers);
  return out;
}

export interface AttackSpec {
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  reach: number;
  stamina: number;
  knockback: number;
  shieldDamage: number;
  hitstop: number;
  /** Tira al suelo en lugar de solo aturdir. */
  topples: boolean;
  /** Avance por fotograma mientras el golpe está activo. */
  lunge: number;
  /** No golpea con el cuerpo: lanza o conjura algo al llegar al momento activo. */
  ranged?: boolean;
}

/** El daño del héroe viene de `Tuning`; aquí vale 0. */
export const ATTACKS: Readonly<Record<AttackId, AttackSpec>> = {
  light:   { windup: 9,  active: 4, recovery: 14, damage: 0,  reach: 112, stamina: 14, knockback: 4,  shieldDamage: 4,  hitstop: 5,  topples: false, lunge: 3 },
  heavy:   { windup: 27, active: 5, recovery: 27, damage: 0,  reach: 132, stamina: 30, knockback: 12, shieldDamage: 34, hitstop: 12, topples: true,  lunge: 6 },
  slash:   { windup: 32, active: 4, recovery: 34, damage: 13, reach: 112, stamina: 0,  knockback: 6,  shieldDamage: 0,  hitstop: 6,  topples: false, lunge: 3 },
  stab:    { windup: 21, active: 4, recovery: 26, damage: 9,  reach: 92,  stamina: 0,  knockback: 4,  shieldDamage: 0,  hitstop: 4,  topples: false, lunge: 7 },
  smash:   { windup: 48, active: 6, recovery: 50, damage: 28, reach: 138, stamina: 0,  knockback: 14, shieldDamage: 0,  hitstop: 13, topples: true,  lunge: 4 },
  cut:     { windup: 27, active: 4, recovery: 16, damage: 14, reach: 126, stamina: 0,  knockback: 6,  shieldDamage: 0,  hitstop: 6,  topples: false, lunge: 5 },
  sweep:   { windup: 18, active: 5, recovery: 40, damage: 16, reach: 132, stamina: 0,  knockback: 9,  shieldDamage: 0,  hitstop: 8,  topples: false, lunge: 6 },
  execute: { windup: 50, active: 6, recovery: 54, damage: 32, reach: 146, stamina: 0,  knockback: 15, shieldDamage: 0,  hitstop: 14, topples: true,  lunge: 9 },
  claw:    { windup: 36, active: 5, recovery: 40, damage: 12, reach: 96,  stamina: 0,  knockback: 5,  shieldDamage: 0,  hitstop: 5,  topples: false, lunge: 3 },
  pierce:  { windup: 30, active: 5, recovery: 32, damage: 15, reach: 158, stamina: 0,  knockback: 7,  shieldDamage: 0,  hitstop: 6,  topples: false, lunge: 5 },
  shoot:      { windup: 54, active: 1, recovery: 34, damage: 11, reach: 700, stamina: 0, knockback: 5, shieldDamage: 0, hitstop: 5, topples: false, lunge: 0, ranged: true },
  throwKnife: { windup: 34, active: 1, recovery: 26, damage: 9,  reach: 520, stamina: 0, knockback: 4, shieldDamage: 0, hitstop: 4, topples: false, lunge: 0, ranged: true },
  serpents:   { windup: 46, active: 1, recovery: 54, damage: 18, reach: 620, stamina: 0, knockback: 6, shieldDamage: 0, hitstop: 8, topples: false, lunge: 0, ranged: true },
  bolt:       { windup: 44, active: 1, recovery: 40, damage: 15, reach: 700, stamina: 0, knockback: 7, shieldDamage: 0, hitstop: 7, topples: false, lunge: 0, ranged: true },
  eruption:   { windup: 50, active: 1, recovery: 66, damage: 20, reach: 700, stamina: 0, knockback: 6, shieldDamage: 0, hitstop: 9, topples: false, lunge: 0, ranged: true },
};

/** Cada arma cambia los golpes del héroe; los números son multiplicadores. */
export interface WeaponSpec {
  name: string;
  hint: string;
  uses: number;
  windup: number;
  recovery: number;
  damage: number;
  reach: number;
  stamina: number;
  shieldDamage: number;
  /** Vida (0-1) por debajo de la que se puede rematar. */
  finishAt: number;
}

export const WEAPONS: Readonly<Record<WeaponId, WeaponSpec>> = {
  sword:  { name: 'Espada vieja', hint: 'Equilibrada. No se rompe.', uses: Infinity, windup: 1, recovery: 1, damage: 1, reach: 1, stamina: 1, shieldDamage: 1, finishAt: 0.35 },
  axe:    { name: 'Hacha', hint: 'Lenta. Un golpe pesado parte un escudo.', uses: 60, windup: 1.25, recovery: 1.1, damage: 1.35, reach: 1, stamina: 1.2, shieldDamage: 2.2, finishAt: 0.35 },
  spear:  { name: 'Lanza', hint: 'Llega más lejos que nadie.', uses: 55, windup: 1.1, recovery: 1.1, damage: 1, reach: 1.38, stamina: 1, shieldDamage: 0.8, finishAt: 0.35 },
  dagger: { name: 'Daga', hint: 'Rápida y corta. Remata antes.', uses: 90, windup: 0.65, recovery: 0.72, damage: 0.66, reach: 0.8, stamina: 0.8, shieldDamage: 0.6, finishAt: 0.5 },
};

export const DEFAULT_SETUP: Readonly<Setup> = {
  weapon: 'sword', uses: Infinity, maxHp: 100, blockCost: 1, sight: 1, wine: 1,
  guardMorale: 1, crowMorale: 1, hunter: false, fewerFoes: false, bossHp: 1,
};

export type Side = 'guardia' | 'cuervos' | 'culto';

export interface KindSpec {
  name: string;
  side: Side | null;
  boss?: boolean;
  /** Prefiere pelear de lejos, a esta distancia. */
  keeps?: number;
  /** Se levanta una vez si no se le tumba con un golpe pesado o un remate. */
  rises?: boolean;
  hp: number;
  speed: number;
  shield: number;
  /** Valor inicial. Infinity: no conoce el miedo. */
  morale: number;
  /** Los golpes ligeros no interrumpen sus ataques. */
  sturdy: boolean;
  attacks: readonly AttackId[];
  /** Fotogramas entre ataques. */
  cooldown: readonly [number, number];
  /** Distancia a la que espera su turno. */
  hover: number;
  scale: number;
}

export const KINDS: Readonly<Record<Kind, KindSpec>> = {
  hero:    { name: 'El ladrón', side: null, hp: 100, speed: 3.3, shield: 0,  morale: Infinity, sturdy: false, attacks: [], cooldown: [0, 0], hover: 0, scale: 1.08 },
  guard:   { name: 'Guardia', side: 'guardia', hp: 46, speed: 2.0, shield: 0,  morale: 65, sturdy: false, attacks: ['slash'], cooldown: [50, 110], hover: 190, scale: 1 },
  bandit:  { name: 'Bandido', side: 'cuervos', hp: 32, speed: 3.1, shield: 0,  morale: 45, sturdy: false, attacks: ['stab'], cooldown: [45, 95], hover: 240, scale: 0.96 },
  brute:   { name: 'Bruto', side: null, hp: 95, speed: 1.4, shield: 62, morale: 95, sturdy: true, attacks: ['smash'], cooldown: [55, 110], hover: 170, scale: 1.3 },
  captain: { name: 'Capitán de la guardia', side: 'guardia', boss: true, hp: 210, speed: 2.4, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute'], cooldown: [35, 80], hover: 180, scale: 1.18 },
  archer:  { name: 'Arquero', side: 'cuervos', keeps: 360, hp: 28, speed: 2.3, shield: 0, morale: 50, sturdy: false, attacks: ['shoot'], cooldown: [70, 130], hover: 360, scale: 0.98 },
  cultist: { name: 'Cultista', side: 'culto', hp: 42, speed: 2.5, shield: 0, morale: 130, sturdy: false, attacks: ['stab'], cooldown: [40, 90], hover: 200, scale: 1 },
  undead:  { name: 'Muerto viviente', side: 'culto', rises: true, hp: 36, speed: 1.15, shield: 0, morale: Infinity, sturdy: true, attacks: ['claw'], cooldown: [30, 70], hover: 130, scale: 1 },
  hunter:  { name: 'Cazarrecompensas', side: null, hp: 78, speed: 2.5, shield: 0, morale: 110, sturdy: false, attacks: ['pierce'], cooldown: [40, 85], hover: 210, scale: 1.08 },
  chief:   { name: 'El Tuerto', side: 'cuervos', boss: true, hp: 190, speed: 3, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'throwKnife', 'execute'], cooldown: [30, 70], hover: 230, scale: 1.12 },
  priest:  { name: 'Sacerdote serpiente', side: 'culto', boss: true, keeps: 330, hp: 190, speed: 2, shield: 0, morale: Infinity, sturdy: true, attacks: ['serpents', 'stab'], cooldown: [55, 100], hover: 330, scale: 1.12 },
  sorcerer:{ name: 'El hechicero', side: 'culto', boss: true, keeps: 380, hp: 195, speed: 1.8, shield: 0, morale: Infinity, sturdy: true, attacks: ['bolt', 'eruption'], cooldown: [45, 85], hover: 380, scale: 1.2 },
};

export const RULES = {
  stamina: 100,
  /** Fotogramas sin gastar antes de empezar a recuperar. */
  regenDelay: 28,
  /** Estamina que hace falta para dejar de estar agotado. */
  recoverAt: 30,
  exhaustedDamage: 1.5,
  dodgeCost: 22,
  dodgeFrames: 24,
  dodgeSafe: [2, 15],
  dodgeSpeed: 8.5,
  blockCostPerDamage: 1.5,
  /** Margen de profundidad para que un golpe acierte. */
  depth: 22,
  /** Golpes ligeros seguidos antes de que el enemigo se separe. */
  comboLimit: 3,
  comboWindow: 48,
  grabCost: 12,
  grabReach: 82,
  grabWindup: 8,
  grabMiss: 30,
  holdFrames: 90,
  holdDistance: 50,
  finishFrames: 62,
  finishImpact: 32,
  throwDamage: 12,
  downFrames: 52,
  safeAfterHit: 26,
  /** Vida que recupera el héroe al limpiar un encuentro por sí solo; el resto lo pone el vino. */
  breather: 25,
  fearRadius: 460,
  bufferFrames: 10,
  wineHeal: 45,
  drinkFrames: 44,
  drinkAt: 28,
  /** Cada trago suma; por encima del límite, el suelo se mueve. */
  drunkPerDrink: 900,
  drunkAt: 1100,
  sneakSpeed: 1.5,
  sight: 330,
  hearing: 180,
  ambush: 2,
  undeadRest: 230,
  hazardWarn: 46,
  hazardActive: 14,
  hazardRadius: 46,
} as const;
