import { ATTACKS, KINDS, RULES } from './tuning';
import type { Fighter, Hazard, Projectile, World } from './types';
import { createFighter, DEPTH, hurt, impact, isFighting, isGone, random, release, setState, specOf, startAttack, timing, vanish, type Blow } from './fighter';
import { answerOf, beatOf, isSet } from './patterns';

/**
 * El truco de cada jefe: lo que hay que descubrir para abrirlo.
 * Las series están en `patterns.ts`; aquí, lo que pasa cuando aciertas y cuando picas.
 */

/** Lo deja vendido. */
export function expose(w: World, f: Fighter, wide: number): void {
  if (f.hp <= 0 || !isFighting(f)) return;
  const open = Math.round(wide * w.tuning.opening);
  release(w, f);
  setState(f, 'stagger', open);
  f.wise = false;
  f.bare = open;
  // Vendido, aguanta más golpes seguidos antes de quitarte de encima.
  f.hitsTaken = -RULES.bareHits;
  f.sinceHit = 0;
  f.engaged = 0;
  f.cooldown = RULES.bareRest;
  scatter(w, f);
  w.events.push({ type: 'bare', id: f.id, x: f.x, z: f.z });
}

/** Lo que va a pasar con este golpe según lo que tenga entre manos: `open` lo deja vendido, `riposte` te lo devuelve. */
export function tricked(w: World, f: Fighter, blow: Blow, front: boolean): 'open' | 'riposte' | null {
  const { combo } = f;
  const beat = beatOf(f);
  if (!combo && answerOf(f) && front && blow.attacker?.kind === 'hero' && isSet(f)) return 'riposte';
  if (!combo || !beat || !f.attack || (blow.attacker?.kind !== 'hero' && !blow.mine)) return null;
  const arming = f.t < timing(w, f, f.attack).windup;
  // Tras el escudo no hay quien le entre, salvo por detrás o de un empellón.
  if (beat.bait) return !front || blow.mine || (blow.id === 'bash' && !KINDS[f.kind].boss) ? 'open' : 'riposte';
  if ((beat.chant || beat.mirror) && arming) return 'open';
  if (combo.key === 'behind' && !front) return 'open';
  return null;
}

/** Has picado: para el golpe y contesta antes de que te repongas. */
export function riposte(w: World, f: Fighter, hero: Fighter): void {
  w.events.push({ type: 'clang', id: f.id, x: (f.x + hero.x) / 2, z: f.z, dir: f.facing === 1 ? -1 : 1, from: hero.id, heavy: true });
  impact(w, 8, 4);
  setState(hero, 'stagger', RULES.riposteStun);
  hero.vx = f.facing * 1.5;
  f.combo ??= answerOf(f)!;
  f.beat = -1;
  startAttack(w, f, f.combo!.riposte!.attack);
  w.events.push({ type: 'pattern', id: f.id, shout: '¡Picaste!', x: f.x, z: f.z });
}

/** Parado en el momento justo: la lanza se le va y queda abierto. */
export function parried(w: World, f: Fighter | undefined): boolean {
  if (f?.combo?.key !== 'parry') return false;
  expose(w, f, f.combo.open!);
  return true;
}

// ——— Las copias de Yara ———

const SLOTS = [0.14, 0.38, 0.62, 0.86] as const;

/** Se reparte en tres. Ninguno sale encima de ti. */
export function split(w: World, f: Fighter): void {
  const free = SLOTS.map((k) => w.lockX + 960 * k).filter((x) => Math.abs(x - w.hero.x) > 125);
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(random(w) * (i + 1)); [free[i], free[j]] = [free[j]!, free[i]!]; }
  const lanes = [16, 55, 94];
  w.events.push({ type: 'blink', id: f.id, x: f.x, z: f.z });
  for (const [i, x] of free.slice(0, 3).entries()) {
    const c = i ? createFighter(w.nextId++, f.kind, x, lanes[i]!, f.encounter) : f;
    c.x = x;
    c.z = lanes[i]!;
    c.facing = w.hero.x >= x ? 1 : -1;
    if (i) {
      c.illusion = true;
      c.hp = 1;
      // Las copias se adelantan: el de verdad es el último en soltar el suyo.
      c.cooldown = 1e6;
      startAttack(w, c, 'bolt');
      w.foes.push(c);
    }
    w.events.push({ type: 'blink', id: c.id, x: c.x, z: c.z });
  }
  f.post = w.frame;
}

/** Acabado el truco, las copias se deshacen. */
export function scatter(w: World, f: Fighter): void {
  if (f.kind === 'sorcerer') for (const c of w.foes) if (c.illusion && !isGone(c)) vanish(w, c);
}

/** La copia que tocas estalla en llamas. */
export function flare(w: World, copy: Fighter): void {
  w.hazards.push({ id: w.nextId++, kind: 'fire', x: copy.x, z: copy.z, t: 1, damage: ATTACKS.eruption.damage, hit: false, by: { kind: 'sorcerer', combo: 'espejo' } });
}

// ——— El hacha de Murtagh ———

/** El hacha va, da la vuelta detrás de ti y vuelve a su mano. Devuelve si ya la tiene. */
export function wheel(w: World, s: Projectile): boolean {
  const f = w.foes.find((o) => o.id === s.owner);
  if (!f || !isFighting(f)) return true;
  s.life = 210;
  if (!s.back) {
    const past = (s.x - w.hero.x) * Math.sign(s.vx) > RULES.axePast && Math.abs(s.x - f.x) > RULES.axeLeast;
    if (past || s.x < w.lockX + 24 || s.x > w.lockX + 936) {
      s.back = true;
      s.struck = false;
      s.vx = -s.vx;
      w.events.push({ type: 'wheel', id: f.id, x: s.x, z: s.z });
    }
    return false;
  }
  s.vx = Math.sign(f.x - s.x || 1) * Math.abs(s.vx);
  s.vz = Math.max(-1.6, Math.min(1.6, (f.z - s.z) * 0.12));
  return Math.abs(f.x - s.x) < 30;
}

/** Quien ha lanzado el hacha se queda quieto y vendido hasta que la recoge. */
export const armless = (w: World, f: Fighter): boolean => w.shots.some((s) => s.owner === f.id && s.kind === 'axe');

// ——— Los orbes de Tsotha-lanti ———

/** Tu espada devuelve los orbes que pillas a un paso. */
export function returnShots(w: World): void {
  const h = w.hero;
  if (h.state !== 'attack' || !h.attack || ATTACKS[h.attack].ranged) return;
  const { windup, active } = timing(w, h, h.attack);
  if (h.t < windup || h.t >= windup + active) return;
  const { reach } = specOf(w, h, h.attack);
  for (const s of w.shots) {
    if (s.kind !== 'bolt' || s.owner === undefined || s.mine) continue;
    const ahead = (s.x - h.x) * h.facing;
    if (ahead < -20 || ahead > reach + 16 || Math.abs(s.z - h.z) > RULES.heroDepth) continue;
    s.mine = true;
    s.vx = h.facing * RULES.orbBack;
    s.life = 210;
    w.events.push({ type: 'returned', id: h.id, x: s.x, z: s.z });
    impact(w, 7, 6);
  }
}

/** El orbe devuelto busca a quien lo soltó. Con la segunda parte de la pelea, él lo devuelve una vez más. */
export function chase(w: World, s: Projectile): void {
  const f = w.foes.find((o) => o.id === s.owner);
  if (!f || !isFighting(f) || f.stage >= 4) { s.life = 0; return; }
  s.vx = Math.sign(f.x - s.x || 1) * Math.abs(s.vx);
  s.vz = Math.max(-2.6, Math.min(2.6, (f.z - s.z) * 0.14));
  if (Math.abs(f.x - s.x) > 30 || f.safe > 0) return;
  if (s.by?.combo === 'pulso' && !s.back && f.state !== 'stagger') {
    s.back = true;
    s.mine = false;
    s.vx = Math.sign(w.hero.x - f.x || 1) * RULES.orbAgain;
    s.vz = Math.max(-1.2, Math.min(1.2, (w.hero.z - f.z) / Math.max(20, Math.abs(w.hero.x - f.x) / RULES.orbAgain)));
    w.events.push({ type: 'returned', id: f.id, x: s.x, z: s.z });
    return;
  }
  s.life = 0;
  hurt(w, f, { id: 'bolt', fromX: s.x - Math.sign(s.vx) * 20, damage: RULES.orbHurt, mine: true });
  expose(w, f, RULES.orbOpen);
}

// ——— Las flechas de Ulmar ———

/** Todas al mismo sitio: donde estás cuando da la orden. */
export function mark(w: World, f: Fighter): void {
  const { x, z } = w.hero;
  for (let i = 0; i < RULES.pinArrows; i++) {
    w.hazards.push({ id: w.nextId++, kind: 'arrows', x: x + [0, -26, 26, 0, 14][i % 5]!, z: Math.min(DEPTH, Math.max(0, z + [0, 7, -7, 9, -4][i % 5]!)), t: -i * 9, damage: ATTACKS.signal.damage, hit: false, owner: f.id, by: { kind: f.kind, combo: f.combo?.id } });
  }
}

/** Si quien las pidió pisa donde caen, también son para él. */
export function backfire(w: World, z: Hazard): void {
  const f = w.foes.find((o) => o.id === z.owner);
  if (!f || !isFighting(f) || f.bare > 0 || f.state === 'down' || f.combo?.key !== 'arrows') return;
  const r = RULES.hazardRadius * 1.25;
  if (((f.x - z.x) / r) ** 2 + ((f.z - z.z) / (r * 0.6)) ** 2 > 1) return;
  const { open } = f.combo;
  // Las que tiran los tuyos ya le quitan lo suyo.
  if (!z.mine) hurt(w, f, { id: 'signal', fromX: z.x === f.x ? f.x + f.facing : z.x, damage: RULES.pinHurt, mine: true });
  expose(w, f, open!);
}
