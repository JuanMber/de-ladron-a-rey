import { ATTACKS, KINDS } from '../sim/tuning';
import type { Fighter, Kind, WeaponId } from '../sim/types';
import type { Pose } from './pose';

type Arm = WeaponId | 'club' | 'greatsword' | 'bow' | 'staff' | 'claw' | 'torch';

interface Look {
  skin: string; cloth: string; metal: string;
  rim: string; accent: string;
  weapon: Arm;
  bulk: number;
  head: 'hair' | 'hood' | 'horns' | 'helm' | 'crest' | 'skull' | 'patch' | 'serpent' | 'crown' | 'mane' | 'wolf' | 'ape' | 'jaw';
  /** Color del pelo o de la piel que lleva en la cabeza. */
  hair?: string;
  beard?: boolean;
  /** Escudo: color y tamaño (1 es el del bruto). */
  shield?: [string, number];
  /** Bestia: sin ropa. */
  wild?: boolean;
  /** Largo y color de la capa. */
  cape?: [number, string];
  plate?: string;
  /** Túnica hasta el suelo en lugar de faldellín. */
  robe?: boolean;
}

/** El héroe recibe la luz cálida del horizonte; la guardia, la fría de la tormenta. */
export const LOOKS: Record<Kind, Look> = {
  hero:    { skin: '#4a2a1c', cloth: '#1f1310', metal: '#c9b28e', rim: '#f0a05a', accent: '#7a3a1e', weapon: 'sword', bulk: 1.24, head: 'hair' },
  guard:   { skin: '#20232b', cloth: '#2c2a31', metal: '#8a939c', rim: '#97a9b8', accent: '#4e2420', weapon: 'sword', bulk: 1, head: 'helm', cape: [58, '#4e2420'], plate: '#2d3138' },
  bandit:  { skin: '#231d20', cloth: '#31281f', metal: '#a49a86', rim: '#b3a180', accent: '#574527', weapon: 'dagger', bulk: 0.86, head: 'hood', cape: [44, '#574527'] },
  brute:   { skin: '#2b2226', cloth: '#1d1a20', metal: '#7d7f86', rim: '#a7a3a4', accent: '#5a4434', weapon: 'club', bulk: 1.28, head: 'horns', plate: '#2d3138', shield: ['#3d2a20', 1] },
  captain: { skin: '#1c1c24', cloth: '#2b2226', metal: '#b9a274', rim: '#d0b98c', accent: '#8f211c', weapon: 'greatsword', bulk: 1.1, head: 'crest', cape: [96, '#54130f'], plate: '#3a2f26' },
  archer:  { skin: '#2b211f', cloth: '#2a2a20', metal: '#a49a86', rim: '#b9a982', accent: '#454a2a', weapon: 'bow', bulk: 0.84, head: 'hood', cape: [52, '#383c24'] },
  cultist: { skin: '#26231f', cloth: '#1f2a22', metal: '#93a07c', rim: '#9fb48a', accent: '#2f4a33', weapon: 'dagger', bulk: 0.92, head: 'hood', robe: true },
  undead:  { skin: '#4b4a3d', cloth: '#28241f', metal: '#8c8a72', rim: '#b5bd92', accent: '#3a3227', weapon: 'claw', bulk: 0.7, head: 'skull' },
  hunter:  { skin: '#2a211f', cloth: '#30221c', metal: '#aeb0ac', rim: '#c9a27c', accent: '#6b2a1c', weapon: 'spear', bulk: 1.05, head: 'helm', cape: [80, '#3a1a14'], plate: '#3a2c24' },
  chief:   { skin: '#33231d', cloth: '#2a2019', metal: '#c2ac7c', rim: '#d8a869', accent: '#6d4a1c', weapon: 'axe', bulk: 1.16, head: 'patch', cape: [88, '#43301a'] },
  priest:  { skin: '#2a2a22', cloth: '#1c2b22', metal: '#b7a660', rim: '#a8c786', accent: '#3d5a34', weapon: 'staff', bulk: 1.06, head: 'serpent', cape: [92, '#20382a'], robe: true },
  sorcerer:{ skin: '#2c2b30', cloth: '#1a1922', metal: '#a9e08e', rim: '#a4e694', accent: '#2f3f3a', weapon: 'staff', bulk: 1.04, head: 'crown', cape: [100, '#14161c'], robe: true },
  soldier: { skin: '#22262e', cloth: '#26303e', metal: '#a3a89f', rim: '#9db2c6', accent: '#2f4d70', weapon: 'spear', bulk: 1.02, head: 'helm', cape: [54, '#263f5e'], plate: '#343b45', shield: ['#2a4665', 0.86] },
  clansman:{ skin: '#4a3028', cloth: '#33241c', metal: '#a9a394', rim: '#c2a384', accent: '#7c4a20', weapon: 'axe', bulk: 1.18, head: 'mane', hair: '#17110f', beard: true, cape: [50, '#4b3a2a'] },
  merc:    { skin: '#6e4838', cloth: '#2b2a2e', metal: '#aab0b4', rim: '#a9b0b8', accent: '#4c4f55', weapon: 'sword', bulk: 1.05, head: 'wolf', hair: '#4a4c52', cape: [66, '#45474d'], plate: '#33353b' },
  wolf:    { skin: '#2d2f35', cloth: '#2d2f35', metal: '#2d2f35', rim: '#a4adb8', accent: '#1c1d22', weapon: 'claw', bulk: 1, head: 'hood' },
  torcher: { skin: '#2a2222', cloth: '#2f2822', metal: '#8b8275', rim: '#d39a62', accent: '#4a3a2c', weapon: 'torch', bulk: 0.92, head: 'hood', cape: [46, '#3b2f27'] },
  lieutenant: { skin: '#8a5c46', cloth: '#2a2b31', metal: '#c3c8ca', rim: '#c4ccd4', accent: '#5d6068', weapon: 'sword', bulk: 1, head: 'wolf', hair: '#8b8f96', cape: [100, '#7a7e86'], plate: '#3c3f47' },
  knight:  { skin: '#22262e', cloth: '#2b2a2c', metal: '#d0a45e', rim: '#dcb878', accent: '#274a74', weapon: 'spear', bulk: 1.2, head: 'crest', cape: [100, '#20395a'], plate: '#7a5a2e', shield: ['#7a5a2e', 1.12] },
  warlord: { skin: '#553629', cloth: '#30211a', metal: '#b8b0a0', rim: '#d6a97c', accent: '#8a3f1a', weapon: 'axe', bulk: 1.3, head: 'mane', hair: '#1b1411', beard: true, cape: [78, '#5a4632'] },
  ape:     { skin: '#3a3a40', cloth: '#33343a', metal: '#5a5b62', rim: '#aeb4be', accent: '#2a2b30', weapon: 'claw', bulk: 1.55, head: 'ape', wild: true },
  general: { skin: '#1f1c20', cloth: '#1f1a1d', metal: '#b0a392', rim: '#d99a6a', accent: '#7c1b18', weapon: 'greatsword', bulk: 1.26, head: 'jaw', cape: [108, '#5b1313'], plate: '#2c2a30' },
  gate:    { skin: '#000', cloth: '#000', metal: '#000', rim: '#000', accent: '#000', weapon: 'claw', bulk: 1, head: 'hood' },
};
/** Diez años después: más ancho, con barba, capa y escudo. */
const VETERAN: Look = { ...LOOKS.hero, bulk: 1.36, beard: true, cape: [82, '#4e1a16'], accent: '#6e4a26' };

export interface Pt { x: number; y: number }
const at = (o: Pt, a: number, len: number): Pt => ({ x: o.x + Math.sin(a) * len, y: o.y + Math.cos(a) * len });

/** Cápsula de grosor variable entre dos puntos. */
export function limb(a: Pt, ra: number, b: Pt, rb: number): Path2D {
  const path = new Path2D();
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  path.arc(a.x, a.y, ra, ang + Math.PI / 2, ang - Math.PI / 2);
  path.arc(b.x, b.y, rb, ang - Math.PI / 2, ang + Math.PI / 2);
  path.closePath();
  return path;
}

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
  /** El héroe en la etapa de mercenario. */
  veteran?: boolean;
  shield?: boolean;
}

export const WEAPON_LENGTH: Record<Arm, number> = { sword: 94, spear: 118, dagger: 42, axe: 78, club: 74, greatsword: 114, bow: 20, staff: 84, claw: 10, mace: 70, torch: 52 };
export const weaponLength = (k: Kind, held?: WeaponId): number => WEAPON_LENGTH[held ?? LOOKS[k].weapon];

/** Corpulencia de una figura pintada: talla y medio ancho de hombros. */
export interface Build { size: number; shoulders: number; /** Lo que alargan los brazos, en cada tramo. */ reach?: number }

/**
 * Posiciones clave en coordenadas locales (y hacia abajo, sin orientar).
 * Las figuras pintadas enseñan el pecho: con `build` llevan un hombro a cada lado.
 */
export function joints(pose: Pose, build?: Build): Record<'hand' | 'hand2' | 'tipDir' | 'hip' | 'chest' | 'head' | 'shoulder' | 'shoulder2' | 'elbow' | 'elbow2', Pt> {
  const hip = { x: pose.hx, y: -pose.hip };
  const up = Math.PI - pose.lean;
  const chest = at(hip, up, 48);
  const mid = at(hip, up, 50 * (build?.size ?? 1));
  const across = Math.PI / 2 - pose.lean;
  const shoulder = at(mid, across, -(build?.shoulders ?? 0));
  const shoulder2 = at(mid, across, build?.shoulders ?? 0);
  const far = build?.reach ?? 0;
  const long = build ? 4 + far : 0;
  const elbow = at(shoulder, pose.s1, 29 + long);
  const hand = at(elbow, pose.e1, 27 + long);
  const elbow2 = at(shoulder2, pose.s2, 29 + far);
  const hand2 = at(elbow2, pose.e2, 27 + far);
  const head = at(chest, Math.PI - pose.lean - pose.head, 27);
  return { hand, hand2, tipDir: { x: Math.sin(pose.w), y: Math.cos(pose.w) }, hip, chest, head, shoulder, shoulder2, elbow, elbow2 };
}

const isUp = (f: Fighter): boolean => !['surrender', 'finished', 'dead', 'out', 'down'].includes(f.state);

export const showsWeapon = (f: Fighter): boolean => !['surrender', 'finished', 'dead', 'out', 'drink'].includes(f.state);

/** Destello en la punta que avisa del golpe. `len`: lo que mide el arma desde la mano. */
export function drawTell(ctx: CanvasRenderingContext2D, len: number, tell: number, color: string, time: number): void {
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

export function drawFigure(ctx: CanvasRenderingContext2D, f: Fighter, s: FigureState): void {
  const own = s.veteran && f.kind === 'hero' ? VETERAN : LOOKS[f.kind];
  // A los tuyos les da la misma luz cálida que a ti.
  const look = f.ally ? { ...own, rim: '#f2a862' } : own;
  const { pose } = s;
  const j = joints(pose);
  const { bulk } = look;
  const rx = f.facing === 1 ? 1.8 : -1.8;

  ctx.save();
  ctx.translate(0, -pose.lift);
  ctx.rotate(pose.rot);

  // Cada pieza se pinta dos veces: filo de luz desplazado y encima el volumen.
  const part = (path: Path2D, fill: string, rim = look.rim): void => {
    ctx.save();
    ctx.translate(rx, -1.8);
    ctx.fillStyle = rim;
    ctx.fill(path);
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (s.flash > 0) {
      ctx.fillStyle = `rgba(255,236,210,${s.flash * 0.85})`;
      ctx.fill(path);
    }
  };

  const foot1 = { x: pose.f1x, y: -pose.f1y - 5 };
  const foot2 = { x: pose.f2x, y: -pose.f2y - 5 };
  const leg = (foot: Pt, front: boolean): void => {
    const h = { x: j.hip.x + (front ? 4 : -4), y: j.hip.y };
    const k = knee(h, foot, 42);
    const boot = f.kind === 'hero' ? '#2a1913' : look.cloth;
    part(limb(h, 13 * bulk, k, 9 * bulk), f.kind === 'hero' ? look.skin : look.cloth);
    part(limb(k, 9 * bulk, foot, 6 * bulk), boot);
    part(limb({ x: foot.x - 2, y: foot.y }, 5.5, { x: foot.x + 12, y: foot.y + 1 }, 4), boot);
  };
  const arm = (elbow: Pt, hand: Pt): void => {
    part(limb(j.shoulder, 11 * bulk, elbow, 7.5 * bulk), look.skin);
    part(limb(elbow, 7.5 * bulk, hand, 5.5 * bulk), f.kind === 'hero' ? look.skin : look.cloth);
    // Brazalete.
    const m = { x: elbow.x + (hand.x - elbow.x) * 0.45, y: elbow.y + (hand.y - elbow.y) * 0.45 };
    part(limb(m, 7 * bulk, { x: elbow.x + (hand.x - elbow.x) * 0.8, y: elbow.y + (hand.y - elbow.y) * 0.8 }, 6.2 * bulk), look.accent);
  };

  // Capa.
  if (look.cape) {
    const [long, dye] = look.cape;
    const wave = Math.sin(s.time * 3.4 + f.id) * 5;
    const cape = new Path2D();
    cape.moveTo(j.chest.x + 8, j.chest.y - 4);
    cape.quadraticCurveTo(j.chest.x - 30 - s.sway, j.chest.y + long * 0.35, j.chest.x - 22 - s.sway * 2 + wave, j.chest.y + long);
    cape.lineTo(j.chest.x - 4 - s.sway + wave * 0.5, j.chest.y + long - 8);
    cape.quadraticCurveTo(j.hip.x - 4, j.hip.y - 10, j.chest.x + 6, j.chest.y + 12);
    cape.closePath();
    part(cape, dye);
  }
  if (look.head === 'hair' || look.head === 'mane') {
    // Melena al viento.
    const wave = Math.sin(s.time * 4) * 4;
    const hair = new Path2D();
    hair.moveTo(j.head.x + 6, j.head.y - 13);
    hair.quadraticCurveTo(j.head.x - 22, j.head.y - 12, j.head.x - 24 - s.sway * 1.6, j.head.y + 16 + wave);
    hair.quadraticCurveTo(j.head.x - 24 - s.sway, j.head.y + 26, j.head.x - 12 - s.sway, j.head.y + 34 + wave);
    hair.quadraticCurveTo(j.head.x - 6, j.head.y + 14, j.head.x + 4, j.head.y + 8);
    hair.closePath();
    part(hair, look.hair ?? '#120b0b', '#a35c30');
  }

  const twoHands = f.kind === 'captain' || f.kind === 'general' || s.weapon === 'greatsword' || (f.kind === 'hero' && f.attack === 'heavy');
  const hand2 = twoHands && f.state === 'attack' ? { x: j.hand.x - j.tipDir.x * 9, y: j.hand.y - j.tipDir.y * 9 } : j.hand2;
  const elbow2 = hand2 === j.hand2 ? j.elbow2 : { x: (j.shoulder.x + hand2.x) / 2 - 4, y: (j.shoulder.y + hand2.y) / 2 + 12 };
  arm(elbow2, hand2);
  if (f.kind === 'warlord' && isUp(f)) {
    // La segunda hacha.
    ctx.save();
    ctx.translate(hand2.x, hand2.y); ctx.rotate(-0.9 + (f.state === 'attack' ? 0.5 : 0));
    ctx.fillStyle = '#5b412f'; ctx.fillRect(-12, -2.4, 66, 4.6);
    ctx.fillStyle = look.metal; ctx.beginPath(); ctx.moveTo(34, -3); ctx.quadraticCurveTo(34, -16, 26, -22); ctx.quadraticCurveTo(50, -28, 64, -14); ctx.quadraticCurveTo(52, -12, 51, -3); ctx.fill();
    ctx.restore();
  }
  leg(foot2, false);

  // Torso.
  const a = Math.PI - pose.lean;
  const nx = Math.sin(a + Math.PI / 2);
  const ny = Math.cos(a + Math.PI / 2);
  const wide = 21 * bulk;
  const waist = 12.5 * bulk;
  const mid = { x: (j.hip.x + j.chest.x) / 2, y: (j.hip.y + j.chest.y) / 2 };
  const torso = new Path2D();
  torso.moveTo(j.hip.x + nx * waist, j.hip.y + ny * waist + 6);
  torso.quadraticCurveTo(mid.x + nx * waist * 0.95, mid.y + ny * waist, j.chest.x + nx * wide, j.chest.y + ny * wide + 4);
  torso.quadraticCurveTo(j.chest.x + nx * wide * 0.8, j.chest.y + ny * wide - 12, j.chest.x, j.chest.y - 12);
  torso.quadraticCurveTo(j.chest.x - nx * wide * 0.8, j.chest.y - ny * wide - 12, j.chest.x - nx * wide, j.chest.y - ny * wide + 4);
  torso.quadraticCurveTo(mid.x - nx * waist * 0.95, mid.y - ny * waist, j.hip.x - nx * waist, j.hip.y - ny * waist + 6);
  torso.closePath();
  part(torso, f.kind === 'hero' ? look.skin : look.cloth);
  if (f.kind === 'hero') {
    // Correa y sombra del pecho.
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1c100c';
    ctx.beginPath();
    ctx.moveTo(j.chest.x - nx * 14, j.chest.y - 8);
    ctx.lineTo(j.hip.x + nx * 9, j.hip.y - 6);
    ctx.stroke();
  } else if (look.plate) {
    const plate = limb({ x: j.chest.x + 2, y: j.chest.y + 4 }, 15 * bulk, { x: mid.x + 2, y: mid.y }, 12 * bulk);
    part(plate, look.plate, look.metal);
  } else if (f.kind === 'undead') {
    // Costillas.
    ctx.strokeStyle = 'rgba(12,10,8,.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const t = 0.12 + i * 0.2;
      const cx = j.chest.x + (j.hip.x - j.chest.x) * t;
      const cy = j.chest.y + (j.hip.y - j.chest.y) * t;
      ctx.beginPath(); ctx.moveTo(cx - nx * 9, cy - ny * 9 + 2); ctx.lineTo(cx + nx * 11, cy + ny * 11); ctx.stroke();
    }
  }
  leg(foot1, true);

  // Faldellín.
  if (!look.wild) {
  const kilt = new Path2D();
  const hem = look.robe ? Math.min(66, -j.hip.y - 8) : f.kind === 'captain' ? 34 : 24;
  const flare = look.robe ? 9 : 0;
  kilt.moveTo(j.hip.x - 15 * bulk, j.hip.y - 5);
  kilt.lineTo(j.hip.x + 15 * bulk, j.hip.y - 5);
  kilt.lineTo(j.hip.x + 19 * bulk + flare + pose.f1x * (look.robe ? 0.55 : 0.12), j.hip.y + hem);
  for (let i = 1; i < 5; i++) kilt.lineTo(j.hip.x + (19 - i * 9.5) * bulk + (look.robe ? (i < 3 ? pose.f1x : pose.f2x) * 0.5 - (i > 2 ? flare : 0) : 0), j.hip.y + hem + (i % 2 ? 7 : -2));
  kilt.closePath();
  part(kilt, f.kind === 'hero' ? '#2b1a13' : look.robe ? look.cloth : look.accent, f.kind === 'hero' ? '#b06a3a' : look.rim);
  ctx.fillStyle = look.metal;
  ctx.fillRect(j.hip.x - 14 * bulk, j.hip.y - 7, 28 * bulk, 3);
  }

  // Cabeza.
  const h = j.head;
  part(limb(j.chest, 8 * bulk, { x: h.x, y: h.y + 6 }, 6.5), look.skin);
  const face = new Path2D();
  face.ellipse(h.x + 1, h.y, 9.5, 12, pose.lean * 0.5, 0, Math.PI * 2);
  face.moveTo(h.x + 9, h.y);
  face.lineTo(h.x + 13, h.y + 3);
  face.lineTo(h.x + 9, h.y + 9);
  part(face, look.skin);
  if (look.beard) {
    const beard = new Path2D();
    beard.moveTo(h.x - 5, h.y + 1); beard.quadraticCurveTo(h.x + 2, h.y + 8, h.x + 12, h.y + 4);
    beard.quadraticCurveTo(h.x + 14, h.y + 15, h.x + 6, h.y + (f.kind === 'hero' ? 19 : 27)); beard.quadraticCurveTo(h.x - 5, h.y + 15, h.x - 5, h.y + 1);
    part(beard, look.hair ?? '#120b0b', '#a35c30');
  }
  if (look.head === 'hair' || look.head === 'mane') {
    const top = new Path2D();
    top.moveTo(h.x + 10, h.y - 5);
    top.quadraticCurveTo(h.x + 5, h.y - 17, h.x - 8, h.y - 12);
    top.quadraticCurveTo(h.x - 16, h.y, h.x - 9, h.y + 11);
    top.quadraticCurveTo(h.x - 3, h.y - 3, h.x + 10, h.y - 5);
    part(top, look.hair ?? '#120b0b', '#c4773f');
    // Ojos azules, de cimmerio.
    ctx.fillStyle = '#7fb4e6'; ctx.fillRect(h.x + 5, h.y - 2.6, 3.6, 2.2);
  } else if (look.head === 'hood' || look.head === 'patch') {
    const hood = new Path2D();
    hood.moveTo(h.x + 11, h.y - 8);
    hood.quadraticCurveTo(h.x - 4, h.y - 24, h.x - 16, h.y - 2);
    hood.quadraticCurveTo(h.x - 18, h.y + 14, h.x - 8, h.y + 17);
    hood.quadraticCurveTo(h.x + 2, h.y + 4, h.x + 11, h.y - 8);
    part(hood, look.accent);
    if (look.head === 'patch') {
      ctx.fillStyle = '#0b0708';
      ctx.fillRect(h.x + 3, h.y - 5, 8, 6);
      ctx.strokeStyle = '#0b0708';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(h.x + 11, h.y - 6); ctx.lineTo(h.x - 10, h.y + 3); ctx.stroke();
    }
    if (look.robe) { ctx.fillStyle = '#b4e08c'; ctx.fillRect(h.x + 5, h.y - 3, 4, 2.4); }
  } else if (look.head === 'skull') {
    ctx.fillStyle = '#100c0a';
    ctx.beginPath(); ctx.arc(h.x + 5, h.y - 1, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#a8f07c';
    ctx.beginPath(); ctx.arc(h.x + 5.6, h.y - 1, 1.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#100c0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(h.x + 2, h.y + 8); ctx.lineTo(h.x + 11, h.y + 7); ctx.stroke();
  } else if (look.head === 'serpent') {
    // Máscara de cobra: la capucha abierta y el hocico hacia delante.
    const hood = new Path2D();
    hood.moveTo(h.x + 19, h.y - 9);
    hood.quadraticCurveTo(h.x + 8, h.y - 22, h.x - 6, h.y - 30);
    hood.quadraticCurveTo(h.x - 30, h.y - 14, h.x - 20, h.y + 16);
    hood.quadraticCurveTo(h.x - 8, h.y + 24, h.x + 3, h.y + 16);
    hood.quadraticCurveTo(h.x + 4, h.y - 2, h.x + 19, h.y - 9);
    part(hood, '#2f4a2c', look.metal);
    ctx.fillStyle = '#f0d060';
    ctx.beginPath(); ctx.ellipse(h.x + 5, h.y - 13, 3.4, 1.9, 0.4, 0, 7); ctx.fill();
  } else if (look.head === 'crown') {
    const crown = new Path2D();
    crown.moveTo(h.x + 12, h.y - 4);
    for (const [x, y] of [[15, -24], [6, -13], [2, -36], [-5, -15], [-15, -30], [-13, 0]] as const) crown.lineTo(h.x + x, h.y + y);
    crown.quadraticCurveTo(h.x - 16, h.y + 18, h.x - 7, h.y + 22);
    crown.quadraticCurveTo(h.x - 6, h.y + 2, h.x + 12, h.y - 4);
    part(crown, '#20252a', look.metal);
    ctx.fillStyle = '#d4ffb4';
    ctx.beginPath(); ctx.ellipse(h.x + 6, h.y + 1, 3, 1.7, 0.3, 0, 7); ctx.fill();
  } else if (look.head === 'wolf') {
    // Piel de lobo sobre la coronilla: la cara queda al aire y el hocico hace de visera.
    const pelt = new Path2D();
    pelt.moveTo(h.x + 19, h.y - 14); pelt.quadraticCurveTo(h.x + 10, h.y - 21, h.x + 3, h.y - 20);
    pelt.lineTo(h.x - 1, h.y - 29); pelt.lineTo(h.x - 6, h.y - 19); pelt.lineTo(h.x - 13, h.y - 25); pelt.lineTo(h.x - 14, h.y - 10);
    pelt.quadraticCurveTo(h.x - 25, h.y + 12, h.x - 18, h.y + 26); pelt.quadraticCurveTo(h.x - 9, h.y + 18, h.x - 8, h.y - 1); pelt.quadraticCurveTo(h.x, h.y - 9, h.x + 17, h.y - 9);
    part(pelt, look.hair!, look.metal);
    ctx.fillStyle = '#0c0b0e'; ctx.beginPath(); ctx.arc(h.x + 6, h.y - 16, 1.5, 0, 7); ctx.fill();
    // Pintura de guerra sobre los ojos.
    ctx.fillStyle = '#16120f'; ctx.fillRect(h.x - 5, h.y - 5, 15, 5);
    ctx.fillStyle = '#efe0c0'; ctx.fillRect(h.x + 5, h.y - 3.6, 3.6, 2);
  } else if (look.head === 'ape') {
    const skull = new Path2D();
    skull.moveTo(h.x + 14, h.y - 8); skull.quadraticCurveTo(h.x + 4, h.y - 30, h.x - 14, h.y - 14); skull.quadraticCurveTo(h.x - 26, h.y + 8, h.x - 12, h.y + 20);
    skull.lineTo(h.x + 4, h.y + 14); skull.closePath();
    part(skull, look.cloth, look.rim);
    const muzzle = new Path2D();
    muzzle.ellipse(h.x + 12, h.y + 7, 12, 10, 0.2, 0, 7);
    part(muzzle, '#4a4644', look.rim);
    ctx.fillStyle = '#0b090a'; ctx.beginPath(); ctx.arc(h.x + 9, h.y - 4, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb04a'; ctx.beginPath(); ctx.arc(h.x + 10, h.y - 4, 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b090a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(h.x + 6, h.y + 12); ctx.lineTo(h.x + 22, h.y + 9); ctx.stroke();
    if (f.state === 'attack') { ctx.fillStyle = '#e8dcc0'; for (const x of [10, 18]) { ctx.beginPath(); ctx.moveTo(h.x + x - 2, h.y + 11); ctx.lineTo(h.x + x, h.y + 17); ctx.lineTo(h.x + x + 2, h.y + 10); ctx.fill(); } }
  } else if (look.head === 'jaw') {
    // Yelmo negro con mandíbula de lobo.
    const iron = new Path2D();
    iron.moveTo(h.x + 14, h.y + 2); iron.lineTo(h.x + 20, h.y - 12); iron.lineTo(h.x + 6, h.y - 18); iron.lineTo(h.x + 4, h.y - 38); iron.lineTo(h.x - 5, h.y - 20);
    iron.lineTo(h.x - 14, h.y - 34); iron.lineTo(h.x - 15, h.y - 4); iron.lineTo(h.x - 13, h.y + 17); iron.lineTo(h.x + 2, h.y + 15); iron.closePath();
    part(iron, '#25232a', look.metal);
    ctx.fillStyle = '#ff7a3a'; ctx.beginPath(); ctx.ellipse(h.x + 7, h.y - 4, 4, 1.8, 0.15, 0, 7); ctx.fill();
    ctx.fillStyle = look.metal; for (const x of [6, 11, 16]) { ctx.beginPath(); ctx.moveTo(h.x + x - 2, h.y - 11); ctx.lineTo(h.x + x, h.y - 5); ctx.lineTo(h.x + x + 2, h.y - 11); ctx.fill(); }
  } else if (look.head === 'horns') {
    const horn = new Path2D();
    horn.moveTo(h.x - 12, h.y - 2); horn.quadraticCurveTo(h.x, h.y - 20, h.x + 12, h.y - 2); horn.closePath();
    horn.moveTo(h.x + 8, h.y - 9); horn.quadraticCurveTo(h.x + 22, h.y - 12, h.x + 22, h.y - 28); horn.quadraticCurveTo(h.x + 14, h.y - 18, h.x + 4, h.y - 14);
    horn.moveTo(h.x - 8, h.y - 9); horn.quadraticCurveTo(h.x - 22, h.y - 12, h.x - 22, h.y - 28); horn.quadraticCurveTo(h.x - 14, h.y - 18, h.x - 4, h.y - 14);
    part(horn, '#33302f', look.metal);
  } else {
    const helm = new Path2D();
    helm.moveTo(h.x + 12, h.y - 1);
    helm.quadraticCurveTo(h.x + 9, h.y - 15, h.x, h.y - 24);
    helm.quadraticCurveTo(h.x - 13, h.y - 14, h.x - 13, h.y + 9);
    helm.lineTo(h.x - 5, h.y + 9);
    helm.lineTo(h.x - 4, h.y - 1);
    helm.closePath();
    part(helm, look.head === 'crest' ? '#54452f' : f.kind === 'hunter' ? '#4a3a30' : '#3a4048', look.metal);
    if (look.head === 'crest') {
      const crest = new Path2D();
      crest.moveTo(h.x + 12, h.y - 24);
      crest.quadraticCurveTo(h.x - 4, h.y - 44, h.x - 26, h.y - 14 + Math.sin(s.time * 4) * 2);
      crest.quadraticCurveTo(h.x - 26, h.y + 4, h.x - 18, h.y + 12);
      crest.quadraticCurveTo(h.x - 18, h.y - 14, h.x + 2, h.y - 20);
      crest.closePath();
      part(crest, look.accent, '#e0704e');
    }
  }

  // Arma.
  if (showsWeapon(f)) {
    ctx.save();
    ctx.translate(j.hand.x, j.hand.y);
    ctx.rotate(Math.atan2(j.tipDir.y, j.tipDir.x));
    const arm = s.weapon ?? look.weapon;
    const len = WEAPON_LENGTH[arm];
    const blade = new Path2D();
    if (arm === 'club') {
      blade.rect(-14, -3.5, len, 7);
      blade.moveTo(len - 30, -12); blade.lineTo(len - 6, -17); blade.lineTo(len + 6, -7); blade.lineTo(len + 6, 7); blade.lineTo(len - 6, 17); blade.lineTo(len - 30, 12); blade.closePath();
    } else if (arm === 'axe') {
      // La hoja va por delante, del lado hacia el que cae el golpe.
      blade.moveTo(len - 24, 3); blade.quadraticCurveTo(len - 24, 17, len - 32, 24);
      blade.quadraticCurveTo(len - 8, 31, len + 7, 16); blade.quadraticCurveTo(len - 5, 13, len - 7, 3); blade.closePath();
      blade.moveTo(len - 23, -3); blade.lineTo(len - 17, -13); blade.lineTo(len - 9, -3); blade.closePath();
    } else if (arm === 'mace') {
      blade.arc(len - 10, 0, 11, 0, 7);
      for (let i = 0; i < 6; i++) { const q = i * 1.047; blade.moveTo(len - 10 + Math.cos(q) * 8, Math.sin(q) * 8); blade.lineTo(len - 10 + Math.cos(q + 0.25) * 18, Math.sin(q + 0.25) * 18); blade.lineTo(len - 10 + Math.cos(q + 0.6) * 9, Math.sin(q + 0.6) * 9); blade.closePath(); }
    } else if (arm === 'torch') {
      blade.rect(len - 14, -5, 14, 10);
    } else if (arm === 'spear') {
      blade.moveTo(len - 26, 0); blade.lineTo(len - 18, -7); blade.lineTo(len, 0); blade.lineTo(len - 18, 7); blade.closePath();
    } else if (arm === 'bow') {
      blade.moveTo(-4, -46); blade.quadraticCurveTo(26, -22, 10, 0); blade.quadraticCurveTo(26, 22, -4, 46);
      blade.quadraticCurveTo(18, 22, 4, 0); blade.quadraticCurveTo(18, -22, -4, -46); blade.closePath();
    } else if (arm === 'staff') {
      blade.arc(len, 0, 9, 0.6, 5.6); blade.arc(len, 0, 4.5, 5.6, 0.6, true); blade.closePath();
    } else if (arm === 'claw') {
      for (const o of [-5, 0, 5]) { blade.moveTo(0, o - 1.6); blade.lineTo(13, o * 1.5); blade.lineTo(0, o + 1.6); blade.closePath(); }
    } else {
      const wd = arm === 'greatsword' ? 6.5 : arm === 'dagger' ? 4 : 5;
      blade.moveTo(6, -wd * 0.8); blade.lineTo(len * 0.8, -wd); blade.lineTo(len, 0); blade.lineTo(len * 0.8, wd); blade.lineTo(6, wd * 0.8); blade.closePath();
    }
    if (arm === 'axe' || arm === 'spear' || arm === 'staff' || arm === 'mace' || arm === 'torch') {
      const back = arm === 'spear' || arm === 'staff' ? -46 : -20;
      ctx.fillStyle = '#0e0b0e';
      ctx.fillRect(back, -1, len - back - 6, 5);
      ctx.fillStyle = '#5b412f';
      ctx.fillRect(back, -2.4, len - back - 6, 4.4);
    }
    if (arm === 'bow') {
      // La cuerda se tensa con la otra mano mientras apunta.
      const drawn = f.state === 'attack' && f.t < ATTACKS.shoot.windup;
      const pull = drawn ? -Math.min(24, f.t * 0.7) : -4;
      ctx.strokeStyle = '#cfc4a4';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-4, -46); ctx.lineTo(pull, 0); ctx.lineTo(-4, 46); ctx.stroke();
      if (drawn) { ctx.fillStyle = '#d9c9a0'; ctx.fillRect(pull, -1.2, 46, 2.4); }
    }
    ctx.fillStyle = '#0e0b0e';
    ctx.save(); ctx.translate(0, 2.4); ctx.fill(blade); ctx.restore();
    ctx.fillStyle = arm === 'club' ? '#3b2d25' : arm === 'bow' ? '#6b4a30' : look.metal;
    ctx.fill(blade);
    if (arm === 'sword' || arm === 'greatsword' || arm === 'dagger') {
      ctx.fillStyle = 'rgba(40,30,28,.55)';
      ctx.fillRect(8, 0, len * 0.72, arm === 'greatsword' ? 6 : 4.4);
      ctx.fillStyle = look.accent;
      ctx.fillRect(2, arm === 'dagger' ? -7 : -11, 5, arm === 'dagger' ? 14 : 22);
      ctx.fillRect(-13, -2.6, 15, 5.2);
    }
    if (arm === 'torch') {
      for (const [r, col] of [[19, 'rgba(255,120,40,.35)'], [11, '#f08a36'], [6, '#ffe2a0']] as const) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(len + Math.sin(s.time * 13) * 2, 0, r * (1 + 0.12 * Math.sin(s.time * 21)), r * 0.8, 0, 0, 7); ctx.fill(); }
    }
    const glow = f.kind === 'sorcerer' || f.kind === 'priest';
    if (glow) {
      const pulse = 0.5 + 0.2 * Math.sin(s.time * 5);
      const g = ctx.createRadialGradient(len, 0, 1, len, 0, 26);
      g.addColorStop(0, `rgba(196,255,150,${pulse})`);
      g.addColorStop(1, 'rgba(120,210,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(len - 26, -26, 52, 52);
    }
    if (s.tell > 0) {
      const col = s.danger ? '255,74,40' : glow ? '176,255,120' : '255,232,190';
      ctx.fillStyle = `rgba(${col},${0.75 * s.tell})`;
      ctx.fill(blade);
      drawTell(ctx, len, s.tell, col, s.time);
    }
    ctx.restore();
  }
  arm(j.elbow, j.hand);
  if (f.state === 'drink') {
    // El odre, por encima de la mano.
    const skin = new Path2D();
    skin.ellipse(j.hand.x + 4, j.hand.y - 4, 8, 13, 0.9, 0, Math.PI * 2);
    part(skin, '#5a2c1c', '#e0a060');
  }

  if (s.shield && isUp(f) && f.state !== 'drink') {
    // Rodela del héroe: delante al bloquear o embestir; si no, al costado.
    const up = f.state === 'block' || f.attack === 'bash';
    const at2 = up ? { x: j.chest.x + 32 + (f.attack === 'bash' ? 12 : 0), y: j.chest.y + 16 } : hand2;
    const disc = new Path2D();
    disc.ellipse(at2.x, at2.y, up ? 15 : 20, 27, 0.08, 0, 7);
    part(disc, '#4a2a1a', '#e0a060');
    ctx.strokeStyle = '#b98b52'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(at2.x, at2.y, up ? 11.5 : 16, 22.5, 0.08, 0, 7); ctx.stroke();
    ctx.fillStyle = '#d3b078'; ctx.beginPath(); ctx.arc(at2.x + 2, at2.y, 6, 0, 7); ctx.fill();
  }

  // Escudo enemigo: por delante de todo, y se astilla según aguanta.
  if (look.shield && f.shield > 0) {
    const [dye, big] = look.shield;
    const cover = f.state === 'attack' ? hand2 : { x: j.chest.x + 30, y: j.chest.y + 26 };
    const sh = new Path2D();
    sh.ellipse(cover.x, cover.y, 19 * big, 43 * big, 0.06, 0, Math.PI * 2);
    part(sh, dye, look.metal);
    ctx.strokeStyle = '#8d8274';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cover.x, cover.y, 15 * big, 37 * big, 0.06, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#a4977f';
    ctx.beginPath();
    ctx.arc(cover.x + 3, cover.y, 7, 0, 7);
    ctx.fill();
    if (f.shield < KINDS[f.kind].shield * 0.7) {
      ctx.strokeStyle = '#0c0808';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cover.x - 8, cover.y - 38); ctx.lineTo(cover.x + 5, cover.y - 14); ctx.lineTo(cover.x - 7, cover.y + 6); ctx.lineTo(cover.x + 6, cover.y + 32);
      ctx.moveTo(cover.x + 5, cover.y - 14); ctx.lineTo(cover.x + 16, cover.y - 20);
      ctx.stroke();
    }
  }
  ctx.restore();
}
