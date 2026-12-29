import { RULES } from '../sim/tuning';
import { isGone, timing } from '../sim/fighter';
import type { Hazard, World } from '../sim/types';
import { art } from './art';
import { blaze, ember, glow } from './blaze';
import { puff, ring, stampAt } from './brush';
import { drawShot } from './puppet';
import { GROUND } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Lo que brota del suelo: el aviso y lo que sale de él. */
export function drawHazards(ctx: Ctx, w: World, time: number): void {
  for (const z of w.hazards) {
    if (z.t < 0) continue;
    const x = z.x - w.camX;
    const y = GROUND + z.z;
    const warn = Math.min(1, z.t / RULES.hazardWarn);
    const past = z.t - RULES.hazardWarn;
    const fade = past > RULES.hazardActive ? Math.max(0, 1 - (past - RULES.hazardActive) / 24) : 1;
    if (z.kind === 'lotus') { lotus(ctx, z.id, x, y, z.t, time); continue; }
    if (z.kind === 'blaze') { torch(ctx, w, z, x, y, time); continue; }
    const steel = z.kind === 'arrows' || z.kind === 'quake';
    // El cerco avisa de lo que te hace daño a ti: lo que sueltas tú no lo lleva.
    if (z.mine) glow(ctx, x, y, 110 * warn, 30 * warn, 0.5 * warn * fade, z.kind === 'arrows' ? 'fire' : 'witch');
    else warning(ctx, x, y, warn, fade, steel, steel ? z.id : time * 0.9 + z.id);
    ctx.globalAlpha = fade;
    if (z.kind === 'arrows') arrows(ctx, z.id, x, y, past);
    else if (past >= 0) {
      const up = Math.min(1, past / 5) * fade;
      if (z.kind === 'quake') rubble(ctx, z.id, x, y, up);
      else if (z.kind === 'fire') {
        ctx.globalAlpha = 1;
        glow(ctx, x, y - 50, 230, 250, 0.55 * up, 'witch');
        for (const [ox, size] of [[-17, 1.25], [18, 1.4], [0, 1.95]] as const) blaze(ctx, x + ox, y + 8, time * 1.4 + z.id + 20 + ox, size * up, 'witch', 26);
        glow(ctx, x, y - 26, 54, 96, 0.8 * up, 'witch');
      } else serpent(ctx, z.id, x, y, up, time);
    }
    ctx.globalAlpha = 1;
  }
}

/** La antorcha por el aire, el cerco donde va a caer y el suelo que arde. */
function torch(ctx: Ctx, w: World, z: Hazard, x: number, y: number, time: number): void {
  const k = Math.min(1, z.t / RULES.hazardWarn);
  const left = RULES.hazardWarn + RULES.blazeFor - z.t;
  const fade = Math.max(0, Math.min(1, left / 24 + 0.4));
  warning(ctx, x, y, k, fade, true, z.id);
  if (k < 1) {
    const [fx, fy] = [z.from!.x - w.camX, GROUND + z.from!.z - 130];
    const [tx, ty] = [fx + (x - fx) * k, fy + (y - 6 - fy) * k - Math.sin(k * Math.PI) * 90];
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(Math.sign(x - fx || 1) * z.t * 0.36);
    ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -14); ctx.stroke();
    ctx.restore();
    glow(ctx, tx, ty, 110, 100, 0.55);
    blaze(ctx, tx, ty + 6, time * 1.6 + z.id, 0.75, 'fire', 16);
    return;
  }
  const up = Math.min(1, (z.t - RULES.hazardWarn) / 8) * fade;
  glow(ctx, x, y - 26, 210, 130, 0.45 * up);
  for (const [ox, oy, size] of [[-30, -4, 0.8], [28, -6, 0.9], [-12, 6, 1.05], [14, 8, 0.95], [0, -8, 1.15]] as const) blaze(ctx, x + ox, y + oy, time * 1.3 + z.id + 40 + ox, size * up, 'fire', 16);
}

/** Nube de loto negro: se abre deprisa, se queda baja y se deshace. */
function lotus(ctx: Ctx, id: number, x: number, y: number, t: number, time: number): void {
  const end = RULES.hazardWarn + RULES.lotusFor;
  const open = Math.min(1, Math.max(0, (t - RULES.hazardWarn + 14) / 26));
  const fade = t > end - 26 ? Math.max(0, 1 - (t - end + 26) / 50) : 1;
  const r = RULES.lotusRadius * (0.35 + 0.65 * open);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4 + time * (i % 2 ? 0.35 : -0.28);
    const d = Math.sqrt((i + 0.5) / 26) * r;
    const size = (74 + ((i * 31 + id) % 40)) * (0.6 + 0.4 * open);
    ctx.globalAlpha = 0.62 * open * fade;
    stampAt(ctx, puff('lotus', i % 3), x + Math.cos(a) * d, y + Math.sin(a) * d * 0.36 - 18 - (i % 5) * 13 - Math.sin(time * 1.6 + i) * 5, size * 1.5, size, i + time * 0.2);
  }
  // Pétalos que giran dentro.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + time * 1.3;
    ctx.globalAlpha = 0.8 * open * fade;
    ctx.fillStyle = i % 3 ? '#1c1024' : '#7d5a8e';
    ctx.save();
    ctx.translate(x + Math.cos(a) * r * (0.3 + (i % 4) * 0.17), y - 30 - (i % 4) * 22 + Math.sin(a * 1.7) * 12);
    ctx.rotate(a * 2);
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 2.8, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/** El cerco no cambia de tamaño: marca justo dónde duele. Lo de dentro se llena al llegar la hora. */
function warning(ctx: Ctx, x: number, y: number, warn: number, fade: number, steel: boolean, turn: number): void {
  const r = RULES.hazardRadius;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.42);
  ctx.globalAlpha = (0.2 + warn * 0.3) * fade;
  ctx.fillStyle = steel ? '#32100a' : '#0c2a16';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = (0.25 + warn * 0.55) * fade;
  const full = r * 2.5 * warn;
  ctx.drawImage(ember(steel ? 'fire' : 'witch'), -full / 2, -full / 2, full, full);
  ctx.globalAlpha = (0.5 + warn * 0.5) * fade;
  ctx.rotate(turn);
  // El trazo del cerco cae en 107 de 120.
  const s = (r * 120) / 107;
  ctx.drawImage(ring(steel ? 'steel' : 'witch'), -s, -s, s * 2, s * 2);
  ctx.restore();
}

/** Flechas que caen y se quedan clavadas. */
function arrows(ctx: Ctx, id: number, x: number, y: number, past: number): void {
  const high = Math.max(0, -past) * 26;
  if (high > 420) return;
  for (let i = 0; i < 7; i++) {
    const ox = ((id * 37 + i * 53) % 74) - 37;
    const oy = ((id * 19 + i * 29) % 24) - 12;
    ctx.save();
    ctx.translate(x + ox + high * 0.22, y + oy - high);
    ctx.rotate(1.25 + ((id + i * 5) % 7) * 0.05);
    ctx.translate(-62, 0);
    drawShot(ctx, 'arrow', 66);
    ctx.restore();
  }
}

const ROCK = [[-24, 38, 20, 1], [23, 47, 22, 2], [-3, 68, 26, 0]] as const;
/** Losas que se levantan de golpe, con la cara de la derecha a la luz. */
function rubble(ctx: Ctx, id: number, x: number, y: number, up: number): void {
  for (const [ox, h, w, tone] of ROCK) {
    const lean = (((id + tone) % 3) - 1) * 7;
    const [top, foot] = [y - h * up, y + 6];
    const face = (pts: readonly (readonly [number, number])[], from: string, to: string): void => {
      const g = ctx.createLinearGradient(0, top, 0, foot);
      g.addColorStop(0, from); g.addColorStop(1, to);
      ctx.fillStyle = g;
      ctx.beginPath(); for (const [px, py] of pts) ctx.lineTo(x + ox + px, py); ctx.closePath(); ctx.fill();
    };
    face([[-w, foot], [-w * 0.72, y - h * 0.5 * up], [lean - 5, top], [lean + 6, top + 5], [w * 0.62, y - h * 0.42 * up], [w, foot]], '#5c4c42', '#1d1718');
    face([[lean + 6, top + 5], [w * 0.62, y - h * 0.42 * up], [w, foot], [w * 0.15, foot], [lean + 1, y - h * 0.5 * up]], '#a68468', '#33272a');
    ctx.strokeStyle = 'rgba(12,8,10,.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + ox + lean - 2, top + 9); ctx.lineTo(x + ox - w * 0.3, y - h * 0.4 * up); ctx.lineTo(x + ox - w * 0.1, y - h * 0.12 * up); ctx.stroke();
  }
  stampAt(ctx, puff('dust', id % 3), x, y + 2, 120, 44);
}

/** Una serpiente que se yergue del suelo: es la del relieve del templo. */
function serpent(ctx: Ctx, id: number, x: number, y: number, up: number, time: number): void {
  const img = art('sierpe');
  const h = 126;
  const w = (h * img.width) / img.height;
  ctx.save();
  ctx.translate(x, y + 5);
  if (id % 2) ctx.scale(-1, 1);
  // El cuello sale por la izquierda de la lámina: se centra sobre el cerco y se cimbrea desde ahí.
  ctx.transform(1, 0, Math.sin(time * 7 + id) * 0.07, 1, 0, 0);
  const left = -w * 0.3;
  ctx.drawImage(img, 0, 0, img.width, Math.max(1, img.height * up), left, -h * up, w, h * up);
  const alpha = ctx.globalAlpha;
  for (const ex of [0.135, 0.4]) if (up > 0.45) glow(ctx, left + w * ex, h * (0.345 - up), 15, 15, 0.9 * alpha, 'witch');
  ctx.globalAlpha = alpha;
  stampAt(ctx, puff('witch', id % 3), 0, 0, 84, 30);
  ctx.restore();
}

/** Lo que va por el aire. */
/** Cuándo tensa el arco y hacia dónde: una línea que se enciende hasta que suelta. */
export function drawAims(ctx: Ctx, w: World): void {
  for (const f of w.foes) {
    if (f.state !== 'attack' || f.attack !== 'shoot' || isGone(f)) continue;
    const { windup } = timing(w, f, 'shoot');
    const k = 1 - (windup - f.t) / 34;
    if (k <= 0 || f.t >= windup) continue;
    const [x, y] = [f.x - w.camX + f.facing * 46, GROUND + f.z - 104];
    const prey = w.allies.find((a) => a.id === f.prey) ?? w.hero;
    const to = { x: prey.x - w.camX, y: GROUND + prey.z - 104 };
    const g = ctx.createLinearGradient(x, y, to.x, to.y);
    g.addColorStop(0, `rgba(255,214,150,${0.75 * k})`); g.addColorStop(1, `rgba(255,170,90,${0.12 * k})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = 1 + k * 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to.x, to.y); ctx.stroke();
  }
}

export function drawShots(ctx: Ctx, w: World, time: number): void {
  for (const s of w.shots) {
    const x = s.x - w.camX;
    const y = GROUND + s.z - 104;
    const dir = Math.sign(s.vx);
    if (s.kind === 'silk') { silk(ctx, x, y + 34, dir, time * 9 + s.id); continue; }
    if (s.kind === 'bolt') { bolt(ctx, x, y, GROUND + s.z, dir, time + s.x * 0.01); if (s.owner !== undefined) gild(ctx, x, y, time, s.mine === true); continue; }
    if (s.kind === 'axe') { axe(ctx, x, y + 14, GROUND + s.z, dir, time, s.back === true); continue; }
    ctx.fillStyle = 'rgba(6,4,7,.5)';
    ctx.beginPath(); ctx.ellipse(x, GROUND + s.z, s.kind === 'arrow' ? 32 : 20, 4.5, 0, 0, 7); ctx.fill();
    // Estela y brillo en la punta: contra un fondo oscuro, el asta sola no se ve venir.
    const tail = ctx.createLinearGradient(x, y, x - dir * 150, y);
    tail.addColorStop(0, 'rgba(255,232,196,.75)'); tail.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = tail;
    ctx.beginPath(); ctx.moveTo(x, y - 3.5); ctx.lineTo(x - dir * 150, y - (s.vz / s.vx) * dir * 150); ctx.lineTo(x, y + 3.5); ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    if (s.kind === 'knife') ctx.rotate(time * 24);
    else ctx.translate(-33, 0);
    drawShot(ctx, s.kind, s.kind === 'arrow' ? 78 : 24);
    ctx.restore();
    glow(ctx, x, y, 44, 30, 0.6);
  }
}

/** El hacha gira en el aire. En el suelo, su calle: por ahí va a volver. */
function axe(ctx: Ctx, x: number, y: number, ground: number, dir: number, time: number, back: boolean): void {
  const lane = ctx.createLinearGradient(x, 0, x + dir * 330, 0);
  lane.addColorStop(0, `rgba(255,${back ? 110 : 190},${back ? 60 : 120},.42)`); lane.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = lane;
  ctx.fillRect(Math.min(x, x + dir * 330), ground - 6, 330, 12);
  ctx.fillStyle = 'rgba(6,4,7,.55)';
  ctx.beginPath(); ctx.ellipse(x, ground, 34, 6, 0, 0, 7); ctx.fill();
  glow(ctx, x, y, 96, 80, 0.4);
  for (const [lag, alpha] of [[0.09, 0.2], [0.045, 0.4], [0, 1]] as const) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x - dir * lag * 260, y);
    ctx.scale(dir, 1);
    ctx.rotate((time - lag) * 17);
    ctx.translate(-34, 0);
    drawShot(ctx, 'axe', 82);
    ctx.restore();
  }
}

/** El corazón dorado de lo que tu espada puede devolver. Devuelto, arde entero en oro. */
function gild(ctx: Ctx, x: number, y: number, time: number, mine: boolean): void {
  glow(ctx, x, y, mine ? 150 : 84, mine ? 130 : 76, mine ? 0.85 : 0.6);
  const beat = 19 + Math.sin(time * 14) * 3;
  ctx.strokeStyle = 'rgba(255,214,106,.95)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, beat, 0, 7); ctx.stroke();
  const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
  g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.55, 'rgba(255,206,84,.95)'); g.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 13, y - 13, 26, 26);
}

/** Un ovillo de seda que se va abriendo, con la hebra detrás. */
function silk(ctx: Ctx, x: number, y: number, dir: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = turn + i * 0.7;
    ctx.strokeStyle = i % 2 ? 'rgba(240,234,218,.95)' : 'rgba(198,190,174,.85)';
    ctx.lineWidth = 1.3 + (i % 3) * 0.7;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 5 + (i % 4) * 3, a, 0, 4.6); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(226,218,200,.5)';
  for (const o of [-6, 0, 7]) { ctx.beginPath(); ctx.moveTo(0, o * 0.5); ctx.quadraticCurveTo(-dir * 34, o * 2 + Math.sin(turn + o) * 5, -dir * 74, o); ctx.stroke(); }
  ctx.restore();
}

/** Fuego de brujo: un corazón blanco, la llama que deja atrás y su luz en el suelo. */
function bolt(ctx: Ctx, x: number, y: number, ground: number, dir: number, time: number): void {
  glow(ctx, x, ground, 130, 26, 0.45, 'witch');
  glow(ctx, x, y, 118, 104, 0.4, 'witch');
  const img = ember('witch');
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const k = (time * 2.6 + i * 0.381) % 1;
    const size = (30 - (i % 4) * 4) * (1 - k * 0.8);
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.drawImage(img, x - dir * k * 74 - size * 0.8, y + Math.sin(time * 16 + i * 2.1) * (3 + k * 11) - size / 2, size * 1.6, size);
  }
  // Dos hebras que giran alrededor.
  for (let i = 0; i < 2; i++) {
    const a = time * 15 + i * 3.14;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(img, x + Math.cos(a) * 13 - 6, y + Math.sin(a) * 15 - 6, 12, 12);
  }
  ctx.globalAlpha = 1;
  ctx.drawImage(img, x - 17, y - 17, 34, 34);
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
  g.addColorStop(0, 'rgba(250,255,236,1)'); g.addColorStop(0.5, 'rgba(232,255,204,.8)'); g.addColorStop(1, 'rgba(180,240,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 11, y - 11, 22, 22);
}
