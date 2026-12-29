import { nodeOf } from '../campaign/campaign';
import type { LevelId } from '../sim/levels';
import type { Fighter, Kind, WeaponId } from '../sim/types';
import type { SheetName } from './art';
import type { Build } from './figure';

/**
 * Dónde cae cada pieza en las láminas y por dónde se articula.
 * Todo en coordenadas de lámina: cada una mide 1024 de lado.
 */
export type Box = readonly [x: number, y: number, w: number, h: number];
export type Dot = readonly [x: number, y: number];
/** Pieza alargada: se estira de `a` a `b`. */
export interface Bone { box: Box; a: Dot; b: Dot }
/** Pieza que gira alrededor de un punto. */
export interface Plate { box: Box; at: Dot }
/** `size`, respecto al cuerpo. Sin `sheet`, viene en la lámina del personaje. */
/** `flip`: en la lámina mira a la izquierda, hacia quien lo lleva. */
export interface Shield extends Plate { size: number; sheet?: SheetName; flip?: boolean; metal?: boolean }

/** Los brazos y las piernas caen en el mismo sitio en todas las láminas. */
export const LIMBS = {
  upper: { box: [60, 498, 166, 290], a: [160, 560], b: [116, 748] },
  fist: { box: [232, 626, 148, 298], a: [289, 668], b: [328, 874] },
  open: { box: [391, 604, 159, 336], a: [446, 648], b: [482, 858] },
  thigh: { box: [566, 500, 164, 344], a: [654, 566], b: [632, 798] },
  shin: { box: [756, 584, 204, 309], a: [840, 626], b: [820, 893] },
} as const satisfies Record<string, Bone>;
export const FOOT: Plate = { box: [756, 866, 204, 98], at: [820, 893] };

/** Una pieza que sustituye a la de siempre mientras dura un movimiento. `size`, respecto a la lámina del personaje. */
export interface Stunt extends Plate { sheet: SheetName; size: number }
/** Lo que el héroe enseña al moverse: el grito, el cuerpo por detrás y el cuerpo encogido. */
export interface Stunts { shout: Stunt; ball: Stunt; nape?: Stunt; spine?: Stunt }

/** `size`: cuerpo entero, respecto al héroe. `shoulders`, en unidades del esqueleto. */
export interface Rig extends Build {
  sheet: SheetName;
  /** Grosor de brazos y piernas, respecto al héroe. */
  girth: number;
  /** Más ancho de lo que trae la lámina: tronco, cadera y brazos. La cabeza no cambia, y eso es lo que da corpulencia. */
  broad?: { torso: number; hips: number; arms: number };
  /** Gira por la base del cuello. Con `sheet`, viene de otra lámina. */
  head: Plate & { sheet?: SheetName; /** Tamaño, respecto a la suya. */ size?: number };
  /** Tronco y cadera giran por la articulación de la cadera. */
  torso: Plate;
  hips: Plate & { size?: number };
  /** `flip`: la lámina se voltea, para que lo que cuelga de ella asome por la espalda. */
  cape?: Plate & { size: number; flip?: boolean };
  shield?: Shield;
  /** Un arma en cada mano. */
  twin?: boolean;
  /** Arma propia, distinta de la que comparten los demás. */
  arm?: 'kris' | 'serpent' | 'gem';
  /** Hechicero: su báculo brilla y avisa en verde. */
  witch?: boolean;
  /** Ataca con las manos: abiertas, o a puño cerrado. */
  claws?: boolean;
  fists?: boolean;
  stunts?: Stunts;
}

/** Las cabezas de `caras`, en su orden: cada una dos veces, primero con dolor y luego con furia. Las casillas son las de `tools/arte.py`. */
const FACED: readonly SheetName[] = ['guardia', 'bandido', 'bruto', 'capitan', 'cazador', 'arquero', 'tuerto', 'cultista', 'sacerdote', 'yara', 'mercenario', 'incendiario', 'brenna', 'soldado', 'clan', 'ulmar', 'ascalante', 'strabonus', 'tsotha', 'arpello', 'dragon', 'koth', 'simio', 'murtagh', 'caballero', 'muerto', 'heroe', 'veterano', 'rey', 'rey-lecho'];
const CELL = { w: 166, h: 222, row: 4 } as const;
/** Todas se guardan a 640 puntos por lámina; `caras` es más ancha. */
const FACE_UNIT = (640 / 1024) * (1024 / (CELL.w * CELL.row * 2));
export type Mien = 'hurt' | 'fury';
/** La misma cabeza con otra cara. Quien no la tiene se queda con la de siempre. */
export function faceOn(rig: Rig, mien: Mien): Stunt | undefined {
  const { box, at, size = 1, sheet = rig.sheet } = rig.head;
  const n = FACED.indexOf(sheet);
  if (n < 0) return undefined;
  const cell = 1024 / (CELL.row * 2);
  const x = ((n % CELL.row) * 2 + (mien === 'fury' ? 1 : 0)) * cell;
  const y = Math.floor(n / CELL.row) * CELL.h * (cell / CELL.w);
  return { sheet: 'caras', box: [x, y, box[2] * FACE_UNIT, box[3] * FACE_UNIT], at: [x + (at[0] - box[0]) * FACE_UNIT, y + (at[1] - box[1]) * FACE_UNIT], size: size / FACE_UNIT };
}

export const RIGS: Partial<Record<Kind, Rig>> = {
  hero: {
    sheet: 'heroe', size: 1, girth: 1.18, shoulders: 18, broad: { torso: 1.24, hips: 1.16, arms: 1.36 },
    head: { box: [62, 62, 222, 258], at: [168, 268] },
    torso: { box: [326, 64, 288, 394], at: [490, 535] },
    hips: { box: [654, 124, 288, 358], at: [798, 258] },
    stunts: {
      shout: { sheet: 'heroe-2', box: [36, 66, 290, 306], at: [163, 335], size: 0.78 },
      ball: { sheet: 'heroe-2', box: [490, 504, 470, 482], at: [722, 742], size: 1.16 },
    },
  },
  guard: {
    sheet: 'guardia', size: 1, girth: 1, shoulders: 14,
    head: { box: [32, 48, 206, 270], at: [138, 266] },
    torso: { box: [246, 64, 276, 394], at: [398, 535] },
    hips: { box: [522, 124, 242, 270], at: [644, 258] },
    cape: { box: [756, 64, 234, 450], at: [880, 96], size: 1.15 },
  },
  bandit: {
    sheet: 'bandido', size: 0.94, legs: 0.93, girth: 0.86, shoulders: 12,
    head: { box: [34, 62, 260, 286], at: [182, 278], size: 1.06 },
    torso: { box: [296, 64, 266, 394], at: [446, 535] },
    hips: { box: [564, 126, 250, 314], at: [686, 258] },
    cape: { box: [816, 126, 178, 346], at: [906, 150], size: 1.2 },
  },
  brute: {
    sheet: 'bruto', size: 1.12, legs: 0.88, reach: 4, girth: 1.3, shoulders: 19,
    head: { box: [22, 72, 231, 253], at: [142, 276], size: 0.92 },
    torso: { box: [253, 85, 291, 380], at: [420, 535] },
    hips: { box: [540, 157, 269, 297], at: [676, 268] },
    shield: { box: [811, 100, 178, 349], at: [900, 274], size: 1.45 },
  },
  captain: {
    sheet: 'capitan', size: 1.06, legs: 1.04, girth: 1.1, shoulders: 15,
    head: { box: [24, 12, 248, 318], at: [170, 280] },
    torso: { box: [292, 86, 258, 346], at: [430, 512] },
    hips: { box: [566, 136, 240, 308], at: [688, 262] },
    cape: { box: [818, 88, 180, 432], at: [906, 112], size: 1.5 },
  },
  hunter: {
    sheet: 'cazador', size: 1.02, legs: 1.04, girth: 1, shoulders: 14,
    head: { box: [62, 42, 222, 278], at: [160, 270] },
    torso: { box: [312, 64, 302, 394], at: [480, 535] },
    hips: { box: [614, 124, 226, 304], at: [728, 258] },
    cape: { box: [844, 72, 144, 474], at: [900, 116], size: 1.2 },
  },
  archer: {
    sheet: 'arquero', size: 0.94, legs: 1.05, girth: 0.86, shoulders: 12,
    head: { box: [34, 62, 252, 286], at: [182, 278] },
    torso: { box: [296, 64, 266, 394], at: [446, 535] },
    hips: { box: [560, 126, 254, 294], at: [686, 258] },
    cape: { box: [816, 100, 186, 372], at: [862, 158], size: 1.2, flip: true },
  },
  chief: {
    sheet: 'tuerto', size: 1.08, girth: 1.14, shoulders: 16,
    head: { box: [62, 64, 222, 276], at: [160, 270] },
    torso: { box: [312, 64, 302, 394], at: [480, 535] },
    hips: { box: [614, 124, 226, 304], at: [728, 258] },
    cape: { box: [844, 72, 144, 478], at: [890, 116], size: 1.35, flip: true },
  },
  cultist: {
    sheet: 'cultista', size: 0.96, legs: 0.94, girth: 0.88, shoulders: 12, arm: 'kris',
    head: { box: [34, 62, 250, 286], at: [182, 278], size: 1.04 },
    torso: { box: [296, 64, 266, 394], at: [448, 535] },
    hips: { box: [564, 126, 250, 314], at: [689, 258] },
    cape: { box: [816, 126, 178, 346], at: [906, 150], size: 1.3 },
  },
  undead: {
    sheet: 'muerto', size: 0.97, legs: 1.03, reach: 4, girth: 0.84, shoulders: 12, claws: true,
    head: { box: [64, 64, 212, 256], at: [174, 268] },
    torso: { box: [328, 66, 282, 392], at: [488, 535] },
    hips: { box: [654, 124, 288, 358], at: [798, 258] },
  },
  priest: {
    sheet: 'sacerdote', size: 1.08, legs: 1.06, girth: 1.08, shoulders: 15, arm: 'serpent', witch: true,
    head: { box: [72, 22, 204, 302], at: [172, 278] },
    torso: { box: [290, 86, 262, 342], at: [436, 512] },
    hips: { box: [564, 136, 242, 308], at: [688, 262] },
    cape: { box: [818, 88, 180, 432], at: [908, 114], size: 1.5 },
  },
  sorcerer: {
    sheet: 'yara', size: 1.08, legs: 1.08, girth: 1.04, shoulders: 14, arm: 'gem', witch: true,
    head: { box: [54, 68, 216, 282], at: [178, 268] },
    torso: { box: [292, 86, 260, 344], at: [434, 512] },
    hips: { box: [564, 136, 244, 314], at: [688, 262] },
    cape: { box: [818, 62, 180, 456], at: [910, 122], size: 1.5 },
  },
  merc: {
    sheet: 'mercenario', size: 1.02, girth: 1, shoulders: 14,
    head: { box: [48, 40, 249, 282], at: [160, 270] },
    torso: { box: [316, 68, 294, 385], at: [480, 535] },
    hips: { box: [618, 129, 217, 293], at: [728, 258] },
    cape: { box: [847, 76, 137, 466], at: [890, 116], size: 1.25, flip: true },
  },
  torcher: {
    sheet: 'incendiario', size: 0.96, legs: 0.94, girth: 0.88, shoulders: 12,
    head: { box: [38, 66, 249, 278], at: [182, 278], size: 1.05 },
    torso: { box: [299, 69, 259, 350], at: [446, 535] },
    hips: { box: [568, 158, 243, 278], at: [686, 258] },
    cape: { box: [820, 130, 170, 338], at: [906, 150], size: 1.2 },
  },
  lieutenant: {
    sheet: 'brenna', size: 1, legs: 1.07, girth: 0.88, shoulders: 12,
    head: { box: [32, 46, 261, 348], at: [182, 278] },
    torso: { box: [306, 69, 248, 384], at: [446, 535] },
    hips: { box: [564, 130, 245, 289], at: [686, 258] },
    cape: { box: [820, 130, 170, 338], at: [906, 150], size: 1.55 },
  },
  soldier: {
    sheet: 'soldado', size: 1, girth: 1, shoulders: 14,
    head: { box: [59, 60, 208, 262], at: [168, 278] },
    torso: { box: [297, 90, 248, 333], at: [430, 512] },
    hips: { box: [569, 140, 233, 300], at: [688, 262] },
    cape: { box: [822, 93, 172, 422], at: [908, 112], size: 1.2 },
    shield: { sheet: 'escudos', box: [61, 96, 238, 408], at: [195, 262], size: 1.42 },
  },
  clansman: {
    sheet: 'clan', size: 1, girth: 1.16, shoulders: 17, broad: { torso: 1.12, hips: 1.08, arms: 1.24 },
    head: { box: [46, 68, 226, 268], at: [160, 276], size: 0.95 },
    torso: { box: [318, 65, 294, 393], at: [480, 535] },
    hips: { box: [613, 126, 225, 301], at: [728, 258] },
    cape: { box: [843, 72, 144, 474], at: [890, 116], size: 1.4, flip: true },
  },
  knight: {
    sheet: 'caballero', size: 1.02, legs: 1.02, girth: 1.12, shoulders: 16, broad: { torso: 1.1, hips: 1.06, arms: 1.14 },
    head: { box: [59, 11, 211, 308], at: [168, 278] },
    torso: { box: [297, 90, 249, 337], at: [430, 512] },
    hips: { box: [569, 143, 233, 297], at: [688, 262] },
    cape: { box: [822, 93, 172, 422], at: [908, 112], size: 1.5 },
    shield: { sheet: 'escudos', box: [358, 44, 309, 488], at: [495, 290], size: 1.36, flip: true, metal: true },
  },
  ape: {
    sheet: 'simio', size: 1.04, girth: 1.5, shoulders: 25, reach: 9, broad: { torso: 1.56, hips: 1.24, arms: 1.8 }, claws: true, fists: true,
    head: { box: [36, 65, 240, 252], at: [168, 262] },
    torso: { box: [322, 68, 298, 386], at: [490, 535] },
    hips: { box: [662, 127, 277, 265], at: [798, 258] },
  },
  general: {
    sheet: 'ulmar', size: 1.04, girth: 1.2, shoulders: 17, broad: { torso: 1.16, hips: 1.1, arms: 1.24 },
    head: { box: [59, 40, 230, 279], at: [190, 278] },
    torso: { box: [297, 90, 248, 345], at: [430, 512] },
    hips: { box: [570, 140, 232, 300], at: [688, 262] },
    cape: { box: [822, 90, 172, 425], at: [908, 112], size: 1.55 },
  },
  warlord: {
    sheet: 'murtagh', size: 1.02, legs: 0.95, reach: 4, girth: 1.24, shoulders: 18, broad: { torso: 1.16, hips: 1.12, arms: 1.34 }, twin: true,
    head: { box: [55, 72, 226, 300], at: [160, 270], size: 0.96 },
    torso: { box: [308, 69, 308, 400], at: [480, 535] },
    hips: { box: [610, 129, 234, 298], at: [728, 258] },
    cape: { box: [847, 76, 142, 466], at: [890, 116], size: 1.35, flip: true },
  },
  outlaw: {
    sheet: 'ascalante', size: 1.02, legs: 1.09, girth: 0.92, shoulders: 13,
    head: { box: [66, 66, 200, 254], at: [184, 278] },
    torso: { box: [293, 89, 255, 342], at: [430, 512] },
    hips: { box: [570, 140, 233, 273], at: [688, 262] },
    cape: { box: [820, 91, 175, 425], at: [908, 112], size: 1.45 },
  },
  overlord: {
    sheet: 'strabonus', size: 1.09, legs: 0.86, girth: 1.34, shoulders: 20, broad: { torso: 1.32, hips: 1.24, arms: 1.34 },
    head: { box: [58, 69, 208, 251], at: [188, 278], size: 1.06 },
    torso: { box: [296, 89, 251, 339], at: [430, 512] },
    hips: { box: [569, 139, 234, 306], at: [688, 262] },
    cape: { box: [820, 92, 175, 424], at: [908, 112], size: 1.55 },
    shield: { sheet: 'escudos', box: [358, 44, 309, 488], at: [495, 290], size: 1.16, flip: true, metal: true },
  },
  warlock: {
    sheet: 'tsotha', size: 1.1, legs: 1.06, reach: 4, girth: 0.9, shoulders: 13, arm: 'gem', witch: true,
    head: { box: [45, 76, 228, 248], at: [184, 278], size: 1.04 },
    torso: { box: [291, 89, 261, 333], at: [434, 512] },
    hips: { box: [568, 139, 236, 305], at: [688, 262] },
    cape: { box: [820, 94, 175, 422], at: [908, 118], size: 1.5 },
  },
  usurper: {
    sheet: 'arpello', size: 1.06, legs: 1.08, girth: 1.12, shoulders: 16, broad: { torso: 1.1, hips: 1.06, arms: 1.14 },
    head: { box: [58, 43, 218, 277], at: [188, 278] },
    torso: { box: [296, 89, 251, 348], at: [430, 512] },
    hips: { box: [570, 139, 233, 300], at: [688, 262] },
    cape: { box: [820, 92, 175, 424], at: [908, 112], size: 1.55 },
  },
};

/** El héroe diez años después: más ancho, con barba y capa. La cadera viene más pequeña en su lámina. */
export const VETERAN: Rig = {
  sheet: 'veterano', size: 1.03, girth: 1.14, shoulders: 19, broad: { torso: 1.16, hips: 1.1, arms: 1.26 },
  head: { box: [30, 68, 206, 248], at: [132, 268] },
  torso: { box: [265, 67, 321, 388], at: [449, 535] },
  hips: { box: [595, 126, 253, 313], at: [725, 240], size: 1.16 },
  cape: { box: [857, 88, 146, 408], at: [956, 118], size: 1.95 },
  stunts: {
    shout: { sheet: 'veterano-2', box: [26, 62, 214, 260], at: [126, 286], size: 0.94 },
    ball: { sheet: 'veterano-2', box: [490, 530, 456, 454], at: [716, 758], size: 1.2 },
    nape: { sheet: 'veterano-2', box: [326, 62, 232, 258], at: [440, 278], size: 0.94 },
    spine: { sheet: 'veterano-2', box: [612, 62, 364, 394], at: [793, 532], size: 1 },
  },
};

/** Con corona y coraza. Su lámina sale de la del veterano, así que cada pieza cae en el mismo sitio. */
export const KING: Rig = { ...VETERAN, sheet: 'rey', size: 1.05, girth: 1.18, shoulders: 20, broad: { torso: 1.2, hips: 1.14, arms: 1.3 },
  stunts: {
    shout: { sheet: 'rey-2', box: [44, 64, 268, 314], at: [172, 342], size: 0.76 },
    ball: { sheet: 'rey-2', box: [462, 514, 520, 454], at: [716, 744], size: 1.2 },
    nape: { sheet: 'rey-2', box: [340, 64, 276, 310], at: [478, 330], size: 0.76 },
    spine: { sheet: 'rey-2', box: [660, 64, 300, 404], at: [809, 535], size: 1 },
  },
};
/** Recién saltado de la cama: su cabeza sobre el cuerpo de siempre, sin coraza ni capa. */
export const IN_BED: Rig = { ...VETERAN, size: 1.05, girth: 1.18, shoulders: 20, broad: KING.broad, head: { ...VETERAN.head, sheet: 'rey-lecho' }, cape: undefined,
  stunts: { ...VETERAN.stunts!, shout: { ...KING.stunts!.shout, box: [44, 564, 268, 314], at: [172, 842] }, nape: KING.stunts!.nape! } };

/** La guardia del rey. */
export const DRAGON: Rig = {
  sheet: 'dragon', size: 1.03, girth: 1.08, shoulders: 15, broad: { torso: 1.08, hips: 1.05, arms: 1.12 },
  head: { box: [58, 56, 211, 264], at: [168, 278] },
  torso: { box: [296, 89, 251, 345], at: [430, 512] },
  hips: { box: [569, 139, 234, 302], at: [688, 262] },
  cape: { box: [821, 92, 174, 424], at: [908, 112], size: 1.35 },
  shield: { ...RIGS.soldier!.shield!, sheet: 'escudo-negro' },
};
/** El ejército de Strabonus. */
export const KOTHIAN: Rig = {
  sheet: 'koth', size: 1.01, girth: 1, shoulders: 14,
  head: { box: [58, 36, 209, 286], at: [168, 278] },
  torso: { box: [290, 89, 260, 339], at: [430, 512] },
  hips: { box: [568, 140, 237, 301], at: [688, 262] },
  cape: { box: [821, 92, 174, 424], at: [908, 112], size: 1.2 },
};

/** El muñeco de cada uno. El héroe cambia con la etapa; de rey, también su guardia y el ejército de Koth. */
export function rigOf(f: Pick<Fighter, 'kind' | 'ally' | 'companion'>, id: LevelId, armed = false): Rig | undefined {
  const { stage } = nodeOf(id);
  if (f.kind === 'hero' && stage !== 'ladron') return stage !== 'rey' ? VETERAN : id === 'alcoba' && !armed ? IN_BED : KING;
  if (stage === 'rey' && f.kind === 'soldier' && f.ally && !f.companion) return DRAGON;
  if (f.kind === 'merc' && !f.ally && (id === 'shamar' || id === 'shamu')) return KOTHIAN;
  return RIGS[f.kind];
}

/** Lámina `escudos`. La rodela lleva clavada la flecha que paró. */
export const BUCKLER: Shield = { sheet: 'escudos', box: [692, 122, 280, 334], at: [828, 288], size: 1.24, flip: true };

/** Lámina `armas2`. El arco está tumbado, con el vientre hacia arriba: `at`, la mano; `nock`, dónde se ata la cuerda. */
export const BOW = { box: [50, 58, 926, 132], at: [512, 94], nock: [88, 173] } as const satisfies Plate & { nock: readonly [number, number] };
export const SHOTS = {
  arrow: { box: [52, 246, 534, 62], at: [58, 276], tip: 582 },
  knife: { box: [50, 648, 302, 64], at: [198, 680], tip: 347 },
  axe: { box: [46, 556, 638, 184], at: [175, 685], tip: 672, sheet: 'armas' },
} as const satisfies Record<string, Plate & { tip: number; sheet?: SheetName }>;

/** Empuñadura en `at`; `tip`, dónde acaba la punta. */
/** `flip`: en la lámina la hoja mira al revés; en la mano va hacia delante. `metal`: el trozo que refleja. */
export const ARMS: Partial<Record<WeaponId | 'club' | 'torch' | 'kris' | 'serpent' | 'gem', Plate & { tip: number; sheet?: SheetName; flip?: boolean; metal?: Plate['box'] }>> = {
  sword: { box: [46, 34, 692, 158], at: [160, 117], tip: 728, metal: [236, 90, 492, 52] },
  greatsword: { box: [44, 190, 874, 173], at: [225, 269], tip: 910, metal: [306, 240, 600, 56] },
  dagger: { box: [46, 364, 442, 100], at: [150, 414], tip: 478, metal: [206, 390, 272, 48] },
  spear: { box: [46, 482, 934, 64], at: [308, 514], tip: 972, metal: [802, 484, 170, 60] },
  axe: { box: [46, 556, 638, 184], at: [175, 685], tip: 672, flip: true, metal: [512, 558, 164, 92] },
  mace: { box: [46, 742, 578, 120], at: [175, 800], tip: 616, metal: [480, 746, 136, 112] },
  club: { box: [46, 864, 638, 136], at: [150, 933], tip: 674 },
  torch: { sheet: 'armas2', box: [50, 888, 524, 95], at: [180, 935], tip: 560 },
  kris: { sheet: 'armas2', box: [50, 742, 520, 126], at: [150, 800], tip: 566, metal: [280, 774, 288, 62] },
  serpent: { sheet: 'armas2', box: [50, 338, 930, 140], at: [440, 408], tip: 974 },
  gem: { sheet: 'armas2', box: [50, 500, 928, 124], at: [440, 562], tip: 952 },
};
