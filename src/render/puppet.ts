import { ATTACKS, KINDS } from '../sim/tuning';
import type { Fighter, Kind } from '../sim/types';
import { art, type SheetName } from './art';
import { drawTell, joints, knee, LOOKS, showsWeapon, WEAPON_LENGTH, type Build, type FigureState, type Pt } from './figure';
import { makeCanvas } from './paint';
import { ARMS, FOOT, LIMBS, RIGS, type Bone, type Plate } from './rigs';

/** Figuras pintadas: piezas recortadas de una lámina y montadas sobre el esqueleto de siempre. */

/** De coordenadas de lámina a las del esqueleto. */
const UNIT = 0.152;
const SHEET = 1024;

interface Sheet { plain: HTMLCanvasElement; far: HTMLCanvasElement; flash: HTMLCanvasElement; danger: HTMLCanvasElement }
type Shade = keyof Sheet;
const sheets = new Map<SheetName, Sheet>();

function sheetOf(name: SheetName): Sheet {
  let s = sheets.get(name);
  if (s) return s;
  const img = art(name);
  const tint = (color: string | null): HTMLCanvasElement => {
    const [c, ctx] = makeCanvas(img.width, img.height);
    ctx.drawImage(img, 0, 0);
    if (color) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = color; ctx.fillRect(0, 0, c.width, c.height); }
    return c;
  };
  s = { plain: tint(null), far: tint('rgba(16,12,18,.5)'), flash: tint('#ffecd2'), danger: tint('#ff4a28') };
  sheets.set(name, s);
  return s;
}

/** Nada, si ese personaje aún no tiene lámina. */
export const buildOf = (k: Kind): Build | undefined => RIGS[k];

/** Prepara las láminas con el decorado, para que nada se atasque en mitad de la pelea. */
export function warmPuppets(): void {
  for (const rig of Object.values(RIGS)) sheetOf(rig.sheet);
  sheetOf('armas');
}

export function drawPuppet(ctx: CanvasRenderingContext2D, f: Fighter, s: FigureState): void {
  const rig = RIGS[f.kind]!;
  const sheet = sheetOf(rig.sheet);
  const { pose } = s;
  const j = joints(pose, rig);
  const unit = UNIT * rig.size;
  const base = ctx.globalAlpha;

  const stamp = (from: Sheet, [x, y, w, h]: readonly [number, number, number, number], shade: Shade): void => {
    const k = from.plain.width / SHEET;
    ctx.drawImage(from[shade], x * k, y * k, w * k, h * k, x, y, w, h);
    if (s.flash > 0) {
      ctx.globalAlpha = base * s.flash * 0.55;
      ctx.drawImage(from.flash, x * k, y * k, w * k, h * k, x, y, w, h);
      ctx.globalAlpha = base;
    }
  };
  /** Estira un hueso entre dos articulaciones sin engordarlo. */
  const bone = (b: Bone, from: Pt, to: Pt, shade: Shade): void => {
    const dx = b.b[0] - b.a[0];
    const dy = b.b[1] - b.a[1];
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    ctx.scale(Math.hypot(to.x - from.x, to.y - from.y) / Math.hypot(dx, dy), unit * rig.girth);
    ctx.rotate(-Math.atan2(dy, dx));
    ctx.translate(-b.a[0], -b.a[1]);
    stamp(sheet, b.box, shade);
    ctx.restore();
  };
  const plate = (p: Plate, at: Pt, angle: number, size: number, shade: Shade = 'plain', wide = 1): void => {
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(angle);
    ctx.scale(size * wide, size);
    ctx.translate(-p.at[0], -p.at[1]);
    stamp(sheet, p.box, shade);
    ctx.restore();
  };

  ctx.save();
  ctx.translate(0, -pose.lift);
  ctx.rotate(pose.rot);

  const both = f.kind === 'captain' || s.weapon === 'greatsword' || (f.kind === 'hero' && f.attack === 'heavy');
  const gripping = both && f.state === 'attack';
  // El arquero tensa la cuerda con la otra mano; al soltar, vuelve de golpe.
  const drawing = f.state === 'attack' && f.attack === 'shoot' && f.t < ATTACKS.shoot.windup;
  const pull = drawing ? Math.min(30, f.t * 0.85) : 0;
  const hand2 = drawing ? { x: j.hand.x - j.tipDir.x * (pull + 5), y: j.hand.y - j.tipDir.y * (pull + 5) } : gripping ? { x: j.hand.x - j.tipDir.x * 9, y: j.hand.y - j.tipDir.y * 9 } : j.hand2;
  const elbow2 = drawing ? { x: hand2.x - 21, y: hand2.y + 5 } : gripping ? { x: (j.shoulder2.x + hand2.x) / 2 - 3, y: (j.shoulder2.y + hand2.y) / 2 + 11 } : j.elbow2;
  const neck = { x: j.hip.x + Math.sin(pose.lean) * 58 * rig.size + 2, y: j.hip.y - Math.cos(pose.lean) * 58 * rig.size };

  if (rig.cape) cape(rig.cape, neck);

  bone(LIMBS.upper, j.shoulder2, elbow2, 'far');
  bone(gripping || drawing ? LIMBS.fist : LIMBS.open, elbow2, hand2, 'far');

  const leg = (fx: number, fy: number, front: boolean): void => {
    const shade = front ? 'plain' : 'far';
    const hip = { x: j.hip.x + (front ? -3 : 5), y: j.hip.y + 2 };
    const ankle = { x: fx, y: -fy - 8.5 * rig.size };
    const k = knee(hip, ankle, 40);
    plate(FOOT, ankle, Math.min(1, fy / 13) * 0.55, unit * Math.min(1.15, rig.girth), shade);
    bone(LIMBS.shin, k, ankle, shade);
    bone(LIMBS.thigh, hip, k, shade);
  };
  leg(pose.f2x, pose.f2y, false);
  leg(pose.f1x, pose.f1y, true);

  plate(rig.hips, j.hip, pose.lean * 0.55 - s.sway * 0.012, unit);
  plate(rig.torso, j.hip, pose.lean, unit, 'plain', 0.92);
  plate(rig.head, neck, pose.lean * 0.8 + pose.head, unit);

  if (showsWeapon(f)) weapon();
  bone(LIMBS.upper, j.shoulder, j.elbow, 'plain');
  bone(LIMBS.fist, j.elbow, j.hand, 'plain');

  if (f.state === 'drink') {
    // El odre, por encima de la mano.
    ctx.fillStyle = '#e0a060';
    ctx.beginPath(); ctx.ellipse(j.hand.x + 5, j.hand.y - 6, 8, 13, 0.9, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a2c1c';
    ctx.beginPath(); ctx.ellipse(j.hand.x + 4, j.hand.y - 4, 8, 13, 0.9, 0, 7); ctx.fill();
  }
  if (rig.shield && f.shield > 0) shield(rig.shield);
  ctx.restore();

  /** La capa se pinta a tiras, cada una un poco más ladeada, para que ondee. */
  function cape(c: Plate & { size: number; flip?: boolean }, at: Pt): void {
    const side = c.flip ? -1 : 1;
    const [x, y, w, h] = c.box;
    const n = 7;
    const size = unit * c.size;
    ctx.save();
    ctx.translate(at.x - 3, at.y + 2);
    ctx.rotate(pose.lean * 0.5 + 0.1);
    ctx.scale(size * side, size);
    let off = 0;
    for (let i = 0; i < n; i++) {
      const top = y + (h * i) / n;
      const shear = side * (-s.sway * 0.06 - 0.05 + Math.sin(s.time * 3.4 - i * 0.7 + f.id) * 0.09) * (i / n + 0.15);
      ctx.save();
      ctx.transform(1, 0, shear, 1, off - c.at[0] - shear * top, -c.at[1]);
      // Un pelo de solape para que no se vean las costuras.
      stamp(sheet, [x, top, w, h / n + (i < n - 1 ? 1.5 : 0)], 'plain');
      ctx.restore();
      off += shear * (h / n);
    }
    ctx.restore();
  }

  function weapon(): void {
    const arm = s.weapon ?? LOOKS[f.kind].weapon;
    if (arm === 'bow') { bow(); return; }
    const w = ARMS[arm as keyof typeof ARMS];
    if (!w) return;
    const len = WEAPON_LENGTH[arm];
    const size = len / (w.tip - w.at[0]);
    const arms = sheetOf('armas');
    ctx.save();
    ctx.translate(j.hand.x, j.hand.y);
    ctx.rotate(Math.atan2(j.tipDir.y, j.tipDir.x));
    ctx.save();
    ctx.scale(size, size);
    ctx.translate(-w.at[0], -w.at[1]);
    stamp(arms, w.box, 'plain');
    if (s.tell > 0) {
      ctx.globalAlpha = base * 0.75 * s.tell;
      stamp(arms, w.box, s.danger ? 'danger' : 'flash');
      ctx.globalAlpha = base;
    }
    ctx.restore();
    if (s.tell > 0) drawTell(ctx, len, s.tell, s.danger ? '255,74,40' : '255,232,190', s.time);
    ctx.restore();
  }

  /** Arco de cuerno y madera, a trazos hasta que tenga su lámina: la cuerda se tensa de verdad. */
  function bow(): void {
    const bend = pull * 0.16;
    const nock = { x: -6 - bend, y: 47 - bend * 0.6 };
    ctx.save();
    ctx.translate(j.hand.x, j.hand.y);
    ctx.rotate(Math.atan2(j.tipDir.y, j.tipDir.x));
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(214,200,166,.85)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(nock.x, -nock.y); ctx.lineTo(drawing ? -pull - 5 : nock.x, 0); ctx.lineTo(nock.x, nock.y); ctx.stroke();
    if (drawing) {
      ctx.strokeStyle = '#8f7347'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(-pull - 5, 0); ctx.lineTo(24, 0); ctx.stroke();
      ctx.fillStyle = '#9a978c'; ctx.beginPath(); ctx.moveTo(31, 0); ctx.lineTo(22, -2.8); ctx.lineTo(22, 2.8); ctx.fill();
      ctx.fillStyle = '#8b897c'; ctx.beginPath(); ctx.moveTo(-pull - 4, 0); ctx.lineTo(-pull, -3); ctx.lineTo(-pull + 8, -2.4); ctx.lineTo(-pull + 8, 2.4); ctx.lineTo(-pull, 3); ctx.fill();
    }
    const wood = new Path2D();
    for (const k of [-1, 1]) {
      wood.moveTo(1, 0);
      wood.bezierCurveTo(4, 12 * k, 13 - bend, 22 * k, 5 - bend, 36 * k);
      wood.quadraticCurveTo(nock.x + 1, (nock.y - 6) * k, nock.x, nock.y * k);
      wood.lineTo(nock.x + 3, (nock.y + 2) * k);
      wood.quadraticCurveTo(nock.x + 6, (nock.y - 5) * k, 9.5 - bend, 37 * k);
      wood.bezierCurveTo(19 - bend, 23 * k, 10, 12 * k, 6, 0);
      wood.closePath();
    }
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#140d0a'; ctx.lineWidth = 2.2; ctx.stroke(wood);
    const g = ctx.createLinearGradient(0, 0, 15, 0);
    g.addColorStop(0, '#2c1b12'); g.addColorStop(0.55, '#5e3f27'); g.addColorStop(1, '#8a6a43');
    ctx.fillStyle = g; ctx.fill(wood);
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(0, -7, 7, 14);
    if (s.tell > 0) {
      ctx.fillStyle = `rgba(255,232,190,${0.6 * s.tell})`;
      ctx.fill(wood);
      drawTell(ctx, 32, s.tell, '255,232,190', s.time);
    }
    ctx.restore();
  }

  function shield(p: Plate): void {
    const at = f.state === 'attack' ? hand2 : { x: j.chest.x + 30, y: j.chest.y + 26 };
    plate(p, at, 0.06, unit * 1.45);
    if (f.shield >= KINDS[f.kind].shield * 0.7) return;
    // Se astilla según aguanta.
    ctx.strokeStyle = '#0c0808';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(at.x - 8, at.y - 32); ctx.lineTo(at.x + 5, at.y - 14); ctx.lineTo(at.x - 7, at.y + 6); ctx.lineTo(at.x + 6, at.y + 30);
    ctx.moveTo(at.x + 5, at.y - 14); ctx.lineTo(at.x + 16, at.y - 20);
    ctx.stroke();
  }
}
