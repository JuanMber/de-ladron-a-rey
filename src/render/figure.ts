import type { Fighter, Kind, WeaponId, ItemId } from '../sim/types';
import type { Pose } from './pose';
import { emit } from './blaze';
import type { Sheen } from './gleam';
import type { Mien } from './rigs';

type Arm = WeaponId | 'club' | 'greatsword' | 'bow' | 'staff' | 'claw' | 'torch';

/** Con qué pelea cada uno. */
export const HELD: Record<Kind, Arm> = {
  hero: 'sword', guard: 'sword', bandit: 'dagger', brute: 'club', captain: 'greatsword', archer: 'bow',
  cultist: 'dagger', undead: 'claw', hunter: 'spear', chief: 'axe', priest: 'staff', sorcerer: 'staff',
  soldier: 'spear', clansman: 'axe', merc: 'sword', wolf: 'claw', torcher: 'torch', lieutenant: 'sword',
  knight: 'spear', warlord: 'axe', ape: 'claw', general: 'greatsword', gate: 'claw',
  outlaw: 'sword', overlord: 'sword', warlock: 'staff', usurper: 'greatsword', severed: 'claw',
  fiend: 'claw', iron: 'claw', naga: 'claw', spider: 'claw',
};

export interface Pt { x: number; y: number }
const at = (o: Pt, a: number, len: number): Pt => ({ x: o.x + Math.sin(a) * len, y: o.y + Math.cos(a) * len });

/** Rodilla por cinemática inversa: el pie se queda plantado y la cadera se mueve. */
export function knee(hip: Pt, foot: Pt, len: number): Pt {
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const d = Math.min(Math.hypot(dx, dy), len * 2 - 0.5);
  const h = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2));
  const n = Math.hypot(dx, dy) || 1;
  return { x: hip.x + dx / 2 + (dy / n) * h, y: hip.y + dy / 2 - (dx / n) * h };
}

export interface FigureState {
  pose: Pose;
  /** 0-1: cuánto destella el arma antes de golpear. */
  tell: number;
  danger: boolean;
  /** 0-1: blanco del impacto. */
  flash: number;
  time: number;
  /** El arma que lleva el héroe; los demás llevan la suya. */
  weapon?: WeaponId;
  /** Inclinación de la melena y la capa por el movimiento. */
  sway: number;
  /** Lo que tiene en la mano mientras lo usa. */
  item?: ItemId | null;
  /** La luz que recibe la hoja, y lo deprisa que se mueve, de 0 a 1. */
  sheen?: Sheen;
  rush?: number;
  /** La hoja va untada. */
  venom?: boolean;
  /** El héroe lleva la rodela. */
  shield?: boolean;
  /** Se le ve la espalda, a mitad de molinete. */
  behind?: boolean;
  /** Con la boca abierta. */
  shout?: boolean;
  /** Lo que se le nota en la cara a quien no es el héroe: el golpe que acaba de llevarse o las ganas de darlo. */
  mien?: Mien;
  /** Hecho un ovillo: lo que lleva girado, en radianes. */
  tuck?: number | null;
  /** Cuánto se ve el ovillo sobre el cuerpo, de 0 a 1: entra y sale fundido. */
  melt?: number;
  /** Hacia dónde mira la cabeza respecto al cuerpo: 1, igual; -1, ya se ha vuelto. */
  look?: number;
  /** Lo que se ha quedado atrás el faldón. */
  hang?: number;
  /** Con la mano vacía: ha lanzado lo que llevaba. */
  empty?: boolean;
}

export const WEAPON_LENGTH: Record<Arm, number> = { sword: 94, spear: 118, dagger: 42, axe: 78, club: 74, greatsword: 114, bow: 20, staff: 84, claw: 10, mace: 70, torch: 52 };
export const weaponLength = (k: Kind, held?: WeaponId): number => WEAPON_LENGTH[held ?? HELD[k]];

/** Lo que se corren los hombros con el tronco girado del todo. */
export const TWIST = 9;

/** Corpulencia: talla y medio ancho de hombros. */
export interface Build { size: number; shoulders: number; /** Lo que alargan los brazos, en cada tramo. */ reach?: number; /** Largo de piernas, respecto a las del héroe. */ legs?: number }

/**
 * Posiciones clave en coordenadas locales (y hacia abajo, sin orientar).
 * Las figuras enseñan el pecho: llevan un hombro a cada lado.
 */
export function joints(pose: Pose, build: Build): Record<'hand' | 'hand2' | 'tipDir' | 'hip' | 'chest' | 'head' | 'shoulder' | 'shoulder2' | 'elbow' | 'elbow2', Pt> {
  const hip = { x: pose.hx, y: -pose.hip * (build.legs ?? 1) };
  const up = Math.PI - pose.lean;
  const chest = at(hip, up, 48);
  const mid = at(hip, up, 50 * build.size);
  const across = Math.PI / 2 - pose.lean;
  // Al girar el tronco, los hombros se corren y se estrechan.
  const wide = build.shoulders * (1 - Math.abs(pose.tw) * 0.18);
  const slide = pose.tw * TWIST;
  const shoulder = at(mid, across, slide - wide);
  const shoulder2 = at(mid, across, slide + wide);
  const far = build.reach ?? 0;
  const long = 4 + far;
  const elbow = at(shoulder, pose.s1, 29 + long);
  const hand = at(elbow, pose.e1, 27 + long);
  const elbow2 = at(shoulder2, pose.s2, 29 + far);
  const hand2 = at(elbow2, pose.e2, 27 + far);
  const head = at(chest, Math.PI - pose.lean - pose.head, 27);
  return { hand, hand2, tipDir: { x: Math.sin(pose.w), y: Math.cos(pose.w) }, hip, chest, head, shoulder, shoulder2, elbow, elbow2 };
}

export const showsWeapon = (f: Fighter): boolean => !['surrender', 'finished', 'dead', 'out', 'drink'].includes(f.state);

/** Destello en la punta que avisa del golpe. `len`: lo que mide el arma desde la mano. */
export function drawTell(ctx: CanvasRenderingContext2D, len: number, tell: number, color: string, time: number): void {
  emit(ctx, (c) => star(c, len, tell, color, time));
}
function star(ctx: CanvasRenderingContext2D, len: number, tell: number, color: string, time: number): void {
  const r = 10 + 20 * tell;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(len * 0.9, 0);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${color},${0.9 * tell})`);
  g.addColorStop(0.3, `rgba(${color},${0.34 * tell})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.rotate(time * 2);
  // Cuatro rayos finos, dos largos y dos cortos.
  for (let i = 0; i < 4; i++) {
    const long = r * (i % 2 ? 0.75 : 1.25);
    ctx.beginPath(); ctx.moveTo(0, -r * 0.07); ctx.lineTo(long, 0); ctx.lineTo(0, r * 0.07); ctx.fill();
    ctx.rotate(Math.PI / 2);
  }
  ctx.restore();
}
