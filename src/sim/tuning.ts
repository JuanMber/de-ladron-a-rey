/**
 * Todos los números que deciden cómo se siente el combate.
 * Tiempos en fotogramas (60 por segundo), distancias en píxeles de mundo.
 */
import type { AttackId, ItemId, Kind, Setup, WeaponId } from './types';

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
  /** Respuesta: cuánto espera una pulsación adelantada y qué parte de la recuperación hay que cumplir antes de poder cubrirse o rodar. */
  buffer: number;
  cancelLight: number;
  cancelHeavy: number;
  /** Multiplicadores de lo que se ve: solo adorno, no cambian el combate. */
  reaction: number;
  flash: number;
  particles: number;
  /** Enemigos. */
  maxAttackers: number;
  fearOnFinish: number;
  /** Lo que descansan entre golpe y golpe, y a qué paso se mueven. */
  foeRest: number;
  foeSpeed: number;
  /** Qué parte de sus golpes son su truco (`knacks.ts`). */
  tricks: number;
  /** Cuánto dura la abertura de quien queda vendido. */
  opening: number;
  /** Caídas en la misma pelea a partir de las cuales vienen de uno en uno. */
  mercyAt: number;
  // Lo que está por decidir. Tal como están aquí, el juego de siempre; se cambian en las pruebas con gente (`src/beta/variants.ts`).
  /** Cuánto más avisa el final de la primera incursión, jefe incluido. */
  firstBoss: number;
  /** Cuánto afloja un jefe que ya te ha tumbado varias veces: 0, nada. Lo que da cada caída, en `RULES.mercy`. */
  bossMercy: number;
  /** Lo que cansa el golpe pesado. */
  heavyCost: number;
  /** Lo que aguanta y lo que pega el último jefe. */
  lastBoss: number;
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
  buffer: 12,
  cancelLight: 0.6,
  cancelHeavy: 0.85,
  reaction: 1,
  flash: 1,
  particles: 1,
  maxAttackers: 2,
  fearOnFinish: 45,
  foeRest: 1,
  foeSpeed: 1,
  tricks: 0.5,
  opening: 1,
  mercyAt: 2,
  firstBoss: 1,
  bossMercy: 0,
  heavyCost: 1,
  lastBoss: 1,
};

export interface TuningField {
  key: keyof Tuning;
  label: string;
  group: 'Peso' | 'Respuesta' | 'Efectos' | 'Daño y estamina' | 'Enemigos' | 'Por decidir';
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
  { key: 'buffer', label: 'Memoria de la pulsación (fotogramas)', group: 'Respuesta', min: 0, max: 24, step: 1 },
  { key: 'cancelLight', label: 'Cubrirse o rodar tras un golpe ligero', group: 'Respuesta', min: 0, max: 1, step: 0.05 },
  { key: 'cancelHeavy', label: 'Cubrirse o rodar tras un golpe pesado', group: 'Respuesta', min: 0, max: 1, step: 0.05 },
  { key: 'reaction', label: 'Reacción de los cuerpos', group: 'Efectos', min: 0, max: 2, step: 0.1 },
  { key: 'flash', label: 'Destellos', group: 'Efectos', min: 0, max: 2, step: 0.1 },
  { key: 'particles', label: 'Partículas', group: 'Efectos', min: 0, max: 2, step: 0.1 },
  { key: 'lightDamage', label: 'Daño del golpe ligero', group: 'Daño y estamina', min: 2, max: 30, step: 1 },
  { key: 'heavyDamage', label: 'Daño del golpe pesado', group: 'Daño y estamina', min: 5, max: 80, step: 1 },
  { key: 'foeDamage', label: 'Daño enemigo', group: 'Daño y estamina', min: 0, max: 3, step: 0.1 },
  { key: 'staminaRegen', label: 'Recuperación de estamina', group: 'Daño y estamina', min: 0.1, max: 2, step: 0.05 },
  { key: 'maxAttackers', label: 'Atacantes a la vez', group: 'Enemigos', min: 1, max: 4, step: 1 },
  { key: 'fearOnFinish', label: 'Miedo tras un remate', group: 'Enemigos', min: 0, max: 100, step: 5 },
  { key: 'foeRest', label: 'Descanso entre golpes', group: 'Enemigos', min: 0.3, max: 2, step: 0.05 },
  { key: 'foeSpeed', label: 'Paso de los enemigos', group: 'Enemigos', min: 0.6, max: 1.5, step: 0.02 },
  { key: 'tricks', label: 'Parte de sus golpes que son truco', group: 'Enemigos', min: 0, max: 1, step: 0.05 },
  { key: 'opening', label: 'Cuánto quedan vendidos', group: 'Enemigos', min: 0.5, max: 2, step: 0.05 },
  { key: 'mercyAt', label: 'Caídas hasta que vienen de uno en uno', group: 'Enemigos', min: 1, max: 99, step: 1 },
  { key: 'firstBoss', label: 'Aviso del primer jefe', group: 'Por decidir', min: 1, max: 1.6, step: 0.05 },
  { key: 'bossMercy', label: 'Los jefes aflojan si caes mucho', group: 'Por decidir', min: 0, max: 2, step: 0.25 },
  { key: 'heavyCost', label: 'Cansancio del golpe pesado', group: 'Por decidir', min: 1, max: 2, step: 0.05 },
  { key: 'lastBoss', label: 'Fuerza del último jefe', group: 'Por decidir', min: 1, max: 2, step: 0.05 },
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
  /** Fotogramas que deja aturdido, si no son los normales. */
  stun?: number;
  /** Alcanza también a la espalda, y a esta distancia en profundidad. */
  around?: number;
}

/**
 * Lo que se nota en la mano, según qué haya pasado: `stop`, fotogramas de pausa; `shake`, sacudida.
 * Un golpe que entra se para lo que diga su `hitstop` en `ATTACKS`; `share` es la parte de esa pausa que queda al pararlo.
 */
export const IMPACT = {
  light: { shake: 3 },
  heavy: { shake: 8 },
  /** Un golpe que mata se queda un instante más. */
  kill: { stop: 3 },
  block: { share: 0.75, shake: 2 },
  guardBreak: { stop: 4, shake: 8 },
  clang: { stop: 4, shake: 2 },
  clangHeavy: { stop: 7, shake: 5 },
  shieldBreak: { stop: 13, shake: 10 },
  finisher: { stop: 17, shake: 11 },
  throw: { stop: 5, shake: 5 },
} as const;

/** Cómo responden los cuerpos y el aire. Solo lo lee el dibujo. */
export const FEEL = {
  /** Fotogramas antes del contacto en que el arma empieza a caer: al dar, ya está encima. */
  lead: { hero: 2, foe: 2 },
  /** Cuánto se pasa de largo el arma después de dar, sobre el recorrido del golpe. */
  follow: 0.13,
  /** Lo que avanza la postura en el fotograma del contacto y, luego, en cada uno de la pausa. */
  snap: 0.62,
  creep: 0.05,
  /** Lo que dobla el cuerpo cada cosa, y cuánto queda de ello en el fotograma siguiente. */
  jolt: { light: 0.6, heavy: 1.1, finisher: 1.2, block: 0.6, blockHeavy: 1.1, clang: 0.35, clangHeavy: 0.75, stopped: 0.7 },
  joltDecay: 0.86,
  /** Temblor de quien lo recibe durante la pausa, en píxeles. */
  tremble: { light: 2.5, heavy: 5 },
  /** Tamaño del destello de contacto. */
  burst: { light: 58, heavy: 96, block: 70, clang: 76 },
  /** Fotogramas que tarda en darse la vuelta, y lo que se estrecha a mitad de giro. */
  turn: 3,
  thin: 0.68,
  /** Hueco que deja ante quien golpea, para no meterle el puño dentro. */
  elbowRoom: 108,
} as const;

/** Lo que delata a un enemigo antes de pegar. Solo lo lee el dibujo. */
export const TELL = {
  /** Va a por ti: cuánto adelanta ya la postura del golpe, y lo que se agacha y se inclina. */
  intent: 0.3,
  crouch: 6,
  lean: 0.1,
  /** Espera su turno: el arma baja y el cuerpo atrás. */
  ease: 0.35,
  /** Al armar el golpe se pasa de la postura, para que se lea de lejos; los que tumban, más. */
  over: 1.08,
  overRed: 1.18,
  /** Lo hundido que va quien ya se puede rematar. */
  spent: 0.55,
  /** Cuánto se trasluce quien arma el golpe tapado por otro. */
  ghost: 0.5,
} as const;

/** El daño del héroe viene de `Tuning`; aquí vale 0. */
export const ATTACKS: Readonly<Record<AttackId, AttackSpec>> = {
  light:   { windup: 9,  active: 4, recovery: 14, damage: 0,  reach: 112, stamina: 16, knockback: 4,  shieldDamage: 4,  hitstop: 5,  topples: false, lunge: 3 },
  heavy:   { windup: 27, active: 5, recovery: 27, damage: 0,  reach: 132, stamina: 30, knockback: 12, shieldDamage: 34, hitstop: 12, topples: true,  lunge: 6 },
  // Los cuatro movimientos especiales. El grito no pega: asusta.
  roll:    { windup: 4,  active: 6, recovery: 24, damage: 0,  reach: 118, stamina: 20, knockback: 8,  shieldDamage: 8,  hitstop: 7,  topples: false, lunge: 6, stun: 36 },
  leap:    { windup: 23, active: 5, recovery: 46, damage: 0,  reach: 84,  stamina: 56, knockback: 13, shieldDamage: 64, hitstop: 15, topples: true,  lunge: 1 },
  whirl:   { windup: 11, active: 12, recovery: 30, damage: 0, reach: 122, stamina: 42, knockback: 14, shieldDamage: 16, hitstop: 6,  topples: false, lunge: 0, stun: 38, around: 56 },
  cry:     { windup: 16, active: 1, recovery: 34, damage: 0,  reach: 0,   stamina: 0,  knockback: 0,  shieldDamage: 0,  hitstop: 0,  topples: false, lunge: 0, ranged: true },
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
  bash:    { windup: 6,  active: 4, recovery: 20, damage: 0,  reach: 92,  stamina: 18, knockback: 9,  shieldDamage: 16, hitstop: 7,  topples: false, lunge: 5, stun: 46 },
  chop:    { windup: 40, active: 5, recovery: 40, damage: 18, reach: 128, stamina: 0,  knockback: 9,  shieldDamage: 0,  hitstop: 8,  topples: false, lunge: 4 },
  bite:    { windup: 24, active: 9, recovery: 30, damage: 8,  reach: 74,  stamina: 0,  knockback: 4,  shieldDamage: 0,  hitstop: 4,  topples: false, lunge: 9 },
  burn:    { windup: 34, active: 4, recovery: 30, damage: 9,  reach: 84,  stamina: 0,  knockback: 4,  shieldDamage: 0,  hitstop: 4,  topples: false, lunge: 1 },
  charge:  { windup: 46, active: 24, recovery: 52, damage: 24, reach: 82, stamina: 0,  knockback: 15, shieldDamage: 0,  hitstop: 13, topples: true,  lunge: 15 },
  pound:      { windup: 48, active: 1, recovery: 56, damage: 17, reach: 420, stamina: 0, knockback: 7, shieldDamage: 0, hitstop: 9, topples: false, lunge: 0, ranged: true },
  signal:     { windup: 40, active: 1, recovery: 34, damage: 12, reach: 900, stamina: 0, knockback: 4, shieldDamage: 0, hitstop: 5, topples: false, lunge: 0, ranged: true },
  swoop:      { windup: 40, active: 22, recovery: 72, damage: 15, reach: 62,  stamina: 0, knockback: 8, shieldDamage: 0, hitstop: 7, topples: false, lunge: 14 },
  // Las criaturas.
  pounce:  { windup: 40, active: 16, recovery: 66, damage: 17, reach: 74,  stamina: 0, knockback: 9,  shieldDamage: 0, hitstop: 8,  topples: false, lunge: 14 },
  rake:    { windup: 20, active: 5,  recovery: 34, damage: 10, reach: 104, stamina: 0, knockback: 5,  shieldDamage: 0, hitstop: 5,  topples: false, lunge: 5 },
  hammer:  { windup: 52, active: 6,  recovery: 60, damage: 30, reach: 138, stamina: 0, knockback: 16, shieldDamage: 0, hitstop: 14, topples: true,  lunge: 4 },
  cuff:    { windup: 34, active: 5,  recovery: 38, damage: 16, reach: 128, stamina: 0, knockback: 11, shieldDamage: 0, hitstop: 8,  topples: false, lunge: 4 },
  ram:     { windup: 48, active: 1,  recovery: 60, damage: 0,  reach: 120, stamina: 0, knockback: 0,  shieldDamage: 0, hitstop: 0,  topples: false, lunge: 0, ranged: true },
  tail:    { windup: 36, active: 10, recovery: 40, damage: 16, reach: 158, stamina: 0, knockback: 12, shieldDamage: 0, hitstop: 8,  topples: false, lunge: 0, around: 44 },
  fang:    { windup: 48, active: 7,  recovery: 78, damage: 29, reach: 188, stamina: 0, knockback: 13, shieldDamage: 0, hitstop: 13, topples: true,  lunge: 5 },
  drop:    { windup: 64, active: 4,  recovery: 62, damage: 22, reach: 78,  stamina: 0, knockback: 12, shieldDamage: 0, hitstop: 11, topples: true,  lunge: 0, around: 34 },
  sting:   { windup: 28, active: 6,  recovery: 40, damage: 12, reach: 112, stamina: 0, knockback: 6,  shieldDamage: 0, hitstop: 6,  topples: false, lunge: 5 },
  silk:    { windup: 38, active: 1,  recovery: 30, damage: 3,  reach: 620, stamina: 0, knockback: 2,  shieldDamage: 0, hitstop: 4,  topples: false, lunge: 0, ranged: true },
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
  /** Ocupa las dos manos: no deja llevar escudo. */
  twoHands?: boolean;
}

export const WEAPONS: Readonly<Record<WeaponId, WeaponSpec>> = {
  sword:  { name: 'Espada vieja', hint: 'Equilibrada. No se rompe.', uses: Infinity, windup: 1, recovery: 1, damage: 1, reach: 1, stamina: 1, shieldDamage: 1, finishAt: 0.35 },
  axe:    { name: 'Hacha', hint: 'Lenta. Un golpe pesado parte un escudo.', uses: 60, windup: 1.25, recovery: 1.1, damage: 1.35, reach: 1, stamina: 1.2, shieldDamage: 2.2, finishAt: 0.35 },
  spear:  { name: 'Lanza', hint: 'Llega más lejos que nadie.', uses: 55, windup: 1.1, recovery: 1.1, damage: 1, reach: 1.38, stamina: 1, shieldDamage: 0.8, finishAt: 0.35 },
  dagger: { name: 'Daga', hint: 'Rápida y corta. Remata antes.', uses: 90, windup: 0.65, recovery: 0.72, damage: 0.66, reach: 0.8, stamina: 0.8, shieldDamage: 0.6, finishAt: 0.5 },
  mace:   { name: 'Maza', hint: 'Rompe escudos y tumba guardias.', uses: 75, windup: 1.12, recovery: 1.08, damage: 1.2, reach: 0.95, stamina: 1.1, shieldDamage: 2.8, finishAt: 0.35 },
  greatsword: { name: 'Mandoble', hint: 'Largo y brutal, pero sin escudo.', uses: 70, windup: 1.3, recovery: 1.15, damage: 1.6, reach: 1.28, stamina: 1.3, shieldDamage: 1.7, finishAt: 0.4, twoHands: true },
};

/** Lo que cabe en la bolsa. */
export const BAG = 2;
export interface ItemSpec {
  name: string;
  /** Para el botón del móvil. */
  short: string;
  hint: string;
  /** Lo que pide el mercader; sin precio, no se vende. */
  price?: number;
  /** Magia: se cobra en vida y da que hablar. */
  scroll?: boolean;
  /** Hace falta tener a alguien delante. */
  aimed?: boolean;
}
export const ITEMS: Readonly<Record<ItemId, ItemSpec>> = {
  veneno: { name: 'Veneno para la hoja', short: 'Veneno', hint: 'Doce golpes que siguen doliendo después. A los muertos no les hace nada.', price: 25 },
  loto:   { name: 'Polvo de loto negro', short: 'Loto', hint: 'Una nube que duerme a hombres y lobos. A los jefes solo los marea. No la respires.', price: 45, aimed: true },
  set:    { name: 'Pergamino de Set', short: 'Set', hint: 'Serpientes a los pies de tus enemigos; a un jefe le hacen la mitad. Se cobra parte de tu vida.', price: 70, scroll: true, aimed: true },
  fuego:  { name: 'Pergamino del fuego verde', short: 'Fuego', hint: 'Un fuego que barre la pantalla y tumba a todos. Se cobra parte de tu vida.', price: 90, scroll: true, aimed: true },
  xuthal: { name: 'Vino dorado de Xuthal', short: 'Xuthal', hint: 'Te cura del todo y te devuelve lo que se cobraron los pergaminos. No se vende.' },
};

/** Lo que hace distinta a cada tropa del rey: cuánto pega contigo, cargando y plantada, y cuánto le duele lo que para. */
export const DRILL: Readonly<Partial<Record<Kind, { follow: number; charge: number; hold: number; guard: number }>>> = {
  soldier: { follow: 0.36, charge: 0.42, hold: 0.36, guard: 0.2 },
  archer: { follow: 0.6, charge: 0.5, hold: 0.95, guard: 0.5 },
  clansman: { follow: 0.45, charge: 0.85, hold: 0.36, guard: 0.7 },
};

export const DEFAULT_SETUP: Readonly<Setup> = {
  weapon: 'sword', uses: Infinity, maxHp: 100, blockCost: 1, shieldCost: 1, dodgeCost: 1, pace: 1, sight: 1, wine: 1,
  morale: {}, hunter: false, fewerFoes: false, bossHp: 1,
  veteran: false, companion: null, companionHp: 120, guests: [], squad: null, against: 'clanes', gate: 1,
  king: false, bare: false, squadSize: 2, reserve: Infinity, squadHp: 1, sorcery: false,
  bag: [], stash: null, finds: false, searched: Infinity, kept: null, marks: [], tutorial: false, novice: false,
};

export type Side = 'guardia' | 'cuervos' | 'culto' | 'corona' | 'clanes' | 'lobo' | 'fieras' | 'traidores' | 'koth';

export interface KindSpec {
  name: string;
  side: Side | null;
  boss?: boolean;
  /** Jefe de paso: muere sin pedir clemencia y la incursión sigue. */
  passing?: boolean;
  /** Prefiere pelear de lejos, a esta distancia. */
  keeps?: number;
  /** Se levanta una vez si no se le tumba con un golpe pesado o un remate. */
  rises?: boolean;
  /** Animal: ni se agarra ni se rinde, huye. */
  beast?: boolean;
  /** Probabilidad de parar un golpe ligero que ve venir. */
  guards?: number;
  /** Carga desde lejos. */
  charges?: boolean;
  /** Va a por lo que defiendes, no a por ti. */
  arson?: boolean;
  /** No se mueve ni pelea: es una puerta. */
  still?: boolean;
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
  /** Monedas que lleva encima. Quien se rinde entrega el doble; quien huye se las lleva. */
  coins?: number;
}

/** Cómo busca cada cual su sitio: de frente, por la espalda, en manada, apretando o cubriendo tras el escudo. */
export type Way = 'front' | 'flank' | 'pack' | 'press' | 'wall';
/** Quien no sale aquí, de frente. */
export const TACTICS: Readonly<Partial<Record<Kind, Way>>> = {
  bandit: 'flank', hunter: 'flank', wolf: 'pack',
  cultist: 'press', undead: 'press', clansman: 'press',
  brute: 'wall', soldier: 'wall',
};

/** La primera pelea, que enseña, y la primera incursión, que avisa con más tiempo. */
export const LEARNING = {
  /** Fotogramas que el maestro deja para leer antes de pegar, y los que dura el «bien». */
  read: 100,
  praise: 50,
  /** Mientras se practica: cuánto tarda en pegar, lo que duele, y la parte de vida de la que no se baja (tú y él). */
  windup: 1.5,
  damage: 0.35,
  floor: 0.5,
  foeFloor: 0.45,
  /** Rato haciendo otra cosa (parado no cuenta) tras el que se pasa a lo siguiente, y a cuántas se da la clase por acabada. */
  patience: 840,
  lapses: 2,
  /** El aguante del maestro. */
  grit: 3,
  /** Lo que hay que andar, y el rato que vale contestar tras un bloqueo. */
  stroll: 130,
  counter: 80,
  /** En la primera incursión, cuánto más tardan en pegar en cada pelea. Después, lo normal. */
  novice: [1.3, 1.25, 1.12],
} as const;

/** El corro: el sitio de cada cuerpo, cómo se reparten y cuánto se separan sus golpes. */
export const CROWD = {
  /** Media anchura que ocupa un cuerpo (por su escala) y a qué profundidad deja de estorbar. */
  room: 36,
  depth: 42,
  /** Con qué fuerza se apartan, y lo más que ceden por fotograma. */
  spread: 0.09,
  shove: 2.2,
  /** Lo que se le respeta al héroe. */
  heroRoom: 44,
  /** Los tuyos te dejan más sitio: a esta distancia pasan por detrás de ti, y nunca te tapan. */
  allyRoom: 74,
  behind: 16,
  /** Cuánto se apartan de un enemigo al que no están pegando, y cuánto les cuesta ir a por quien ya tiene a otro de los tuyos. */
  foeRoom: 0.85,
  shared: 90,
  /** Desde qué lado de su misma altura pega cada uno de los tuyos. */
  lanes: [-10, 11, 0],
  /** Entre quienes esperan a un mismo lado: hacia atrás y en profundidad. */
  file: 72,
  lane: 34,
  /** Nadie espera más cerca que esto. */
  near: 125,
  /** Donde se planta el siguiente en atacar, si aún no tiene hueco. */
  next: 165,
  /** Cada cuántos fotogramas se reparten, y cuánto tantean. */
  rethink: 20,
  sway: 16,
  /** Cuántos más tiene que haber a tu lado que al otro para que uno de estos lo rodee. */
  crossAt: { flank: 2, pack: 2, front: 3, press: 3, wall: 99 } satisfies Record<Way, number>,
  /** Hueco que piden al otro lado, distancia en profundidad con que pasan y margen con el borde. */
  needs: 130,
  berth: 40,
  edge: 40,
  /** A qué paso se aparta quien ya ha picado. */
  dart: 1.15,
  /** Con escudo: fotogramas entre dos golpes por el mismo lado, y por lados distintos (hay que girarse). Sin él manda `RULES.beat`. */
  gap: 12,
  gapSides: 24,
  /** Lo que corre una flecha, para calcular cuándo llega. */
  shotSpeed: 9,
} as const;

export const KINDS: Readonly<Record<Kind, KindSpec>> = {
  hero:    { name: 'Conan', side: null, hp: 100, speed: 3.3, shield: 0,  morale: Infinity, sturdy: false, attacks: [], cooldown: [0, 0], hover: 0, scale: 1.08 },
  guard:   { name: 'Guardia', side: 'guardia', hp: 46, speed: 2.0, shield: 0,  morale: 65, sturdy: false, attacks: ['slash'], cooldown: [50, 110], hover: 190, scale: 1, coins: 3 },
  bandit:  { name: 'Bandido', side: 'cuervos', hp: 32, speed: 3.1, shield: 0,  morale: 45, sturdy: false, attacks: ['stab'], cooldown: [45, 95], hover: 240, scale: 0.96, coins: 2 },
  brute:   { name: 'Bruto', side: null, hp: 95, speed: 1.4, shield: 62, morale: 95, sturdy: true, attacks: ['smash'], cooldown: [55, 110], hover: 170, scale: 1.3, coins: 5 },
  captain: { name: 'Capitán de la guardia', side: 'guardia', boss: true, guards: 0.3, hp: 210, speed: 2.4, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute'], cooldown: [35, 80], hover: 180, scale: 1.18 },
  archer:  { name: 'Arquero', side: 'cuervos', keeps: 360, hp: 28, speed: 2.3, shield: 0, morale: 50, sturdy: false, attacks: ['shoot'], cooldown: [70, 130], hover: 360, scale: 0.98, coins: 2 },
  cultist: { name: 'Cultista', side: 'culto', hp: 42, speed: 2.5, shield: 0, morale: 130, sturdy: false, attacks: ['stab'], cooldown: [40, 90], hover: 200, scale: 1, coins: 2 },
  undead:  { name: 'Muerto viviente', side: 'culto', rises: true, hp: 36, speed: 1.15, shield: 0, morale: Infinity, sturdy: true, attacks: ['claw'], cooldown: [30, 70], hover: 130, scale: 1 },
  hunter:  { name: 'Cazarrecompensas', side: null, hp: 78, speed: 2.5, shield: 0, morale: 110, sturdy: false, attacks: ['pierce'], cooldown: [40, 85], hover: 210, scale: 1.08, coins: 8 },
  chief:   { name: 'El Tuerto', side: 'cuervos', boss: true, hp: 190, speed: 3, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'throwKnife', 'execute'], cooldown: [30, 70], hover: 230, scale: 1.12 },
  priest:  { name: 'Sacerdote de Set', side: 'culto', boss: true, keeps: 330, hp: 190, speed: 2, shield: 0, morale: Infinity, sturdy: true, attacks: ['serpents', 'stab'], cooldown: [55, 100], hover: 330, scale: 1.12 },
  sorcerer:{ name: 'Yara', side: 'culto', boss: true, keeps: 380, hp: 195, speed: 1.8, shield: 0, morale: Infinity, sturdy: true, attacks: ['bolt', 'eruption'], cooldown: [45, 85], hover: 380, scale: 1.2 },
  soldier: { name: 'Lancero de Aquilonia', side: 'corona', hp: 50, speed: 1.9, shield: 36, morale: 80, sturdy: false, attacks: ['pierce'], cooldown: [55, 110], hover: 200, scale: 1.03, coins: 3 },
  clansman:{ name: 'Guerrero cimmerio', side: 'clanes', hp: 74, speed: 2.7, shield: 0, morale: 95, sturdy: true, attacks: ['chop'], cooldown: [50, 100], hover: 190, scale: 1.1, coins: 3 },
  merc:    { name: 'Mercenario del Lobo', side: 'lobo', guards: 0.2, hp: 62, speed: 2.4, shield: 0, morale: 85, sturdy: false, attacks: ['slash'], cooldown: [40, 85], hover: 180, scale: 1.05, coins: 4 },
  wolf:    { name: 'Lobo', side: 'lobo', beast: true, hp: 26, speed: 4.3, shield: 0, morale: 55, sturdy: false, attacks: ['bite'], cooldown: [55, 115], hover: 270, scale: 1 },
  torcher: { name: 'Incendiario', side: 'lobo', arson: true, hp: 34, speed: 1.9, shield: 0, morale: 60, sturdy: false, attacks: ['burn'], cooldown: [45, 80], hover: 200, scale: 0.98, coins: 2 },
  lieutenant: { name: 'Brenna la Loba', side: 'lobo', boss: true, guards: 0.25, hp: 245, speed: 3.1, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute'], cooldown: [32, 72], hover: 210, scale: 1.12 },
  knight:  { name: 'El caballero de bronce', side: 'corona', boss: true, hp: 190, speed: 2, shield: 110, morale: Infinity, sturdy: true, attacks: ['pierce', 'execute'], cooldown: [38, 80], hover: 190, scale: 1.2 },
  warlord: { name: 'Murtagh Dos Hachas', side: 'clanes', boss: true, hp: 245, speed: 2.8, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute'], cooldown: [36, 78], hover: 190, scale: 1.24 },
  ape:     { name: 'El simio gris', side: 'fieras', boss: true, charges: true, hp: 310, speed: 2.8, shield: 0, morale: Infinity, sturdy: true, attacks: ['chop', 'smash', 'pound', 'charge'], cooldown: [38, 80], hover: 220, scale: 1.36 },
  general: { name: 'El general Ulmar', side: 'lobo', boss: true, charges: true, guards: 0.22, hp: 270, speed: 2.5, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute', 'charge', 'signal'], cooldown: [32, 70], hover: 190, scale: 1.24 },
  outlaw:  { name: 'Ascalante', side: 'traidores', boss: true, guards: 0.3, hp: 235, speed: 3, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute'], cooldown: [30, 68], hover: 220, scale: 1.1 },
  overlord:{ name: 'Strabonus, rey de Koth', side: 'koth', boss: true, charges: true, hp: 230, speed: 2.1, shield: 100, morale: Infinity, sturdy: true, attacks: ['cut', 'execute', 'charge', 'signal'], cooldown: [36, 76], hover: 200, scale: 1.24 },
  warlock: { name: 'Tsotha-lanti', side: 'culto', boss: true, keeps: 360, hp: 200, speed: 1.9, shield: 0, morale: Infinity, sturdy: true, attacks: ['bolt', 'serpents', 'eruption'], cooldown: [42, 82], hover: 360, scale: 1.18 },
  usurper: { name: 'Arpello de Pellia', side: 'traidores', boss: true, charges: true, guards: 0.28, hp: 320, speed: 2.6, shield: 0, morale: Infinity, sturdy: true, attacks: ['cut', 'execute', 'charge'], cooldown: [30, 66], hover: 190, scale: 1.24 },
  severed: { name: 'La cabeza de Tsotha-lanti', side: 'culto', boss: true, beast: true, keeps: 270, hp: 125, speed: 3.4, shield: 0, morale: Infinity, sturdy: true, attacks: ['bolt', 'swoop'], cooldown: [70, 120], hover: 270, scale: 1.18 },
  fiend:   { name: 'El demonio del anillo', side: null, boss: true, passing: true, beast: true, hp: 150, speed: 6.4, shield: 0, morale: Infinity, sturdy: false, attacks: ['pounce', 'rake'], cooldown: [30, 60], hover: 205, scale: 1.16 },
  iron:    { name: 'El demonio de hierro', side: null, boss: true, passing: true, beast: true, hp: 110, speed: 1.5, shield: 100, morale: Infinity, sturdy: true, attacks: ['hammer', 'cuff', 'ram'], cooldown: [40, 80], hover: 100, scale: 1.22 },
  naga:    { name: 'Arpello, la Serpiente que Habla', side: 'traidores', boss: true, beast: true, hp: 320, speed: 2.7, shield: 0, morale: Infinity, sturdy: true, attacks: ['fang', 'tail'], cooldown: [34, 70], hover: 190, scale: 1.2 },
  spider:  { name: 'La araña de la torre', side: null, boss: true, passing: true, beast: true, hp: 120, speed: 3, shield: 0, morale: Infinity, sturdy: true, attacks: ['drop', 'sting', 'silk'], cooldown: [34, 70], hover: 190, scale: 1.1 },
  gate:    { name: 'La puerta', side: null, still: true, hp: 190, speed: 0, shield: 0, morale: Infinity, sturdy: true, attacks: [], cooldown: [0, 0], hover: 0, scale: 1 },
};

export const RULES = {
  stamina: 100,
  /** Fotogramas sin gastar antes de empezar a recuperar. */
  regenDelay: 28,
  /** Estamina que hace falta para dejar de estar agotado. */
  recoverAt: 30,
  exhaustedDamage: 1.5,
  /** Romper un escudo devuelve aliento: no se queda uno vendido justo entonces. */
  shieldBreath: 40,
  /** Sin escudo propio, tras un golpe nadie más empieza el suyo durante este rato, ni dos a la vez con menos de esto entre medias. */
  beat: 40,
  /** Si los jefes aflojan (`Tuning.bossMercy`): por cada caída desde `Tuning.mercyAt`, y hasta cuántas, lo que descansan de más y lo que pegan de menos. */
  mercy: { most: 3, rest: 0.3, soft: 0.12 },
  dodgeCost: 22,
  dodgeFrames: 24,
  dodgeSafe: [2, 15],
  dodgeSpeed: 8.5,
  blockCostPerDamage: 1.5,
  /** Margen de profundidad para que un golpe acierte. */
  depth: 22,
  /** El héroe acierta en una franja más ancha: en pantalla la profundidad se juzga a ojo. */
  heroDepth: 36,
  /** Hasta dónde busca a quién pegar, más allá del alcance del arma, y en qué franja. */
  aimAhead: 64,
  aimBehind: 96,
  aimDepth: 62,
  /** Lo que se acerca por fotograma mientras carga el golpe. */
  aimStep: 4.4,
  /** Si con eso no llega a tiempo, alarga el paso hasta aquí. */
  aimRush: 7.5,
  /** A qué parte del alcance del arma se planta. */
  aimStand: 0.86,
  /** Golpes ligeros seguidos antes de que el enemigo se separe. */
  comboLimit: 3,
  /** Jefes por series: lo que notan un tajo de frente mientras no fallan, un mazazo si te esperan, lo que duele vendidos, y cuántos golpes de más se tragan entonces. */
  waryHurt: 0.4,
  setHurt: 0.5,
  bareHurt: 1.5,
  /** Qué parte de la abertura queda si en esa serie ya te había dado. */
  halfRead: 0.35,
  bareHits: 3,
  /** Lo que descansa después de verse vendido. */
  bareRest: 45,
  /** Lo más que corre quien no para hasta la pared, y lo que se tarda en cruzarte o en saltar atrás. */
  runFor: 110,
  /** Lo que se hace él solo al estrellarse. */
  crashHurt: 14,
  goFor: 18,
  goSpeed: 15,
  awaySpeed: 9,
  /** Lo que se queda parado quien pica en una provocación. */
  riposteStun: 24,
  /** El hacha de Murtagh: a qué velocidad va, cuánto te rebasa antes de volver y lo menos que se aleja de él. */
  axeSpeed: 6.2,
  axePast: 250,
  axeLeast: 400,
  /** Los orbes de Tsotha-lanti: a qué velocidad vuelven a él, a cuál te los devuelve, lo que le quitan y cuánto lo abren. */
  orbBack: 10,
  orbAgain: 7.4,
  orbHurt: 16,
  orbOpen: 120,
  /** Las flechas de Ulmar: cuántas caen en el mismo sitio y lo que le quitan a él. */
  pinArrows: 5,
  pinHurt: 14,
  /** Un rezo que llega al final: qué parte de la vida recupera, y cuántos muertos admite en pie. */
  chantHeals: 0.12,
  chantDead: 2,
  /** Lo que tarda el sacerdote en volver a apuñalar en vez de seguir con lo suyo. */
  stabEvery: 420,
  /** Entre golpe y golpe de una serie. */
  beatGap: 9,
  /** Lo que se acercan mientras arman cada golpe, y cuánto antes de darlo dejan de corregir. */
  beatStep: 3.4,
  beatLock: 15,
  comboWindow: 48,
  grabCost: 12,
  grabReach: 82,
  grabWindup: 8,
  grabMiss: 30,
  holdFrames: 90,
  holdDistance: 50,
  /** Lo que te separas de un jefe de rodillas mientras decides. */
  pardonRoom: 140,
  /** Perdonado: cuándo se levanta, cuándo echa a andar y cuánto se le mira marchar. */
  riseAt: 34,
  leaveAt: 74,
  pardonFrames: 200,
  finishFrames: 62,
  finishImpact: 32,
  throwDamage: 12,
  downFrames: 52,
  safeAfterHit: 26,
  /** Vida que recupera el héroe al limpiar un encuentro por sí solo; el resto lo pone el vino. */
  breather: 25,
  fearRadius: 460,
  /** El arma silba un poco antes de dar, no a la vez. */
  swingLead: 3,
  /** Agarrar espera más: casi siempre se pulsa mientras acaba un golpe. */
  grabBuffer: 26,
  /** Beber espera aún más: se pulsa con prisa y en mitad de otra cosa. */
  drinkBuffer: 40,
  /** Fotogramas que brilla el arma antes de dar. */
  glint: 30,
  wineHeal: 45,
  drinkFrames: 44,
  drinkAt: 28,
  /** Cada trago suma; por encima del límite, el suelo se mueve. */
  drunkPerDrink: 900,
  drunkAt: 1100,
  sneakSpeed: 1.5,
  sight: 330,
  /** Cuánto se abre la vista hacia arriba y hacia abajo. */
  sightDepth: 78,
  hearing: 180,
  /** Con cuánto tiempo se avisa de que un centinela va a darse la vuelta. */
  turnWarn: 60,
  ambush: 2,
  undeadRest: 230,
  /** Los fuegos de brujo: cuántas veces levantan al mismo muerto, cuánto tardan en poner en pie a otro caído y cuánto se aturden sin él. */
  flameRises: 3,
  flameRaises: 110,
  flameStuns: 45,
  /** Media anchura de la sombra que deja un fuego apagado, y lo que acusa Yara que le quiten el Corazón. */
  flameShade: 130,
  heartStuns: 80,
  /** Lo que tarda en levantarse un cuerpo sin cabeza, y la vida que le queda de la que tenía. */
  headlessRest: 260,
  headlessHp: 0.3,
  /** Por encima de esta altura, el acero no llega. */
  overhead: 130,
  hazardWarn: 46,
  hazardActive: 14,
  hazardRadius: 46,
  /** Con escudo, parar un golpe corriente cansa esto; los que tumban cansan igual. */
  shieldBlock: 0.65,
  /** Margen tras soltar el bloqueo en el que el golpe ligero aún es un empellón por si las teclas no llegan a la vez. */
  bashAfter: 9,
  /** Los aliados estorban y rematan poco: la pelea sigue siendo tuya. */
  allyDamage: 0.4,
  allyReturns: 0.5,
  /** Lo que aguanta quien viene a pagarte una deuda. */
  guestHp: 130,
  /** Órdenes del rey: cargar pega más, aguantar deja pasar solo esta parte del golpe. */
  chargeDamage: 0.62,
  holdGuard: 0.3,
  /** Cada cuánto entra un hombre de refresco si falta alguno. */
  reinforceEvery: 420,
  /** Hasta dónde se alejan de ti los que van contigo, y de su sitio los que aguantan. */
  followReach: 300,
  holdReach: 190,
  wardHp: 100,
  /** Cada antorcha: lo que se lleva en el acto y lo que deja ardiendo. */
  wardBurn: 3,
  wardFire: 6,
  /** La antorcha que se cuela por el camino llega antes que tú. */
  roadFire: 18,
  /** Apagar el fuego: desde dónde, cuánto se tarda y cuánto se apaga cada vez; y lo que apaga por fotograma cada hombre que aguanta. */
  douseReach: 130,
  douseDepth: 62,
  douseFor: 42,
  douse: 12,
  menDouse: 0.012,
  /** Hasta qué profundidad cubre la sombra de un carro. */
  shadeDepth: 26,
  /** Con la línea en su sitio, cada cuánto tiran desde la muralla, a cuántos y lo que hace cada andanada. */
  wallEvery: 260,
  wallArrows: 2,
  wallDamage: 15,
  bearerHp: 80,
  /** Lo que tarda en reaccionar aquel a quien le quitas la bolsa. */
  purseStun: 70,
  /** El puente: lo cerca del pretil que hay que estar para caer por un boquete, y lo que asusta verlo. */
  gapDepth: 44,
  gapFear: 22,
  /** El cuerno: descanso entre toque y toque, y con cuántos llega ayuda. */
  hornEvery: [210, 250],
  hornCalls: 3,
  /** La arena: lo que gusta cada golpe, lo que vale repetirlo (por veces entre lo último visto), y lo que quitan un golpe y una caída. */
  crowdHits: { light: 1.5, heavy: 4, roll: 5, leap: 7, whirl: 5, bash: 3 } as Partial<Record<AttackId, number>>,
  crowdStale: [1, 0.6, 0.3, 0.1],
  crowdRecalls: 7,
  crowdHurt: 2,
  crowdFall: 4,
  crowdBlood: 30,
  /** Con cuánto tira algo, y lo menos que espera ver en una ronda. */
  crowdGifts: [30, 65, 100],
  crowdBored: 10,
  captiveHp: 110,
  wardRam: 11,
  /** Vida que recobras al vencer a una criatura de paso; además, deja un trago de vino. */
  respite: 40,
  /** El demonio de hierro: cuánto dura abierto, lo que le entra entonces, y cuánto se agrieta si falla contra la muralla (a esta profundidad o menos). */
  moltenFor: 400,
  moltenHurt: 1.25,
  wallCrack: 50,
  wallDepth: 40,
  /** La serpiente: lo que paran las escamas y lo que duele con la cabeza en el suelo. */
  scales: 0.6,
  spentHurt: 1.5,
  /** La seda: cuánto dura, a qué paso te deja y lo que suelta una voltereta. */
  webFor: 210,
  webPace: 0.45,
  webShake: 80,
  /** La catapulta: lo que tarda la piedra y lo que se lleva de la puerta. */
  rockFlight: 52,
  rockDamage: 85,
  /** Subiendo a la muralla, desde cuándo te pierden de vista. */
  stairUp: 40,
  /** Vida que da la armadura. */
  armourHp: 45,
  /** La fosa: cuándo sale el primero, cada cuánto salen los demás y cuántos hay. */
  graveFrom: 200,
  graveEvery: 390,
  graveHolds: 4,
  /** La parte de la vida de Tsotha que se va con su fuego. */
  altarTakes: 0.25,
  /** Lo que tarda en rehacerse quien se ve la cara. */
  mirrorStuns: 170,
  /** El acero ligero apenas araña una puerta. */
  gateLight: 0.3,
  volleyEvery: 250,
  /** La voltereta: desde cuándo se puede salir cortando o saltando, y cuánto después aún cuenta. */
  rollFrom: 9,
  rollAfter: 8,
  /** El salto: altura, lo que avanza por fotograma y hasta dónde busca a quién caerle encima. */
  leapHigh: 84,
  leapSpeed: 9.5,
  leapReach: 270,
  /** Lo que pega cada movimiento, respecto al golpe ligero o al pesado. */
  rollDamage: 1.4,
  whirlDamage: 1.3,
  leapDamage: 0.95,
  /** Furia que da cada cosa; parar cuenta si se levantó la guardia hace menos de estos fotogramas. */
  furyLight: 5,
  furyHeavy: 9,
  furyParry: 10,
  furyFinish: 25,
  parryAt: 14,
  /** El grito: a quién alcanza, cuánto asusta, a quién hace retroceder, y lo que les dura a los tuyos. */
  cryRadius: 640,
  cryFear: 62,
  cryNear: 200,
  heartFor: 540,
  heartDamage: 1.6,
  heartPace: 1.25,
  /** Usar algo de la bolsa. */
  useFrames: 46,
  useAt: 26,
  venomHits: 12,
  poisonFor: 210,
  poisonEvery: 30,
  poisonBite: 2.6,
  lotusRadius: 135,
  lotusFor: 110,
  /** La antorcha en el suelo: cuánto arde y cada cuánto vuelve a quemarte. */
  blazeFor: 150,
  blazeEvery: 55,
  serpentBite: 18,
  serpents: 6,
  /** Lo que se nota en un jefe: el pergamino ayuda, pero no gana la pelea. */
  serpentBoss: 0.5,
  greenFire: 42,
  /** Vida máxima que se queda cada pergamino hasta el final de la incursión. */
  toll: 20,
} as const;
