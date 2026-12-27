import { FONT, INK } from './look';
import { RULES } from '../sim/tuning';
import { choreAt, hitchAt, isLocked, isReady, shadesOf } from '../sim/chores';
import { isFighting } from '../sim/fighter';
import { tips } from '../sim/river';
import { holdsLine, isHeartless, isPlanted, LINE, marked } from '../sim/goals';
import { flameOf } from '../sim/heist';
import type { Chore, SpotKind, World } from '../sim/types';
import { handAt, VIEW_W } from '../sim/world';
import { art } from './art';
import { blaze, glow, type Hue } from './blaze';
import { GROUND } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Lo que se ve de los objetivos en la escena: qué carro registrar, dónde hay sombra, cuánto falta para acabar, el estandarte y hacia dónde queda lo que se defiende. */

/** Un destello en cada carro que aún guarda algo, y la mancha de sombra donde no te ven. Van en el suelo, debajo de los cuerpos. */
export function drawSpots(ctx: Ctx, w: World, time: number): void {
  if (w.phase === 'prowl') {
    for (const [a, b] of shadesOf(w)) {
      if (b < w.camX || a > w.camX + VIEW_W) continue;
      const deep = GROUND + RULES.shadeDepth;
      const g = ctx.createLinearGradient(0, GROUND - 8, 0, deep + 10);
      g.addColorStop(0, 'rgba(9,11,24,.82)'); g.addColorStop(0.7, 'rgba(9,11,24,.6)'); g.addColorStop(1, 'rgba(9,11,24,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse((a + b) / 2 - w.camX, GROUND + 9, (b - a) / 2, RULES.shadeDepth, 0, 0, 7); ctx.fill();
    }
  }
  for (const s of w.spots) {
    const x = s.x - w.camX;
    if (x < -60 || x > VIEW_W + 60 || !(isReady(w, s) || (isLocked(w, s) && !marked(w, s.id)))) continue;
    const { hue, tint, y } = LOOKS[s.kind ?? 'loot'];
    // Sin llave no hay nada que hacer: apenas un reflejo en el hierro.
    const shut = isLocked(w, s);
    const hot = w.phase === 'fight';
    const big = s.id === 'paga' || hot ? 1.5 : 1;
    const beat = 0.6 + 0.4 * Math.sin(time * 3 + s.x);
    if (!shut) glow(ctx, x, GROUND - y + 4, 120 * big, 100 * big, 0.3 + 0.25 * beat, hue);
    // Una estrella de cuatro puntas, como el brillo de una moneda.
    ctx.save();
    ctx.translate(x, GROUND - y);
    ctx.scale(big, big);
    ctx.fillStyle = shut ? `rgba(170,178,190,${0.25 + 0.25 * beat})` : `rgba(${tint},${0.55 + 0.45 * beat})`;
    const r = 9 + 5 * beat;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; const d = i % 2 ? r * 0.24 : r; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/** De qué color brilla cada cosa, y a qué altura. */
const LOOKS: Record<SpotKind | 'loot', { hue: Hue; tint: string; y: number }> = {
  loot: { hue: 'fire', tint: '255,226,150', y: 56 }, cell: { hue: 'steel', tint: '236,232,220', y: 120 }, gear: { hue: 'fire', tint: '255,226,150', y: 100 },
  fire: { hue: 'witch', tint: '206,255,170', y: 78 }, heart: { hue: 'ruby', tint: '255,190,176', y: 128 },
  engine: { hue: 'fire', tint: '255,226,150', y: 96 }, stair: { hue: 'fire', tint: '255,226,150', y: 110 }, bar: { hue: 'fire', tint: '255,226,150', y: 128 }, armour: { hue: 'steel', tint: '236,240,250', y: 150 },
  grave: { hue: 'witch', tint: '206,255,170', y: 44 }, loyal: { hue: 'fire', tint: '255,226,150', y: 128 }, mirror: { hue: 'steel', tint: '236,240,250', y: 62 },
};

/** Qué es cada cosa, y qué se hace con ella. */
const WORDS: Record<SpotKind | 'loot' | 'fuego' | 'paga', readonly [thing: string, deed: string]> = {
  loot: ['Aquí hay algo', 'Registrar'], paga: ['El cofre', 'Abrir el cofre'], fuego: ['El fuego', 'Apagar el fuego'], cell: ['La celda', 'Abrir la celda'], gear: ['Tus cosas', 'Recuperar tus cosas'],
  fire: ['El fuego verde', 'Apagar el fuego verde'], heart: ['El Corazón', 'Coger el Corazón'], engine: ['La catapulta', 'Disparar la catapulta'], stair: ['La escalera', 'Subir a la muralla'],
  bar: ['La puerta', 'Atrancar la puerta'], armour: ['Tu armadura', 'Ponerte la armadura'], grave: ['La losa', 'Echar la losa'], loyal: ['La puerta', 'Quitar la tranca'], mirror: ['El escudo', 'Destapar el escudo'],
};
const wordsFor = (c: Chore & { kind?: SpotKind }): readonly [string, string] => WORDS[c.kind ?? (c.id === 'fuego' || c.id === 'paga' ? c.id : 'loot')];
const HANDS_FREE: readonly World['hero']['state'][] = ['idle', 'walk', 'sneak'];

/** Qué se hará con las manos si se pulsa ahora. */
export function choreWord(w: World): string {
  const hand = HANDS_FREE.includes(w.hero.state) ? handAt(w) : null;
  if (!hand || !('chore' in hand)) return '';
  const c: Chore & { kind?: SpotKind } = hand.chore;
  if (c.kind === 'heart' && w.phase === 'fight') return 'Arrancar el Corazón';
  const words = wordsFor(c);
  return words !== WORDS.loot ? words[1] : w.level.id === 'caravana' ? 'Registrar el carro' : w.level.id === 'torre' ? 'Coger la joya' : words[1];
}

/** Lo que ya ves pero aún no alcanzas, y qué falta. Lo que no depende de dar un paso solo se dice al alargar la mano. */
export function hitchWord(w: World): string {
  const c = HANDS_FREE.includes(w.hero.state) && !handAt(w) ? hitchAt(w) : null;
  if (!c || c.why === 'foes' || c.why === 'later') return '';
  if (c.why === 'keys') return Math.abs(c.at.x - w.hero.x) < 62 ? 'Cerrado: hacen falta las llaves' : '';
  // Peleando o de ronda, la pantalla ya dice bastante; y los sacos brillan solos.
  if (c.why === 'far') return w.phase !== 'walk' || wordsFor(c.at) === WORDS.loot ? '' : `${wordsFor(c.at)[0]}: más cerca ${c.side > 0 ? '→' : '←'}`;
  return `${wordsFor(c.at)[0]}: más al fondo ↑`;
}

/** Lo que hace la magia de la torre: del fuego encendido baja luz verde al muerto que va a levantarse, y el Corazón late en tu cinto. */
export function drawSorcery(ctx: Ctx, w: World, time: number): void {
  const flame = flameOf(w);
  if (flame && w.phase === 'fight') {
    for (const f of w.foes) {
      if (f.kind !== 'undead' || f.state !== 'down' || !isFighting(f)) continue;
      const [x, y] = [f.x - w.camX, GROUND + f.z - 8];
      const [fx, fy] = [flame.x - w.camX, GROUND - 150];
      glow(ctx, x, y, 210, 90, 0.5 + 0.2 * Math.sin(time * 6), 'witch');
      // Un reguero de pavesas, del pebetero al cuerpo.
      for (let i = 0; i < 9; i++) {
        const k = (i / 9 + time * 0.55) % 1;
        glow(ctx, fx + (x - fx) * k, fy + (y - fy) * k - Math.sin(k * Math.PI) * 46, 26, 26, 0.75 * Math.sin(k * Math.PI), 'witch');
      }
    }
  }
  if (isHeartless(w) && w.phase !== 'end') {
    const k = time % 1.5;
    const beat = Math.exp(-k * 6) + 0.7 * (k > 0.28 ? Math.exp(-(k - 0.28) * 6) : 0);
    glow(ctx, w.hero.x - w.camX, GROUND + w.hero.z - w.hero.lift - 92, 110, 110, 0.25 + 0.4 * beat, 'ruby');
  }
}

/** La piedra de la catapulta, dando vueltas, y su sombra en el suelo. */
export function drawBoulder(ctx: Ctx, w: World): void {
  const b = w.boulder;
  if (!b) return;
  const k = b.t / RULES.rockFlight;
  const to = (b.to ?? b.x + 420) - w.camX;
  const x = b.x - w.camX + (to - b.x + w.camX) * k;
  const y = GROUND - 120 - Math.sin(k * Math.PI) * 170 - (b.to === null ? k * 150 : 0);
  ctx.fillStyle = 'rgba(6,4,7,.45)';
  ctx.beginPath(); ctx.ellipse(x, GROUND + 40, 30, 7, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(k * 7);
  ctx.drawImage(art('retoques'), ...ROCK, -31, -27, 62, 55);
  ctx.restore();
}
/** La piedra pintada, en la lámina `retoques`. */
const ROCK = [0, 428, 128, 113] as const;

/** El aro que se cierra mientras se trabaja. */
export function drawToil(ctx: Ctx, w: World, y: number): void {
  const c = choreAt(w);
  const done = c ? (w.effort[c.id] ?? 0) / c.need : 0;
  if (!c || done <= 0) return;
  const x = w.hero.x - w.camX - w.hero.facing * 58;
  for (const [tint, wide, k] of [['rgba(12,8,10,.85)', 9, 1], ['#ffd76a', 5, done]] as const) {
    ctx.strokeStyle = tint;
    ctx.lineWidth = wide;
    ctx.beginPath(); ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
  }
}

/** La bandera de la Corona, de la lámina `ejercitos`. */
const FLAG = [1399, 53, 164, 427] as const;
function flag(ctx: Ctx, x: number, y: number, high: number, sway: number): void {
  const [sx, sy, sw, sh] = FLAG;
  const wide = (sw * high) / sh;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.drawImage(art('ejercitos'), sx, sy, sw, sh, -wide / 2, -high, wide, high);
  ctx.restore();
}

/** Detrás de los cuerpos: el estandarte, a la espalda de quien lo lleva o clavado, y la línea que hay que aguantar. */
export function drawBanner(ctx: Ctx, w: World, time: number): void {
  const { escort } = w.level;
  if (!escort || !w.setup.king) return;
  const bearer = w.allies.find((f) => f.bearer && f.state !== 'gone');
  if (isPlanted(w)) {
    const x = escort.x - w.camX;
    if (x < -LINE || x > VIEW_W + LINE) return;
    if (w.phase === 'fight') {
      const firm = holdsLine(w);
      ctx.save();
      ctx.strokeStyle = firm ? 'rgba(255,206,110,.85)' : 'rgba(150,180,220,.5)';
      ctx.lineWidth = firm ? 4 : 2.5;
      ctx.setLineDash(firm ? [] : [14, 12]);
      for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + side * LINE, GROUND + 2); ctx.lineTo(x + side * LINE, GROUND + 108); ctx.stroke(); }
      ctx.restore();
      if (firm) glow(ctx, x, GROUND - 150, 240, 260, 0.3 + 0.08 * Math.sin(time * 3));
    }
    flag(ctx, x - 26, GROUND + 6, 268, Math.sin(time * 1.4) * 0.012);
    return;
  }
  if (!bearer) return;
  const x = bearer.x - w.camX;
  if (bearer.state === 'dead') flag(ctx, x - bearer.facing * 30, GROUND + bearer.z + 4, 230, 1.45 * -bearer.facing);
  else flag(ctx, x - bearer.facing * 16, GROUND + bearer.z + 2, 256, -0.06 * bearer.facing + Math.sin(time * 2 + bearer.walked * 0.05) * 0.02);
}

/** Una llama sobre quien viene a quemar. */
export const drawTorchMark = (ctx: Ctx, x: number, y: number, time: number): void => { glow(ctx, x, y - 8, 70, 60, 0.6); blaze(ctx, x, y, time, 0.62, 'fire', 12); };

/** En el borde de la pantalla, hacia dónde queda lo que se defiende. Con fuego dentro, arde también la flecha. */
export function drawPointer(ctx: Ctx, w: World, name: string, time: number, y = 122): void {
  const { ward } = w;
  if (!ward || ward.hp <= 0 || (w.phase !== 'walk' && w.phase !== 'fight')) return;
  const off = ward.x - w.camX;
  const side = off > VIEW_W + 40 ? 1 : off < -40 ? -1 : 0;
  if (!side) return;
  const lit = ward.fire > 0.5;
  const x = side > 0 ? VIEW_W - 26 : 26;
  const push = lit ? Math.sin(time * 6) * 4 : 0;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = lit ? '#ff8a3c' : INK.brass;
  ctx.strokeStyle = 'rgba(12,8,10,.9)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + side * (10 + push), y); ctx.lineTo(x - side * (10 - push), y - 14); ctx.lineTo(x - side * (10 - push), y + 14); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.font = `600 18px ${FONT}`;
  ctx.textAlign = side > 0 ? 'right' : 'left';
  const text = lit ? `${name}: arde` : name;
  ctx.strokeText(text, x - side * 20, y + 6);
  ctx.fillText(text, x - side * 20, y + 6);
  if (lit) blaze(ctx, x - side * (34 + ctx.measureText(text).width), y + 8, time, 0.6, 'fire', 10);
  ctx.restore();
}

/** Por dónde se cae al río: el borde del boquete, marcado en el suelo mientras se pelea al lado. Brilla cuando hay alguien a punto de caer. */
export function drawGaps(ctx: Ctx, w: World, time: number): void {
  if (w.phase !== 'fight') return;
  for (const [a, b] of w.level.gaps ?? []) {
    if (b < w.camX || a > w.camX + VIEW_W) continue;
    const near = w.foes.some((f) => isFighting(f) && f.x > a && f.x < b && tips(w, f));
    const [x, wide, deep] = [a - w.camX, b - a, GROUND + RULES.gapDepth];
    const k = near ? 0.75 + 0.25 * Math.sin(time * 8) : 0.4;
    const g = ctx.createLinearGradient(0, GROUND - 6, 0, deep);
    g.addColorStop(0, `rgba(150,196,224,${0.34 * k})`); g.addColorStop(1, 'rgba(150,196,224,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, GROUND - 6, wide, RULES.gapDepth + 6);
    ctx.save();
    ctx.strokeStyle = `rgba(190,224,244,${k})`;
    ctx.lineWidth = near ? 3.5 : 2;
    ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x + 8, deep); ctx.lineTo(x + wide - 8, deep); ctx.lineTo(x + wide, GROUND); ctx.stroke();
    ctx.restore();
  }
}

/** Sobre quien no viene a pelear: lleva el aviso, calle arriba, o el cuerno que pide flechas. */
export function drawErrand(ctx: Ctx, x: number, y: number, what: 'aviso' | 'cuerno' | 'llaves', time: number): void {
  const beat = 0.5 + 0.5 * Math.sin(time * 7);
  ctx.save();
  ctx.translate(x, y - 14 - beat * 3);
  ctx.lineJoin = ctx.lineCap = 'round';
  const path = (): void => {
    ctx.beginPath();
    // Un aro y dos llaves colgando.
    if (what === 'llaves') { ctx.arc(0, -7, 6, 0, 7); for (const d of [-5, 5]) { ctx.moveTo(d * 0.6, -1); ctx.lineTo(d, 11); ctx.lineTo(d + 4, 11); } } else if (what === 'aviso') { for (const d of [-9, 3]) { ctx.moveTo(d - 4, -9); ctx.lineTo(d + 6, 0); ctx.lineTo(d - 4, 9); } } else { ctx.moveTo(-13, -5); ctx.quadraticCurveTo(-4, 14, 13, -9); ctx.moveTo(-13, -5); ctx.quadraticCurveTo(-3, 5, 6, -13); ctx.lineTo(13, -9); }
  };
  path(); ctx.strokeStyle = 'rgba(12,8,10,.9)'; ctx.lineWidth = 9; ctx.stroke();
  path(); ctx.strokeStyle = `rgb(255,${Math.round(150 + beat * 60)},90)`; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}
