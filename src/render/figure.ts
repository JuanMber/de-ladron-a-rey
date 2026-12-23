import { KINDS } from '../sim/tuning';
import type { Fighter, Kind } from '../sim/types';
import type { Pose } from './pose';

interface Look {
  skin: string; cloth: string; metal: string;
  rim: string; accent: string;
  weapon: 'sword' | 'spear' | 'dagger' | 'club' | 'greatsword';
}

/** El héroe recibe la luz cálida del horizonte; la guardia, la fría de la tormenta. */
const LOOKS: Record<Kind, Look> = {
  hero:    { skin: '#4a2a1c', cloth: '#1f1310', metal: '#c9b28e', rim: '#f0a05a', accent: '#7a3a1e', weapon: 'sword' },
  guard:   { skin: '#20232b', cloth: '#2c2a31', metal: '#8a939c', rim: '#97a9b8', accent: '#4e2420', weapon: 'sword' },
  bandit:  { skin: '#231d20', cloth: '#31281f', metal: '#a49a86', rim: '#b3a180', accent: '#574527', weapon: 'dagger' },
  brute:   { skin: '#2b2226', cloth: '#1d1a20', metal: '#7d7f86', rim: '#a7a3a4', accent: '#5a4434', weapon: 'club' },
  captain: { skin: '#1c1c24', cloth: '#2b2226', metal: '#b9a274', rim: '#d0b98c', accent: '#8f211c', weapon: 'greatsword' },
};

interface Pt { x: number; y: number }
const at = (o: Pt, a: number, len: number): Pt => ({ x: o.x + Math.sin(a) * len, y: o.y + Math.cos(a) * len });

/** Cápsula de grosor variable entre dos puntos. */
function limb(a: Pt, ra: number, b: Pt, rb: number): Path2D {
  const path = new Path2D();
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  path.arc(a.x, a.y, ra, ang + Math.PI / 2, ang - Math.PI / 2);
  path.arc(b.x, b.y, rb, ang - Math.PI / 2, ang + Math.PI / 2);
  path.closePath();
  return path;
}

/** Rodilla por cinemática inversa: el pie se queda plantado y la cadera se mueve. */
function knee(hip: Pt, foot: Pt, len: number): Pt {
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
  /** Inclinación de la melena y la capa por el movimiento. */
  sway: number;
}

export const WEAPON_LENGTH: Record<Look['weapon'], number> = { sword: 78, spear: 120, dagger: 34, club: 74, greatsword: 98 };
export const weaponLength = (k: Kind): number => WEAPON_LENGTH[LOOKS[k].weapon];

/** Posiciones clave en coordenadas locales (y hacia abajo, sin orientar). */
export function joints(pose: Pose): { hand: Pt; hand2: Pt; tipDir: Pt; hip: Pt; chest: Pt; head: Pt; shoulder: Pt; elbow: Pt; elbow2: Pt } {
  const hip = { x: pose.hx, y: -pose.hip };
  const up = Math.PI - pose.lean;
  const chest = at(hip, up, 48);
  const shoulder = at(chest, up, 2);
  const elbow = at(shoulder, pose.s1, 29);
  const hand = at(elbow, pose.e1, 27);
  const elbow2 = at(shoulder, pose.s2, 29);
  const hand2 = at(elbow2, pose.e2, 27);
  const head = at(chest, Math.PI - pose.lean - pose.head, 27);
  return { hand, hand2, tipDir: { x: Math.sin(pose.w), y: Math.cos(pose.w) }, hip, chest, head, shoulder, elbow, elbow2 };
}

export function drawFigure(ctx: CanvasRenderingContext2D, f: Fighter, s: FigureState): void {
  const look = LOOKS[f.kind];
  const { pose } = s;
  const j = joints(pose);
  const bulk = f.kind === 'brute' ? 1.28 : f.kind === 'captain' ? 1.1 : f.kind === 'bandit' ? 0.86 : f.kind === 'hero' ? 1.08 : 1;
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
  if (f.kind === 'captain' || f.kind === 'guard' || f.kind === 'bandit') {
    const long = f.kind === 'captain' ? 96 : f.kind === 'guard' ? 58 : 44;
    const wave = Math.sin(s.time * 3.4 + f.id) * 5;
    const cape = new Path2D();
    cape.moveTo(j.chest.x + 8, j.chest.y - 4);
    cape.quadraticCurveTo(j.chest.x - 30 - s.sway, j.chest.y + long * 0.35, j.chest.x - 22 - s.sway * 2 + wave, j.chest.y + long);
    cape.lineTo(j.chest.x - 4 - s.sway + wave * 0.5, j.chest.y + long - 8);
    cape.quadraticCurveTo(j.hip.x - 4, j.hip.y - 10, j.chest.x + 6, j.chest.y + 12);
    cape.closePath();
    part(cape, f.kind === 'captain' ? '#54130f' : look.accent);
  }
  if (f.kind === 'hero') {
    // Melena al viento.
    const wave = Math.sin(s.time * 4) * 4;
    const hair = new Path2D();
    hair.moveTo(j.head.x + 6, j.head.y - 13);
    hair.quadraticCurveTo(j.head.x - 22, j.head.y - 12, j.head.x - 24 - s.sway * 1.6, j.head.y + 16 + wave);
    hair.quadraticCurveTo(j.head.x - 24 - s.sway, j.head.y + 26, j.head.x - 12 - s.sway, j.head.y + 34 + wave);
    hair.quadraticCurveTo(j.head.x - 6, j.head.y + 14, j.head.x + 4, j.head.y + 8);
    hair.closePath();
    part(hair, '#120b0b', '#a35c30');
  }

  const twoHands = f.kind === 'captain' || (f.kind === 'hero' && f.attack === 'heavy');
  const hand2 = twoHands && f.state === 'attack' ? { x: j.hand.x - j.tipDir.x * 9, y: j.hand.y - j.tipDir.y * 9 } : j.hand2;
  const elbow2 = hand2 === j.hand2 ? j.elbow2 : { x: (j.shoulder.x + hand2.x) / 2 - 4, y: (j.shoulder.y + hand2.y) / 2 + 12 };
  arm(elbow2, hand2);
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
  } else if (f.kind !== 'bandit') {
    const plate = limb({ x: j.chest.x + 2, y: j.chest.y + 4 }, 15 * bulk, { x: mid.x + 2, y: mid.y }, 12 * bulk);
    part(plate, f.kind === 'captain' ? '#3a2f26' : '#2d3138', look.metal);
  }
  leg(foot1, true);

  // Faldellín.
  const kilt = new Path2D();
  const hem = f.kind === 'captain' ? 34 : 24;
  kilt.moveTo(j.hip.x - 15 * bulk, j.hip.y - 5);
  kilt.lineTo(j.hip.x + 15 * bulk, j.hip.y - 5);
  kilt.lineTo(j.hip.x + 19 * bulk + pose.f1x * 0.12, j.hip.y + hem);
  for (let i = 1; i < 5; i++) kilt.lineTo(j.hip.x + (19 - i * 9.5) * bulk, j.hip.y + hem + (i % 2 ? 7 : -2));
  kilt.closePath();
  part(kilt, f.kind === 'hero' ? '#2b1a13' : look.accent, f.kind === 'hero' ? '#b06a3a' : look.rim);
  ctx.fillStyle = look.metal;
  ctx.fillRect(j.hip.x - 14 * bulk, j.hip.y - 7, 28 * bulk, 3);

  // Cabeza.
  const h = j.head;
  part(limb(j.chest, 8 * bulk, { x: h.x, y: h.y + 6 }, 6.5), look.skin);
  const face = new Path2D();
  face.ellipse(h.x + 1, h.y, 9.5, 12, pose.lean * 0.5, 0, Math.PI * 2);
  face.moveTo(h.x + 9, h.y);
  face.lineTo(h.x + 13, h.y + 3);
  face.lineTo(h.x + 9, h.y + 9);
  part(face, look.skin);
  if (f.kind === 'hero') {
    const top = new Path2D();
    top.moveTo(h.x + 10, h.y - 5);
    top.quadraticCurveTo(h.x + 5, h.y - 17, h.x - 8, h.y - 12);
    top.quadraticCurveTo(h.x - 16, h.y, h.x - 9, h.y + 11);
    top.quadraticCurveTo(h.x - 3, h.y - 3, h.x + 10, h.y - 5);
    part(top, '#120b0b', '#c4773f');
  } else if (f.kind === 'bandit') {
    const hood = new Path2D();
    hood.moveTo(h.x + 11, h.y - 8);
    hood.quadraticCurveTo(h.x - 4, h.y - 24, h.x - 16, h.y - 2);
    hood.quadraticCurveTo(h.x - 18, h.y + 14, h.x - 8, h.y + 17);
    hood.quadraticCurveTo(h.x + 2, h.y + 4, h.x + 11, h.y - 8);
    part(hood, look.accent);
  } else if (f.kind === 'brute') {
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
    part(helm, f.kind === 'captain' ? '#54452f' : '#3a4048', look.metal);
    if (f.kind === 'captain') {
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
  if (f.state !== 'surrender' && f.state !== 'finished' && f.state !== 'dead') {
    ctx.save();
    ctx.translate(j.hand.x, j.hand.y);
    ctx.rotate(Math.atan2(j.tipDir.y, j.tipDir.x));
    const len = WEAPON_LENGTH[look.weapon];
    const blade = new Path2D();
    if (look.weapon === 'club') {
      blade.rect(-14, -3.5, len, 7);
      blade.moveTo(len - 30, -12); blade.lineTo(len - 6, -17); blade.lineTo(len + 6, -7); blade.lineTo(len + 6, 7); blade.lineTo(len - 6, 17); blade.lineTo(len - 30, 12); blade.closePath();
    } else {
      const wd = look.weapon === 'greatsword' ? 6.5 : look.weapon === 'dagger' ? 4 : 5;
      blade.moveTo(6, -wd * 0.8); blade.lineTo(len * 0.8, -wd); blade.lineTo(len, 0); blade.lineTo(len * 0.8, wd); blade.lineTo(6, wd * 0.8); blade.closePath();
    }
    const steel = look.weapon === 'club' ? '#3b2d25' : look.metal;
    ctx.fillStyle = '#0e0b0e';
    ctx.save(); ctx.translate(0, 2.4); ctx.fill(blade); ctx.restore();
    ctx.fillStyle = steel;
    ctx.fill(blade);
    if (look.weapon !== 'club') {
      ctx.fillStyle = 'rgba(40,30,28,.55)';
      ctx.fillRect(8, 0, len * 0.72, look.weapon === 'greatsword' ? 6 : 4.4);
      ctx.fillStyle = look.accent;
      ctx.fillRect(2, -11, 5, 22);
      ctx.fillRect(-13, -2.6, 15, 5.2);
    }
    if (s.tell > 0) {
      const col = s.danger ? '255,74,40' : '255,232,190';
      ctx.fillStyle = `rgba(${col},${0.75 * s.tell})`;
      ctx.fill(blade);
      const r = 7 + 17 * s.tell;
      ctx.translate(len * 0.9, 0);
      ctx.rotate(s.time * 2);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.16 : r; ctx.lineTo(Math.cos((i * Math.PI) / 4) * q, Math.sin((i * Math.PI) / 4) * q); }
      ctx.fill();
    }
    ctx.restore();
  }
  arm(j.elbow, j.hand);

  // Escudo del bruto: por delante de todo, y se astilla según aguanta.
  if (f.kind === 'brute' && f.shield > 0) {
    const cover = f.state === 'attack' ? hand2 : { x: j.chest.x + 30, y: j.chest.y + 26 };
    const sh = new Path2D();
    sh.ellipse(cover.x, cover.y, 19, 43, 0.06, 0, Math.PI * 2);
    part(sh, '#3d2a20', look.metal);
    ctx.strokeStyle = '#8d8274';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cover.x, cover.y, 15, 37, 0.06, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#a4977f';
    ctx.beginPath();
    ctx.arc(cover.x + 3, cover.y, 7, 0, 7);
    ctx.fill();
    if (f.shield < KINDS.brute.shield * 0.7) {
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
