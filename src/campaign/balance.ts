/**
 * Los números del mapa, todos aquí: oro, precios, tropas y lo que cada cosa mueve la reputación.
 * Lo que se hace con ellos está en `campaign`; los del combate, en `src/sim/tuning.ts`.
 */

export const GOLD = {
  start: 20,
  /** Lo que se paga de una incursión según cuántas veces se haya terminado ya: volver da cada vez menos. */
  repeat: [1, 0.5, 0.25, 0.1],
  /** Bolsas robadas: cuántas valen lo suyo y lo que llevan las demás. Robar a todo un campamento no puede valer más que la paga. */
  purse: 8,
  fullPurses: 5,
  poorPurse: 2,
  /** Quien te contrata, por golpear a otros. De rey, lo que ponen los nobles que están contigo. */
  contract: 30,
  nobles: 25,
  /** Lo que ofrece un reino por luchar de su lado, y por qué sube. */
  bid: { base: 40, wanted: 25, feared: 10, ape: 15 },
  ransom: 70,
  /** Una prenda que ya tenías. */
  spare: 40,
} as const;

export const PRICES = {
  wine: 15,
  repair: 20,
  /** Según te mire quien vende. */
  hated: 1.6,
  wanted: 0.7,
  feared: 1.25,
  /** El mercader de Estigia, con el camino del sur sin bandidos. */
  road: 0.8,
  /** Un soborno cuesta esto y algo más por cada paso que estés por debajo de cero. */
  bribe: 20,
  bribeStep: 10,
  /** Lo mismo, de rey: repartir tierras o grano sale más caro que lo que da subir los impuestos. */
  grant: 60,
  grantStep: 10,
} as const;

/** Lo que se saca de golpe subiendo los impuestos, a quien sea. */
export const TAX = 60;

/** Decisiones que se pagan más tarde. */
export const BURY = { cost: 50, worth: 90 } as const;
export const BET = { cost: 40, worth: 100 } as const;

/** Las tropas: lo que cuesta traer a otro en lugar de quien cae, cuántos vuelven solos por incursión y los que hay siempre. */
export const MEN = {
  recruit: { dragones: 12, bosonios: 8, cimmerios: 10 },
  heal: 2,
  floor: 4,
  crowd: 2,
  clan: 2,
  /** De ahí en adelante, los muertos se cuentan en las aldeas. */
  many: 5,
} as const;

/** Cuánto mueve cada cosa la reputación. El favor va de -6 a 6 y el miedo de 0 a 6; a partir de `mark`, se nota. */
export const FAME = {
  most: 6,
  mark: 3,
  /** Golpear a un bando, y lo que lo agradece el otro. */
  struck: -1,
  rival: 1,
  /** Qué fue de su jefe. */
  killed: { favor: -2, fear: 2 },
  spared: 3,
  /** Dejar vivos a dos o más. */
  mercy: 1,
  /** Rematar a tres da un punto de miedo; a seis, dos. */
  cruelEach: 3,
  cruelMost: 2,
  /** En la guerra: el que gana, con contrato o sin él, y el que pierde. */
  hired: 2,
  alone: 1,
  beaten: { killed: -3, spared: -1 },
  tax: -2,
  /** Un soborno, o un reparto de rey, y lo que le molesta al otro bando de la corte. */
  bribe: 2,
  grudge: -1,
  scroll: -2,
  few: 1,
  dead: -3,
} as const;
