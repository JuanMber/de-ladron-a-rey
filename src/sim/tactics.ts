import { ATTACKS, CROWD, KINDS, RULES, TACTICS, type Way } from './tuning';
import type { Fighter, Kind, World } from './types';
import { DEPTH, isFighting, isFree, isGone, random, timing } from './fighter';

/**
 * Cómo se reparten alrededor de quien atacan: por qué lado va cada uno, a qué distancia espera, por qué calle y cuándo le toca.
 * Los números están en `CROWD` y `TACTICS`, en `tuning.ts`.
 */

export const wayOf = (kind: Kind): Way => TACTICS[kind] ?? 'front';

/** De qué lado de `to` está: 1, a la derecha. */
const sideOf = (f: Fighter, to: Fighter): 1 | -1 => (f.x >= to.x ? 1 : -1);

/** Pelea en corro: ni de lejos, ni con su propia manera, ni jefe. */
const ranked = (f: Fighter): boolean => {
  const k = KINDS[f.kind];
  return f.aware && isFighting(f) && !isGone(f) && !f.hidden && !k.still && !k.beast !== (f.kind === 'wolf') && k.keeps === undefined;
};

/** Cuánto sitio queda a ese lado antes del borde. */
const roomAt = (w: World, x: number, side: 1 | -1): number => (side > 0 ? w.lockX + 960 - CROWD.edge - x : x - w.lockX - CROWD.edge);

/** Reparte a quienes van a por el mismo: cada poco, no a cada paso, para que nadie titubee. */
export function deploy(w: World): void {
  if (w.phase !== 'fight') return;
  const rethink = w.frame % CROWD.rethink === 0;
  for (const to of [w.hero, ...w.allies]) {
    if (isGone(to)) continue;
    const id = to === w.hero ? 0 : to.id;
    const crew = w.foes.filter((f) => f.prey === id && ranked(f));
    if (!crew.length || (!rethink && crew.every((f) => f.flank !== 0))) continue;
    for (const f of crew) if (f.flank === 0) f.flank = sideOf(f, to);
    if (rethink && to === w.hero) surround(w, crew, to);
    for (const side of [1, -1] as const) line(crew.filter((f) => f.flank === side), to);
  }
}

/** Si se amontonan a un lado, uno de los que saben rodear pasa al otro. De uno en uno, y si hay hueco. */
function surround(w: World, crew: Fighter[], to: Fighter): void {
  for (const f of crew) if (f.engaged > 0 || random(w) < 0.03) f.flank = sideOf(f, to);
  if (w.falls >= w.tuning.mercyAt || crew.some((f) => crossing(f, to))) return;
  const [right, left] = [1, -1].map((s) => crew.filter((f) => f.flank === s)) as [Fighter[], Fighter[]];
  const [full, thin] = right.length > left.length ? [right, left] : [left, right];
  const over: 1 | -1 = full === right ? -1 : 1;
  if (roomAt(w, to.x, over) < CROWD.needs) return;
  const goer = full
    .filter((f) => f.engaged === 0 && isFree(f) && !KINDS[f.kind].boss && full.length - thin.length >= CROWD.crossAt[wayOf(f.kind)])
    .sort((a, b) => CROWD.crossAt[wayOf(a.kind)] - CROWD.crossAt[wayOf(b.kind)] || Math.abs(b.z - to.z) - Math.abs(a.z - to.z))[0];
  if (goer) goer.flank = over;
}

/** Los de un mismo lado, en fila hacia atrás y cada uno por su calle: el que va a pegar tiene la del centro libre. */
function line(crew: Fighter[], to: Fighter): void {
  const key = (f: Fighter): number => KINDS[f.kind].hover * 0.6 + Math.abs(f.x - to.x) * 0.4;
  const lanes = [-1, 1, -2, 2, 0].map((k) => to.z + k * CROWD.lane).filter((z) => z >= 3 && z <= DEPTH - 3);
  let last = 0;
  for (const f of crew.sort((a, b) => key(a) - key(b) || a.id - b.id)) {
    if (f.engaged > 0) continue;
    f.stand = Math.max(KINDS[f.kind].hover * (f.mood === 'doubt' ? 1.4 : 1), last ? last + CROWD.file : 0);
    last = f.stand;
    // Se queda en la calle más cercana de las que quedan libres.
    const lane = lanes.sort((a, b) => Math.abs(a - f.z) - Math.abs(b - f.z)).shift();
    f.lane = lane ?? f.z;
  }
}

/** Está pasando al otro lado. */
export const crossing = (f: Fighter, to: Fighter): boolean => f.flank !== 0 && f.engaged === 0 && sideOf(f, to) !== f.flank;

/** Adónde va quien espera su turno, y a qué paso. */
export function post(w: World, f: Fighter, to: Fighter): { x: number; z: number; pace: number } {
  const way = wayOf(f.kind);
  const dist = Math.abs(f.x - to.x);
  if (f.flank === 0) f.flank = sideOf(f, to);
  if (crossing(f, to)) {
    // Rodea por el borde de la calle; primero se abre, luego pasa.
    const fits = (z: number): boolean => Math.abs(z - to.z) >= CROWD.berth;
    const [near, far] = f.z < to.z ? [4, DEPTH - 4] : [DEPTH - 4, 4];
    const wide = fits(near) ? near : far;
    const open = Math.abs(f.z - to.z) >= CROWD.berth;
    return { x: open || dist > 190 ? to.x + f.flank * f.stand : f.x, z: dist < 260 ? wide : f.z, pace: 1 };
  }
  // Tantea: da un paso y lo deshace, cada cual a su aire.
  const feel = Math.sin(w.frame * 0.021 + f.id * 2.4) * CROWD.sway;
  // Listo y sin hueco, se arrima: es el siguiente, y se le nota.
  const next = f.cooldown <= 0 && f.mood === 'firm' && to.kind === 'hero';
  let stand = Math.max(next ? Math.min(f.stand, CROWD.next) : f.stand || KINDS[f.kind].hover, CROWD.near) + feel;
  // Quien aprieta no devuelve el terreno que ya ha ganado.
  if (way === 'press' && dist < stand && dist > CROWD.near) stand = dist;
  const x = Math.min(w.lockX + 960 - CROWD.edge, Math.max(w.lockX + CROWD.edge, to.x + f.flank * stand));
  // La daga entra y sale. El primer paso atrás es lento: ahí se la castiga.
  const quick = (way === 'flank' || way === 'pack') && f.cooldown > 0 && dist > 100 && dist < stand * 0.75;
  return { x, z: f.lane, pace: quick ? CROWD.dart : 0.75 };
}

/** Acabado el golpe, el lobo no se queda: sigue de largo y vuelve por el otro lado. */
export function moveOn(w: World, f: Fighter, to: Fighter): void {
  if (wayOf(f.kind) !== 'pack' || w.falls >= w.tuning.mercyAt) return;
  const now = sideOf(f, to);
  const mates = (s: 1 | -1): number => w.foes.filter((o) => o !== f && o.prey === f.prey && ranked(o) && o.flank === s).length;
  const over = -now as 1 | -1;
  if (roomAt(w, to.x, over) >= CROWD.needs && mates(over) <= mates(now)) f.flank = over;
}

/** Cuántos pueden ir a la vez por el mismo lado. A un jefe no se le hace esperar. */
export function laneOpen(w: World, f: Fighter, to: Fighter, limit: number): boolean {
  if (KINDS[f.kind].boss) return true;
  if (crossing(f, to) && Math.abs(f.x - to.x) < 200) return false;
  const side = sideOf(f, to);
  const mates = w.foes.filter((o) => o !== f && o.engaged > 0 && o.prey === f.prey && isFighting(o) && !isGone(o) && KINDS[o.kind].keeps === undefined && sideOf(o, to) === side);
  return mates.length < Math.ceil(limit / 2);
}

/** Lo que falta para que llegue cada golpe que ya viene hacia el héroe, y de qué lado. */
function incoming(w: World, f: Fighter): { left: number; side: 1 | -1 }[] {
  const h = w.hero;
  const out: { left: number; side: 1 | -1 }[] = [];
  for (const o of w.foes) {
    if (o === f || o.state !== 'attack' || !o.attack || o.prey !== 0 || !isFighting(o)) continue;
    const { windup, active } = timing(w, o, o.attack);
    if (o.t >= windup + active) continue;
    const { ranged, reach } = ATTACKS[o.attack];
    if (ranged ? o.attack !== 'shoot' && o.attack !== 'throwKnife' : Math.abs(o.x - h.x) > reach + 60) continue;
    out.push({ left: windup - o.t + (ranged ? Math.abs(o.x - h.x) / CROWD.shotSpeed : 0), side: sideOf(o, h) });
  }
  for (const s of w.shots) if (!s.ally && (h.x - s.x) * s.vx > 0 && Math.abs(s.z - h.z) < 40) out.push({ left: Math.abs(h.x - s.x) / Math.abs(s.vx), side: s.vx > 0 ? -1 : 1 });
  return out;
}

/**
 * Quien está a tu alcance espera su compás: dos aceros a la vez son un muro.
 * No arma el golpe si acabas de encajar otro o si el suyo llegaría pegado al de un compañero.
 */
export function waits(w: World, f: Fighter): boolean {
  if (KINDS[f.kind].boss || f.prey !== 0) return false;
  const bare = !w.setup.veteran;
  if (bare && w.hero.sinceHit < RULES.beat) return true;
  const mine = timing(w, f, KINDS[f.kind].attacks[0]!).windup;
  const side = sideOf(f, w.hero);
  return incoming(w, f).some((o) => (bare ? mine < o.left + RULES.beat : Math.abs(mine - o.left) < (o.side === side ? CROWD.gap : CROWD.gapSides)));
}

/**
 * Quien se ha rendido no estorba: hacía de tapón fuera de la pantalla y dejaba la pelea sin acabar.
 * Cada cuerpo ocupa su sitio: ni se amontonan entre ellos ni se meten en el tuyo. Quien está pegando no se mueve; se aparta el otro. */
const isSolid = (f: Fighter): boolean => !isGone(f) && f.state !== 'down' && f.state !== 'held' && f.state !== 'surrender' && f.mood !== 'flee' && f.aware && f.lift < 1 && !f.hidden && !KINDS[f.kind].still;
const room = (f: Fighter): number => CROWD.room * KINDS[f.kind].scale * (KINDS[f.kind].beast ? 1.25 : 1);

export function separate(bodies: Fighter[], hero: Fighter | null = null): void {
  const solid = bodies.filter(isSolid);
  for (const [i, a] of solid.entries()) {
    for (const b of solid.slice(i + 1)) {
      const [ga, gb] = [isFree(a), isFree(b)];
      if (!ga && !gb) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const wide = room(a) + room(b);
      if (Math.abs(dx) >= wide || Math.abs(dz) >= CROWD.depth) continue;
      const push = Math.min(CROWD.shove, (wide - Math.abs(dx)) * CROWD.spread * (1 - (Math.abs(dz) / CROWD.depth) * 0.6));
      const s = dx >= 0 ? 1 : -1;
      const sz = dz >= 0 ? 1 : -1;
      const share = ga && gb ? 0.5 : 1;
      if (ga) { a.x -= s * push * share; a.z = Math.max(0, a.z - sz * 0.45); }
      if (gb) { b.x += s * push * share; b.z = Math.min(DEPTH, Math.max(0, b.z + sz * 0.45)); }
    }
    if (!hero || hero.hp <= 0 || hero.lift > 1 || !isFree(a) || a.ally) continue;
    const dx = a.x - hero.x;
    if (Math.abs(dx) < CROWD.heroRoom && Math.abs(a.z - hero.z) < 20 && hero.state !== 'dodge') a.x += (dx >= 0 ? 1 : -1) * Math.min(CROWD.shove, (CROWD.heroRoom - Math.abs(dx)) * 0.15);
  }
}

/**
 * Los tuyos no se meten encima de nadie: ceden ante el enemigo y ante ti, y a tu altura pasan por detrás, donde no te tapan.
 * Solo se mueven ellos: ni tu paso ni el reparto de los enemigos cambian.
 */
export function yieldTo(w: World): void {
  const h = w.hero;
  const foes = w.foes.filter(isSolid);
  for (const a of w.allies) {
    // El arquero necesita su línea de tiro, y ya se aparta solo.
    if (!isSolid(a) || !isFree(a) || a.leaves !== undefined || ATTACKS[KINDS[a.kind].attacks[0]!].ranged) continue;
    for (const f of foes) {
      const dx = a.x - f.x;
      const wide = (room(a) + room(f)) * CROWD.foeRoom;
      if (Math.abs(dx) >= wide || Math.abs(a.z - f.z) >= CROWD.depth * 0.6) continue;
      a.x += (dx >= 0 ? 1 : -1) * Math.min(CROWD.shove, (wide - Math.abs(dx)) * CROWD.spread);
    }
    const dx = a.x - h.x;
    if (h.hp <= 0 || h.lift > 1 || Math.abs(dx) >= CROWD.allyRoom || a.z < h.z - CROWD.behind) continue;
    // Con sitio detrás, da un paso al fondo; pegado a la pared, se abre a un lado.
    if (h.z > CROWD.behind) a.z = Math.max(0, a.z - 1.6);
    a.x += (dx >= 0 ? 1 : -1) * Math.min(CROWD.shove, (CROWD.allyRoom - Math.abs(dx)) * (h.z > CROWD.behind ? 0.05 : 0.12));
  }
}
