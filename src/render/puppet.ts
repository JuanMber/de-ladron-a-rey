import { nodeOf, TROOP_IDS, TROOPS } from '../campaign/campaign';
import { LEVELS, type LevelId } from '../sim/levels';
import { ATTACKS, KINDS } from '../sim/tuning';
import { CLAN } from '../sim/world';
import type { Fighter, Kind } from '../sim/types';
import { art, type SheetName } from './art';
import { drawTell, joints, knee, HELD, showsWeapon, TWIST, WEAPON_LENGTH, type FigureState, type Pt } from './figure';
import { isHeadless } from '../sim/severed';
import { blaze, flicker, glow } from './blaze';
import { skirt, twisted } from './cloth';
import { ruin, type Ruin } from './broken';
import { gleamOn } from './gleam';
import { drawItem } from './items';
import { makeCanvas } from './paint';
import { ARMS, BOW, BUCKLER, faceOn, FOOT, LIMBS, rigOf, SHOTS, type Bone, type Plate, type Rig, type Shield, type Stunt } from './rigs';

/** Figuras pintadas: piezas recortadas de una lámina y montadas sobre el esqueleto de siempre. */

/** De coordenadas de lámina a las del esqueleto. */
const UNIT = 0.152;
const SHEET = 1024;

const TINT = { plain: null, far: 'rgba(16,12,18,.5)', flash: '#ffecd2', danger: '#ff4a28' } as const;
type Shade = keyof typeof TINT;
const sheets = new Map<SheetName, Partial<Record<Shade, HTMLCanvasElement>>>();

/** La lámina, tal cual o teñida: a oscuras para lo que queda detrás, encendida para los destellos. */
export function shaded(name: SheetName, shade: Shade = 'plain'): HTMLCanvasElement {
  let s = sheets.get(name);
  if (!s) { s = {}; sheets.set(name, s); }
  if (s[shade]) return s[shade];
  const img = art(name);
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  const color = TINT[shade];
  if (color) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = color; ctx.fillRect(0, 0, c.width, c.height); }
  s[shade] = c;
  return c;
}

/** Prepara las láminas del reparto con el decorado, para que nada se atasque en mitad de la pelea, y suelta las demás. */
/** Criaturas y lobos: su lámina, y quién se convierte en qué. */
const BEASTS: Partial<Record<Kind, SheetName>> = { wolf: 'lobo', fiend: 'demonio', iron: 'hierro', naga: 'serpiente', spider: 'arana' };
const TURNS: Partial<Record<Kind, Kind>> = { outlaw: 'fiend', usurper: 'naga' };

export function warmPuppets(id: LevelId): void {
  const cast = new Set<SheetName>(['armas', 'armas2', 'escudos', 'caras']);
  const guards: { rig: Rig }[] = [];
  const add = (kind: Kind, ally = false, armed = false): void => {
    const beast = BEASTS[kind];
    if (beast) { cast.add(beast); return; }
    const rig = rigOf({ kind, ally, companion: false }, id, armed);
    if (rig?.shield) guards.push({ rig });
    for (const sheet of [rig?.sheet, rig?.head.sheet, rig?.shield?.sheet, rig?.stunts?.shout.sheet, rig?.stunts?.ball.sheet, rig?.stunts?.nape?.sheet]) if (sheet) cast.add(sheet);
  };
  add('hero');
  if (LEVELS[id].spots?.some((s) => s.kind === 'armour')) add('hero', false, true);
  for (const { kind } of LEVELS[id].encounters.flatMap((e) => e.foes)) {
    add(kind);
    // En la guerra puede tocar un bando o el otro.
    if (CLAN[kind]) add(CLAN[kind]);
    if (TURNS[kind]) add(TURNS[kind]);
  }
  if (LEVELS[id].riot) add('bandit', true);
  // Con el rey va una de sus tres tropas, y un hechicero puede levantar muertos en cualquier sitio.
  if (nodeOf(id).stage === 'rey') { add('undead'); for (const t of TROOP_IDS) add(TROOPS[t].kind, true); }
  for (const name of sheets.keys()) if (!cast.has(name)) sheets.delete(name);
  ruins.clear();
  for (const name of cast) for (const shade of ['plain', 'far', 'flash'] as const) shaded(name, shade);
  for (const { rig } of guards) ruinOf(rig);
}

/** Cada escudo del reparto, gastado y en trozos. */
const ruins = new Map<string, Ruin>();

function ruinOf(rig: Rig): Ruin {
  const p = rig.shield!;
  const from = p.sheet ?? rig.sheet;
  const id = `${from} ${p.box[0]}`;
  let r = ruins.get(id);
  if (!r) { const img = shaded(from); r = ruin(img, img.width / SHEET, p.box, p.metal ?? false); ruins.set(id, r); }
  return r;
}

/** Los trozos en que se parte su escudo, con lo que miden y dónde quedan respecto al pecho; de frente a `facing`. */
export function shieldBits(f: Fighter, id: LevelId): { img: HTMLCanvasElement; x: number; y: number; size: number; flip: boolean }[] {
  const rig = rigOf(f, id);
  if (!rig?.shield) return [];
  const { box: [, , w, h], size, flip = false } = rig.shield;
  const k = UNIT * rig.size * size * KINDS[f.kind].scale;
  return ruinOf(rig).bits.map((b) => ({ img: b.img, x: (b.x - 0.5) * w * k, y: (b.y - 0.5) * h * k, size: k, flip }));
}

/** Flecha, cuchillo o hacha de `len` de largo, desde su punto de apoyo y apuntando a la derecha. */
export function drawShot(ctx: CanvasRenderingContext2D, kind: keyof typeof SHOTS, len: number): void {
  const shot: Plate & { tip: number; sheet?: SheetName } = SHOTS[kind];
  const { box: [x, y, w, h], at, tip } = shot;
  const plain = shaded(shot.sheet ?? 'armas2');
  const k = plain.width / SHEET;
  const size = len / (tip - at[0]);
  ctx.drawImage(plain, x * k, y * k, w * k, h * k, (x - at[0]) * size, (y - at[1]) * size, w * size, h * size);
}

export function drawPuppet(ctx: CanvasRenderingContext2D, f: Fighter, rig: Rig, s: FigureState): void {
  const { sheet } = rig;
  const { pose } = s;
  const j = joints(pose, rig);
  const unit = UNIT * rig.size;
  const arms = rig.broad?.arms ?? rig.girth;
  const base = ctx.globalAlpha;

  const stamp = (from: SheetName, [x, y, w, h]: readonly [number, number, number, number], shade: Shade): void => {
    const img = shaded(from, shade);
    const k = img.width / SHEET;
    ctx.drawImage(img, x * k, y * k, w * k, h * k, x, y, w, h);
    if (s.flash > 0) {
      ctx.globalAlpha = base * s.flash * 0.55;
      ctx.drawImage(shaded(from, 'flash'), x * k, y * k, w * k, h * k, x, y, w, h);
      ctx.globalAlpha = base;
    }
  };
  /** Estira un hueso entre dos articulaciones sin engordarlo. */
  const bone = (b: Bone, from: Pt, to: Pt, shade: Shade, girth = rig.girth): void => {
    const dx = b.b[0] - b.a[0];
    const dy = b.b[1] - b.a[1];
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    ctx.scale(Math.hypot(to.x - from.x, to.y - from.y) / Math.hypot(dx, dy), unit * girth);
    ctx.rotate(-Math.atan2(dy, dx));
    ctx.translate(-b.a[0], -b.a[1]);
    stamp(sheet, b.box, shade);
    ctx.restore();
  };
  /** `cut`: a tiras, para lo que se dobla. */
  const plate = (p: Plate, at: Pt, angle: number, size: number, shade: Shade = 'plain', wide = 1, from = sheet, cut?: (one: (box: Plate['box']) => void) => void): void => {
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(angle);
    ctx.scale(size * wide, size);
    ctx.translate(-p.at[0], -p.at[1]);
    if (cut) cut((box) => stamp(from, box, shade)); else stamp(from, p.box, shade);
    ctx.restore();
  };

  const { stunts } = rig;
  const melt = s.melt ?? 1;
  if (stunts && s.tuck != null && melt >= 1) { tumble(stunts.ball, s.tuck, 1); return; }
  const { nape, spine } = (s.behind && stunts) || {};

  ctx.save();
  ctx.translate(0, -pose.lift);
  ctx.rotate(pose.rot);

  const both = f.kind === 'captain' || f.kind === 'general' || f.kind === 'usurper' || s.weapon === 'greatsword' || (f.kind === 'hero' && (f.attack === 'heavy' || f.attack === 'leap'));
  const gripping = both && f.state === 'attack';
  // El arquero tensa la cuerda con la otra mano; al soltar, vuelve de golpe.
  const drawing = f.state === 'attack' && f.attack === 'shoot' && f.t < ATTACKS.shoot.windup;
  const pull = drawing ? Math.min(30, f.t * 0.85) : 0;
  const shielded = rig.shield && f.shield > 0 && showsWeapon(f);
  // Con el escudo delante, la mano va detrás, agarrada a él.
  const strapped = shielded && f.state !== 'attack' ? { x: j.chest.x + 30, y: j.chest.y + 26 } : null;
  const hand2 = strapped ?? (drawing ? { x: j.hand.x - j.tipDir.x * (pull + 5), y: j.hand.y - j.tipDir.y * (pull + 5) } : gripping ? { x: j.hand.x - j.tipDir.x * 9, y: j.hand.y - j.tipDir.y * 9 } : j.hand2);
  const elbow2 = drawing ? { x: hand2.x - 21, y: hand2.y + 5 } : gripping || strapped ? { x: (j.shoulder2.x + hand2.x) / 2 - 3, y: (j.shoulder2.y + hand2.y) / 2 + 11 } : j.elbow2;
  const slide = pose.tw * TWIST * 0.75;
  const neck = { x: j.hip.x + Math.sin(pose.lean) * 58 * rig.size + 2 + Math.cos(pose.lean) * slide, y: j.hip.y - Math.cos(pose.lean) * 58 * rig.size + Math.sin(pose.lean) * slide };

  if (rig.cape && !spine) cape(rig.cape, neck);

  bone(LIMBS.upper, j.shoulder2, elbow2, 'far', arms);
  if (rig.twin && showsWeapon(f)) second();
  bone(gripping || drawing || rig.twin || rig.fists ? LIMBS.fist : LIMBS.open, elbow2, hand2, 'far', arms);

  // La rodela del héroe: al costado, y por delante al cubrirse o embestir.
  const guarding = f.state === 'block' || f.attack === 'bash';
  const buckler = s.shield && f.state !== 'drink' && showsWeapon(f);
  const cover = (at: Pt): void => plate(BUCKLER, at, 0.08, unit * BUCKLER.size, 'plain', (guarding ? 0.86 : 1) * (BUCKLER.flip ? -1 : 1), BUCKLER.sheet);
  if (buckler && !guarding) cover(hand2);

  // Al atacar, el escudo se abre con el otro brazo: por detrás, para no tapar el arma ni su aviso.
  if (shielded && f.state === 'attack') shield(rig.shield!);

  const leg = (fx: number, fy: number, fz: number, front: boolean): void => {
    const shade = front ? 'plain' : 'far';
    const hip = { x: j.hip.x + (front ? -3 : 5), y: j.hip.y + 2 };
    const ankle = { x: fx, y: fz - fy - 8.5 * rig.size };
    const k = knee(hip, ankle, 40 * (rig.legs ?? 1));
    plate(FOOT, ankle, Math.min(1, fy / 13) * 0.55, unit * Math.min(1.15, rig.girth), shade);
    bone(LIMBS.shin, k, ankle, shade);
    bone(LIMBS.thigh, hip, k, shade);
  };
  leg(pose.f2x, pose.f2y, pose.f2z, false);
  leg(pose.f1x, pose.f1y, pose.f1z, true);

  plate(rig.hips, j.hip, pose.lean * 0.55 - s.sway * 0.012, unit * (rig.hips.size ?? 1), 'plain', rig.broad?.hips, undefined, s.hang === undefined ? undefined : (one) => skirt(ctx, rig.hips, s.hang!, s.time, one));
  if (spine) plate(spine, j.hip, pose.lean, unit * spine.size, 'plain', 0.92 * (rig.broad?.torso ?? 1), spine.sheet);
  else {
    const wide = 0.92 * (rig.broad?.torso ?? 1);
    plate(rig.torso, j.hip, pose.lean, unit, 'plain', wide, undefined, pose.tw ? (one) => twisted(ctx, rig.torso, pose.tw, unit * wide, one) : undefined);
  }
  // Por detrás, la capa tapa la espalda y la melena cae sobre ella.
  if (spine && rig.cape) cape(rig.cape, neck);
  const face = nape ?? (s.shout ? stunts?.shout : undefined);
  // Al bramar con la hoja en alto, el brazo pasa por detrás de la cabeza: si no, taparía la boca.
  const bawling = f.attack === 'cry' && s.shout;
  const show = (p: Stunt): void => plate(p, neck, pose.lean * 0.8 + pose.head, unit * p.size, 'plain', s.look ?? 1, p.sheet);
  if (face) { if (!bawling) show(face); }
  else if (!isHeadless(f) && s.mien && faceOn(rig, s.mien)) show(faceOn(rig, s.mien)!);
  else if (!isHeadless(f)) plate(rig.head, neck, pose.lean * 0.8 + pose.head, unit * (rig.head.size ?? 1), 'plain', s.look ?? 1, rig.head.sheet);
  else if (f.state !== 'finished' && f.state !== 'dead') { blaze(ctx, neck.x, neck.y + 2, s.time, 0.6, 'witch', 18); ctx.globalAlpha = base; }

  // Para echarse algo a la boca o al aire, el arma se guarda; para untarla, no.
  const armed = showsWeapon(f) && f.state !== 'toil' && !(f.state === 'use' && (s.item ? s.item !== 'veneno' : !s.venom));
  if (armed) weapon();
  bone(LIMBS.upper, j.shoulder, j.elbow, 'plain', arms);
  bone(rig.claws && !rig.fists ? LIMBS.open : LIMBS.fist, j.elbow, j.hand, 'plain', arms);
  if (face && bawling) show(face);

  if (f.state === 'drink') {
    // El odre, por encima de la mano.
    ctx.fillStyle = '#e0a060';
    ctx.beginPath(); ctx.ellipse(j.hand.x + 5, j.hand.y - 6, 8, 13, 0.9, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a2c1c';
    ctx.beginPath(); ctx.ellipse(j.hand.x + 4, j.hand.y - 4, 8, 13, 0.9, 0, 7); ctx.fill();
  }
  if (f.state === 'use' && s.item) {
    const at = s.item === 'veneno' ? hand2 : j.hand;
    drawItem(ctx, s.item, at.x + 4, at.y - 8, 30, s.time);
    ctx.globalAlpha = base;
  }
  if (buckler && guarding) cover({ x: hand2.x - 5, y: hand2.y + 12 });
  if (shielded && f.state !== 'attack') shield(rig.shield!);
  ctx.restore();
  if (stunts && s.tuck != null) tumble(stunts.ball, s.tuck, melt);

  /** La voltereta: el cuerpo encogido gira sobre su centro, con la hoja empuñada y un par de estelas detrás. */
  function tumble(ball: Stunt, turned: number, much: number): void {
    const size = unit * ball.size;
    const at = { x: 0, y: -ball.box[3] * size * 0.5 };
    const way = Math.sign(turned) || 1;
    const held = s.weapon && ARMS[s.weapon as keyof typeof ARMS];
    for (const [behind, alpha] of [[0.7, 0.16], [0.36, 0.3], [0, 1]] as const) {
      ctx.globalAlpha = base * alpha * much;
      const angle = turned - way * behind;
      const from = { x: at.x - way * behind * 26, y: at.y };
      plate(ball, from, angle, size, 'plain', 1, ball.sheet);
      if (behind || !held) continue;
      // Empuñada delante de las rodillas, con la hoja a lo largo de la espalda.
      const k = WEAPON_LENGTH[s.weapon!] / (held.tip - held.at[0]);
      ctx.save();
      ctx.translate(from.x, from.y);
      ctx.rotate(angle);
      ctx.translate(ball.box[2] * size * 0.36, ball.box[3] * size * 0.16);
      ctx.rotate(-2.75);
      ctx.scale(k, held.flip ? -k : k);
      ctx.translate(-held.at[0], -held.at[1]);
      stamp(held.sheet ?? 'armas', held.box, 'plain');
      ctx.restore();
    }
    ctx.globalAlpha = base;
  }

  /** La capa se pinta a tiras, cada una un poco más ladeada, para que ondee. */
  function cape(c: Plate & { size: number; flip?: boolean }, at: Pt): void {
    const side = c.flip ? -1 : 1;
    const [x, y, w, h] = c.box;
    const n = 7;
    const size = unit * c.size;
    ctx.save();
    // Vista por detrás cuelga de los dos hombros, no de uno.
    ctx.translate(at.x + (spine ? 13 : -3), at.y + 2);
    ctx.rotate(pose.lean * 0.5 + (spine ? 0 : 0.1));
    ctx.scale(size * side * (spine ? 1.3 : 1), size);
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
    if (s.empty) return;
    const arm = s.weapon ?? HELD[f.kind];
    if (arm === 'bow') { bow(); return; }
    if (rig.claws) {
      if (s.tell > 0) { ctx.save(); ctx.translate(j.hand.x, j.hand.y); drawTell(ctx, 12, s.tell, s.danger ? '255,74,40' : '255,232,190', s.time); ctx.restore(); }
      return;
    }
    const w = ARMS[(s.weapon ? undefined : rig.arm) ?? (arm as keyof typeof ARMS)];
    if (!w) return;
    const len = WEAPON_LENGTH[arm];
    const size = len / (w.tip - w.at[0]);
    const from = w.sheet ?? 'armas';
    ctx.save();
    ctx.translate(j.hand.x, j.hand.y);
    ctx.rotate(Math.atan2(j.tipDir.y, j.tipDir.x));
    ctx.save();
    ctx.scale(size, w.flip ? -size : size);
    ctx.translate(-w.at[0], -w.at[1]);
    stamp(from, w.box, 'plain');
    if (w.metal && s.sheen && !s.venom && s.tell <= 0) shimmer(from, w.metal, Math.atan2(j.tipDir.y, j.tipDir.x) + pose.rot);
    if (s.tell > 0) {
      ctx.globalAlpha = base * 0.75 * s.tell;
      stamp(from, w.box, s.danger ? 'danger' : 'flash');
      ctx.globalAlpha = base;
    }
    ctx.restore();
    if (s.venom) {
      // Lo untado brilla y se escurre hacia la punta.
      for (let i = 0; i < 3; i++) { const k = (s.time * 0.5 + i / 3) % 1; glow(ctx, len * (0.3 + k * 0.68), 0, 26, 13, base * 0.75 * Math.sin(k * Math.PI), 'witch'); }
      ctx.globalAlpha = base;
    }
    if (arm === 'torch') {
      // La llama sube siempre, apunte adonde apunte la antorcha.
      ctx.save();
      ctx.translate(len - 8, 0);
      ctx.rotate(-Math.atan2(j.tipDir.y, j.tipDir.x) - pose.rot);
      glow(ctx, 0, -12, 130, 130, 0.42 * flicker(s.time));
      blaze(ctx, 0, 8, s.time, 0.5, 'fire', 14);
      ctx.restore();
      ctx.globalAlpha = base;
    }
    if (rig.witch) glow(ctx, len, 0, 54, 54, base * (0.4 + 0.18 * Math.sin(s.time * 5)), 'witch');
    ctx.globalAlpha = base;
    if (s.tell > 0) drawTell(ctx, len, s.tell, s.danger ? '255,74,40' : rig.witch ? '176,255,120' : '255,232,190', s.time);
    ctx.restore();
  }

  /** Enciende una franja de la propia pintura, a rebanadas: se ven las mellas y no sale de la hoja. */
  function shimmer(from: SheetName, [x, y, w, h]: Plate['box'], angle: number): void {
    const g = gleamOn(angle, s.sheen!, s.rush ?? 0);
    if (!g) return;
    const slices = 9;
    const wide = (g.wide * 2 * w) / slices;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < slices; i++) {
      const left = x + (g.at - g.wide) * w + i * wide;
      const [a, b] = [Math.max(x, left), Math.min(x + w, left + wide)];
      if (b - a < 0.5) continue;
      const k = Math.sin(((i + 0.5) / slices) * Math.PI) ** 2 * g.k * base;
      for (const [shade, much] of [['plain', 0.7], ['flash', 0.75]] as const) {
        const img = shaded(from, shade);
        const q = img.width / SHEET;
        ctx.globalAlpha = k * much;
        ctx.drawImage(img, a * q, y * q, (b - a) * q, h * q, a, y, b - a, h);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = base;
  }

  /** La cuerda va aparte, para que se tense de verdad; las palas se doblan con ella. */
  function bow(): void {
    const size = 0.112;
    const long = size * (1 - pull * 0.003);
    const deep = size * (1 + pull * 0.03);
    const nock = { x: -(BOW.nock[1] - BOW.at[1]) * deep, y: (BOW.at[0] - BOW.nock[0]) * long };
    ctx.save();
    ctx.translate(j.hand.x, j.hand.y);
    ctx.rotate(Math.atan2(j.tipDir.y, j.tipDir.x));
    ctx.strokeStyle = 'rgba(214,200,166,.85)';
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(nock.x, -nock.y); ctx.lineTo(drawing ? -pull - 5 : nock.x, 0); ctx.lineTo(nock.x, nock.y); ctx.stroke();
    if (drawing) {
      ctx.save();
      ctx.translate(-pull - 5, 0);
      drawShot(ctx, 'arrow', 66);
      ctx.restore();
    }
    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.scale(long, deep);
    ctx.translate(-BOW.at[0], -BOW.at[1]);
    stamp('armas2', BOW.box, 'plain');
    if (s.tell > 0) {
      ctx.globalAlpha = base * 0.75 * s.tell;
      stamp('armas2', BOW.box, 'flash');
      ctx.globalAlpha = base;
    }
    ctx.restore();
    if (s.tell > 0) drawTell(ctx, 32, s.tell, '255,232,190', s.time);
    ctx.restore();
  }

  /** La otra hacha, en penumbra: siempre a punto, un poco más baja al golpear. */
  function second(): void {
    const w = ARMS[HELD[f.kind] as keyof typeof ARMS]!;
    const size = WEAPON_LENGTH[HELD[f.kind]] / (w.tip - w.at[0]);
    ctx.save();
    ctx.translate(hand2.x, hand2.y);
    ctx.rotate(-0.9 + (f.state === 'attack' ? 0.5 : 0));
    ctx.scale(size, w.flip ? -size : size);
    ctx.translate(-w.at[0], -w.at[1]);
    stamp(w.sheet ?? 'armas', w.box, 'far');
    ctx.restore();
  }

  function shield(p: Shield): void {
    // Ni al agacharse se clava en el suelo.
    const at = f.state === 'attack' ? { x: hand2.x, y: Math.min(hand2.y, -52) } : { x: j.chest.x + 30, y: j.chest.y + 26 };
    const left = f.shield / KINDS[f.kind].shield;
    if (left >= 0.7) { plate(p, at, 0.06, unit * p.size, 'plain', p.flip ? -1 : 1, p.sheet); return; }
    // Se mella y se raja según lo que aguanta: el mismo escudo, cada vez más roto.
    const { worn, split } = ruinOf(rig);
    const img = left >= 0.35 ? worn : split;
    const [x, y, w, h] = p.box;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(0.06);
    ctx.scale(unit * p.size * (p.flip ? -1 : 1), unit * p.size);
    ctx.drawImage(img, x - p.at[0] - (img.width - w) / 2, y - p.at[1] - (img.height - h) / 2);
    ctx.restore();
  }
}
