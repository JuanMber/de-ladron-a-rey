import { ATTACKS, CROWD, KINDS, RULES } from './tuning';
import type { AttackId, Fighter, Kind, World } from './types';
import { createFighter, DEPTH, isFighting, isFree, isGone, setState, startAttack } from './fighter';
import { carryOn, join, walk } from './ai';
import { isPlanted, marked } from './goals';
import { depart } from './jail';

/** Los que luchan a tu lado: un compañero contratado y la tropa del reino que paga. */
export function recruit(w: World, kind: Kind, x: number, z: number, companion: boolean): Fighter {
  const f = createFighter(w.nextId++, kind, x, z, -1);
  f.ally = true;
  f.companion = companion;
  f.facing = 1;
  f.baseMorale = f.morale = Infinity;
  // Quien fue jefe pelea ahora a sueldo: aguanta como un buen soldado, no como un jefe.
  f.hp = f.maxHp = companion ? w.setup.companionHp : KINDS[kind].hp * w.setup.squadHp;
  f.cooldown = 30;
  w.allies.push(f);
  return f;
}

/** Quien lleva el estandarte hasta la puerta. Uno por incursión: si cae, no hay otro. */
export function raise(w: World, x: number): void {
  if (!w.level.escort || !w.setup.king || marked(w, 'caido')) return;
  const f = recruit(w, w.setup.squad === 'clansman' ? 'clansman' : 'soldier', isPlanted(w) ? w.level.escort.x : x, 14, false);
  f.bearer = true;
  f.hp = f.maxHp = RULES.bearerHp;
}

/** No pelea: va contigo o, si mandas aguantar, en medio de la línea. Llegado a la puerta, clava el estandarte y de ahí no se mueve. */
function carry(w: World, f: Fighter): void {
  if (!isFree(f)) return;
  const planted = isPlanted(w);
  if (planted) f.safe = 2;
  const h = w.hero;
  const foe = w.phase === 'fight' && !planted ? w.foes.filter((o) => isFighting(o) && Math.abs(o.x - f.x) < 190).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0] : undefined;
  const post = planted ? w.level.escort!.x : w.phase === 'fight' && w.order === 'hold' ? w.rally : h.x - (foe && foe.x < h.x ? -95 : 95);
  const tx = w.phase === 'fight' ? Math.min(w.lockX + 900, Math.max(w.lockX + 60, post)) : post;
  const gap = tx - f.x;
  const drop = 14 - f.z;
  if (Math.abs(gap) > 24 || Math.abs(drop) > 10) {
    f.facing = gap > 0 ? 1 : -1;
    walk(f, gap, drop, Math.abs(gap) > 160 ? 4 : 2.6);
    return;
  }
  if (f.state === 'walk') setState(f, 'idle');
  f.facing = foe && foe.x < f.x ? -1 : 1;
}

/** La tropa que sigue en pie, sin contar al compañero ni a quien lleva el estandarte. */
export const troop = (w: World): Fighter[] => w.allies.filter((f) => !f.companion && !f.bearer && !isGone(f));

/** Los tuyos, en cifras: quienes pelean ahora, quienes pueden entrar y quienes han caído. `late`: aún no han llegado. */
export const forces = (w: World): { up: number; reserve: number; lost: number; late: boolean } => ({ up: troop(w).length, reserve: w.reserve, lost: w.stats.lost, late: w.encounter < (w.level.relief ?? 0) });

/** Entra en escena un hombre de la reserva, si queda. */
function send(w: World, i: number): boolean {
  if (!w.setup.squad || w.reserve <= 0) return false;
  w.reserve--;
  recruit(w, w.setup.squad, Math.max(-60, w.lockX - 60 - i * 50), i % 2 ? 90 : 22, false);
  return true;
}

/** En plena pelea, el rey recibe a otro de los suyos si ha caído alguno. */
export function reinforce(w: World): void {
  if (!w.setup.king || w.encounter < (w.level.relief ?? 0) || troop(w).length >= w.setup.squadSize || !send(w, 0)) return;
  w.events.push({ type: 'reinforced', id: w.allies.at(-1)!.id, x: w.lockX, z: 22 });
}

/** Al empezar cada encuentro se cubren las bajas de la tropa. */
export function muster(w: World): void {
  w.allies = w.allies.filter((f) => f.companion || !isGone(f));
  if (w.encounter < (w.level.relief ?? 0)) return;
  for (let i = troop(w).length; i < w.setup.squadSize; i++) if (!send(w, i)) return;
}

/** Quien vuelve de tu pasado entra cuando empieza su pelea, y lo dice. */
export function greet(w: World): void {
  for (const g of w.setup.guests) {
    if (g.at !== w.encounter) continue;
    let f: Fighter;
    if (g.ally) {
      f = recruit(w, g.kind, Math.max(-60, w.lockX - 40), 70, true);
      f.hp = f.maxHp = RULES.guestHp;
      f.guest = true;
    } else f = join(w, g.kind, w.lockX + 1020, 70);
    w.events.push({ type: 'guest', id: f.id, ally: g.ally, line: g.line, x: f.x, z: f.z });
  }
}

/** Acabada la pelea, el compañero caído se levanta y todos toman aire. */
export function regroup(w: World): void {
  for (const f of w.allies) {
    // Pagada la deuda, se marcha.
    if (f.guest) { if (f.state !== 'out') f.leaves = w.camX - 300; continue; }
    if (f.companion && f.state === 'out') { f.hp = f.maxHp * RULES.allyReturns; setState(f, 'down', 40); } else if (!isGone(f)) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.25);
    f.engaged = 0;
  }
}

function pick(w: World, f: Fighter): Fighter | null {
  let best: Fighter | null = null;
  let least = Infinity;
  for (const o of w.foes) {
    if (!isFighting(o) || o.state === 'held' || o.lift > RULES.overhead || o.hidden || o.x < w.lockX || o.x > w.lockX + 960) continue;
    // El rey los quiere cerca, o plantados en su sitio.
    if (w.setup.king && w.order === 'follow' && Math.abs(o.x - w.hero.x) > RULES.followReach) continue;
    if (w.setup.king && w.order === 'hold' && Math.abs(o.x - w.rally) > RULES.holdReach) continue;
    const score = Math.abs(o.x - f.x) + Math.abs(o.z - f.z) + (KINDS[o.kind].still ? 2000 : 0) - (KINDS[o.kind].arson ? 260 : 0) - (w.order === 'charge' && ATTACKS[KINDS[o.kind].attacks[0]!]?.ranged ? 600 : 0) - (o.id === f.prey ? 80 : 0) + (KINDS[o.kind].boss || ATTACKS[KINDS[f.kind].attacks[0]!].ranged ? 0 : CROWD.shared * w.allies.filter((q) => q !== f && q.prey === o.id && !q.bearer && !isGone(q)).length);
    if (score < least) { least = score; best = o; }
  }
  f.prey = best?.id ?? 0;
  return best;
}

/** Mientras recobra el aliento junto a ti, cada uno en su calle y ninguno en la tuya: la del fondo, primero. */
const laneBeside = (w: World, i: number): number => {
  const h = w.hero;
  const lanes = [h.z - 26, h.z - 52, h.z + 40, h.z + 62].filter((z) => z >= 2 && z <= DEPTH);
  return lanes[i % lanes.length] ?? h.z;
};

export function accompany(w: World, f: Fighter, i: number): void {
  if (f.leaves !== undefined) { depart(w, f); return; }
  if (f.bearer) { carry(w, f); return; }
  const spec = KINDS[f.kind];
  const fighting = w.phase === 'fight';
  const foe = fighting ? pick(w, f) : null;
  const holds = fighting && w.setup.king && w.order === 'hold';
  const rush = (w.setup.king && w.order === 'charge' ? 1.25 : 1) * (w.heart > 0 ? RULES.heartPace : 1);
  if (carryOn(w, f, foe ?? w.hero)) return;
  if (f.state === 'block') { setState(f, 'idle'); return; }
  if (!isFree(f)) return;
  if (f.cooldown > 0) f.cooldown--;
  if (foe) {
    const dx = foe.x - f.x;
    const dz = foe.z - f.z;
    const dist = Math.abs(dx);
    const side = dx >= 0 ? 1 : -1;
    f.facing = side;
    if (f.kind === 'chief' && f.cooldown <= 0 && dist > 230 && dist < 480 && Math.abs(dz) < 50) { startAttack(w, f, 'throwKnife'); return; }
    const attack: AttackId = spec.attacks[0]!;
    if (ATTACKS[attack].ranged) { loose(w, f, foe, attack, i); return; }
    const { reach } = ATTACKS[attack];
    if (f.cooldown <= 0 && dist <= reach * 0.9 && Math.abs(dz) <= 14) { startAttack(w, f, attack); return; }
    const want = f.cooldown > 0 ? reach + 50 : reach * 0.78;
    // Quien aguanta da un paso para golpear, pero no sale de la línea.
    // Pega cada uno desde su calle; y si el enemigo es el tuyo, quien ya ha pegado se retira a tu espalda y te deja sitio.
    const rests = f.cooldown > 0 && Math.abs(foe.x - w.hero.x) < 170 && (foe.x - w.hero.x) * side > 0;
    const lane = rests ? laneBeside(w, i) - f.z : Math.min(DEPTH, Math.max(0, foe.z + CROWD.lanes[i % CROWD.lanes.length]!)) - f.z;
    // Con otro de los tuyos ya pegando por este lado, espera detrás de él.
    const ahead = w.allies.filter((q) => q !== f && q.prey === f.prey && !q.bearer && !isGone(q) && (foe.x - q.x) * side > 0 && Math.abs(foe.x - q.x) < dist).length;
    const back = rests ? w.hero.x - side * (CROWD.allyRoom + 18 + (i % 3) * 40) : foe.x - side * (want + ahead * CROWD.file);
    const to = holds ? Math.min(w.rally + 110, Math.max(w.rally - 110, back)) : back;
    walk(f, to - f.x, lane, spec.speed * rush * (f.cooldown > 0 ? 0.8 : 1));
    return;
  }
  if (w.phase === 'choice' || w.phase === 'end') {
    // Hacen sitio, detrás de ti: lo que toca decidir tiene que verse.
    const boss = w.foes.find((o) => o.state === 'kneel' || KINDS[o.kind].boss && !KINDS[o.kind].passing && (o.state === 'finished' || o.mood === 'surrender'));
    let side = boss && w.hero.x > boss.x ? 1 : -1;
    let room = boss ? Math.max(190, Math.abs(w.hero.x - boss.x) + 80) + i * 46 : 0;
    // Sin sitio a tu espalda, le cierran el paso por el otro lado hasta que lo dejas ir.
    if (boss && Math.abs(boss.x + side * room - w.camX - 480) > 470) {
      if (boss.state !== 'kneel') { if (f.state === 'walk') setState(f, 'idle'); return; }
      side = -side;
      room = 190 + i * 46;
    }
    const gap = boss ? boss.x + side * room - f.x : 0;
    if (gap * side > 6) { walk(f, gap, 0, spec.speed * 1.2); return; }
    if (f.state === 'walk') setState(f, 'idle');
    if (boss) f.facing = boss.x >= f.x ? 1 : -1;
    return;
  }
  const h = w.hero;
  const tx = holds ? w.rally + (i % 2 ? -1 : 1) * (70 + (i >> 1) * 24) : h.x - 90 - i * 52;
  const tz = 20 + ((i * 47 + 15) % 80);
  const far = Math.abs(tx - f.x);
  if (far > 26 || Math.abs(tz - f.z) > 12) {
    f.facing = tx > f.x ? 1 : -1;
    walk(f, tx - f.x, tz - f.z, far > 160 ? 4 : 2.6);
  } else {
    if (f.state === 'walk') setState(f, 'idle');
    f.facing = holds ? (tx >= w.rally ? 1 : -1) : h.facing;
  }
}

/** El arquero busca línea y distancia, y no se queda donde lo alcancen. */
function loose(w: World, f: Fighter, foe: Fighter, attack: AttackId, i: number): void {
  const dx = foe.x - f.x;
  const dz = foe.z - f.z;
  const dist = Math.abs(dx);
  const side = dx >= 0 ? 1 : -1;
  if (f.cooldown <= 0 && Math.abs(dz) < 12 && dist > 90 && dist < 620) { startAttack(w, f, attack); return; }
  const keep = 260 + i * 34;
  const back = Math.min(w.lockX + 900, Math.max(w.lockX + 60, foe.x - side * keep));
  const gap = dist < 170 || dist > keep + 120 ? back - f.x : 0;
  const lane = Math.min(DEPTH, Math.max(0, foe.z)) - f.z;
  if (Math.abs(gap) > 6 || Math.abs(lane) > 8) walk(f, gap, lane, KINDS[f.kind].speed);
  else if (f.state === 'walk') setState(f, 'idle');
}
