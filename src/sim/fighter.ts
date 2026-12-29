import { ATTACKS, DRILL, IMPACT, KINDS, LEARNING, RULES, WEAPONS, type AttackSpec } from './tuning';
import type { AttackId, Fighter, Hurt, Kind, Source, State, World } from './types';
import { scare, scareNearby } from './morale';
import { outlives } from './severed';
import { hide, isPlated, rebound, yields, rouse } from './beasts';
import { stoke } from './moves';
import { envenom } from './items';
import { isBare, losses, mark } from './goals';
import { plunge, tips } from './river';
import { risesWith } from './heist';
import { beatOf, holdOf, isSet, isWary } from './patterns';
import { expose, flare, parried, riposte, tricked } from './tricks';

export const DEPTH = 110;

export function createFighter(id: number, kind: Kind, x: number, z: number, encounter: number): Fighter {
  const k = KINDS[kind];
  return {
    id, kind, encounter, x, z, vx: 0, vz: 0,
    facing: kind === 'hero' ? 1 : -1,
    hp: k.hp, maxHp: k.hp,
    stamina: RULES.stamina, rested: 999, exhausted: false,
    shield: k.shield,
    state: 'idle', t: 0, duration: 0,
    attack: null, swing: 0, swungAt: -999, hitIds: [],
    hitsTaken: 0, sinceHit: 999, armor: 0, safe: 0,
    thrown: false, partner: null,
    morale: k.morale, baseMorale: k.morale, mood: 'firm',
    cooldown: 0, engaged: 0, drift: 1, flank: 0, stand: 0, lane: z, walked: 0,
    aware: true, suspicion: 0, post: x, patrols: false, round: id * 47,
    risen: false, illusion: false, stage: 0,
    combo: null, beat: 0, turn: 0, since: 0, wise: false, bare: 0,
    ally: false, companion: false, prey: 0, lift: 0, hidden: false, poison: 0, carries: null, heard: null,
  };
}

/** Azar determinista (mulberry32): la misma semilla da la misma partida. */
export function random(w: World): number {
  w.rng = (w.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(w.rng ^ (w.rng >>> 15), 1 | w.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function setState(f: Fighter, state: State, duration = 0): void {
  f.state = state;
  f.t = 0;
  f.duration = duration;
  if (state !== 'attack') { f.attack = null; f.combo = null; }
}

export const isFree = (f: Fighter): boolean => f.state === 'idle' || f.state === 'walk' || f.state === 'block' || f.state === 'sneak';

/** Sigue siendo una amenaza: ni muerto, ni rendido, ni huyendo. */
export const isFighting = (f: Fighter): boolean =>
  f.mood !== 'flee' && f.mood !== 'surrender' && !['dead', 'out', 'gone', 'finished', 'kneel', 'surrender'].includes(f.state);

export const isGone = (f: Fighter): boolean => f.state === 'dead' || f.state === 'gone' || f.state === 'finished' || f.state === 'out';

/** El golpe tal como lo da este luchador: el arma del héroe cambia los números. */
export function specOf(w: World, f: Fighter, id: AttackId): AttackSpec {
  const a = ATTACKS[id];
  if (f.kind !== 'hero' || w.weapon === 'sword') return a;
  const m = WEAPONS[w.weapon];
  return {
    ...a,
    windup: a.windup * m.windup, recovery: Math.round(a.recovery * m.recovery), reach: a.reach * m.reach,
    stamina: a.stamina * m.stamina, shieldDamage: a.shieldDamage * m.shieldDamage,
  };
}

/** El héroe lleva escudo y le queda una mano para él. */
export const shielded = (w: World): boolean => w.setup.veteran && !isBare(w) && !WEAPONS[w.weapon].twoHands;

/** En clase, y en las primeras peleas de la primera incursión, se avisa con más tiempo. */
const patience = (w: World): number => (inClass(w) ? LEARNING.windup : w.setup.novice ? LEARNING.novice[w.encounter] ?? w.tuning.firstBoss : 1);
const inClass = (w: World): boolean => w.lesson !== null && w.lesson.step !== 'two';

/** El último jefe, con corona y sin ella. */
const LAST = new Set<Kind>(['usurper', 'naga']);

/** Con un jefe delante y ya varias caídas, cuánto afloja. */
export const mercyOf = (w: World): number =>
  (w.tuning.bossMercy > 0 && w.falls >= w.tuning.mercyAt && w.foes.some((f) => KINDS[f.kind].boss && !isGone(f)) ? w.tuning.bossMercy * Math.min(RULES.mercy.most, w.falls + 1 - w.tuning.mercyAt) : 0);

/** Cómo le ha entrado al héroe, para poder contárselo. */
function howHurt(h: Fighter, { fromX, magic }: Blow): Hurt {
  if (!isFront(fromX, h)) return 'back';
  if (h.exhausted) return 'spent';
  if (magic) return 'magic';
  return ['attack', 'drink', 'use', 'reach', 'grab', 'toil'].includes(h.state) ? 'open' : 'front';
}

/** Lo que no se para con la guardia: tumba, o te la abre de un empellón. Va en rojo. */
export const isRed = (id: AttackId): boolean => ATTACKS[id].topples || id === 'bash';

/** Fotogramas reales de un golpe con los ajustes actuales. */
export function timing(w: World, f: Fighter, id: AttackId): { windup: number; active: number; total: number } {
  const a = specOf(w, f, id);
  // Quien duda, tarda más en decidirse a golpear.
  const nerve = f.mood === 'doubt' ? 1.25 : 1;
  const windup = Math.max(1, Math.round(a.windup * (f.kind === 'hero' ? w.tuning.heroWindup : nerve * (f.ally ? 1 : w.tuning.foeWindup * patience(w)))));
  const mine = f.attack === id;
  const all = windup + (mine ? holdOf(f) : 0);
  // Quien corre hasta la pared no para antes.
  const active = mine && beatOf(f)?.run ? RULES.runFor : a.active;
  return { windup: all, active, total: all + active + a.recovery };
}

export function spend(w: World, f: Fighter, cost: number): void {
  f.stamina -= cost;
  f.rested = 0;
  if (f.stamina <= 0) {
    f.stamina = 0;
    if (!f.exhausted) {
      f.exhausted = true;
      w.events.push({ type: 'exhausted', id: f.id, x: f.x, z: f.z });
    }
  }
}

export function recoverStamina(w: World, f: Fighter): void {
  f.rested++;
  if (f.rested < RULES.regenDelay || f.state === 'block' || f.state === 'attack') return;
  f.stamina = Math.min(RULES.stamina, f.stamina + w.tuning.staminaRegen);
  if (f.exhausted && f.stamina >= RULES.recoverAt) f.exhausted = false;
}

export function startAttack(w: World, f: Fighter, id: AttackId): void {
  setState(f, 'attack');
  f.attack = id;
  f.hitIds = [];
  if (f.kind === 'hero') spend(w, f, specOf(w, f, id).stamina * (id === 'heavy' ? w.tuning.heavyCost : 1));
}

export function impact(w: World, hitstop: number, shake: number): void {
  w.hitstop = Math.max(w.hitstop, Math.round(hitstop * w.tuning.hitstop));
  w.shake = Math.max(w.shake, shake * w.tuning.shake);
}

/** Suelta un agarre, sea quien sea quien lo pida. Nadie se queda congelado. */
export function release(w: World, f: Fighter): void {
  if (f.partner === null) return;
  const other = f.partner === w.hero.id ? w.hero : w.foes.find((e) => e.id === f.partner);
  f.partner = null;
  if (!other) return;
  other.partner = null;
  if (other.state === 'held' || other.state === 'grab') setState(other, 'stagger', 24);
}

export function vanish(w: World, f: Fighter): void {
  w.events.push({ type: 'vanish', id: f.id, x: f.x, z: f.z });
  setState(f, 'gone');
}

export function kill(w: World, f: Fighter, by: 'blade' | 'finisher', heavy = false): void {
  release(w, f);
  if (f.illusion) { f.hp = 0; vanish(w, f); return; }
  if (f.ally) {
    f.hp = 0;
    f.engaged = 0;
    if (f.companion && f.leaves === undefined && !f.guest) w.stats.felled++;
    if (!f.companion) { w.stats.lost++; if (f.bearer || f.sworn) w.stats.others++; if (!f.bearer && w.level.goals?.some((g) => g.id === 'hombres')) mark(w, `baja${losses(w) + 1}`); }
    if (f.bearer) mark(w, 'caido');
    setState(f, f.companion ? 'out' : 'dead');
    w.events.push({ type: f.companion ? 'fallen' : 'death', id: f.id, x: f.x, z: f.z });
    return;
  }
  if (w.phase !== 'choice' && by === 'blade' && (outlives(w, f) || yields(w, f))) return;
  const again = by === 'blade' && w.phase !== 'choice' ? risesWith(w, f, heavy) : 0;
  if (again > 0) {
    // Vuelve a levantarse: a los muertos hay que tumbarlos o rematarlos.
    f.risen = true;
    f.hp = again;
    setState(f, 'down', RULES.undeadRest);
    w.events.push({ type: 'collapse', id: f.id, x: f.x, z: f.z });
    return;
  }
  // Vencido, el que pelea a la fuerza tira el arma: lo que sea de él ya es cosa tuya.
  if (f.captive && by === 'blade' && f.mood !== 'surrender' && w.phase === 'fight') {
    f.hp = 1;
    f.engaged = 0;
    f.mood = 'surrender';
    setState(f, 'surrender');
    w.events.push({ type: 'surrender', id: f.id, x: f.x, z: f.z });
    return;
  }
  if (f.captive || (f.mood === 'surrender' && w.phase !== 'choice')) mark(w, 'sangre');
  f.hp = 0;
  if (KINDS[f.kind].boss && !KINDS[f.kind].passing && by === 'blade') {
    setState(f, 'kneel');
    f.vx = 0;
    w.events.push({ type: 'kneel', id: f.id, x: f.x, z: f.z });
    return;
  }
  setState(f, by === 'finisher' ? 'finished' : 'dead');
  if (KINDS[f.kind].passing && w.hero.hp > 0) {
    // Vencida la criatura, un respiro: queda incursión por delante.
    w.hero.hp = Math.min(w.hero.maxHp, w.hero.hp + RULES.respite);
    w.wine++;
    w.webbed = 0;
    rouse(w, f);
    w.events.push({ type: 'respite', id: w.hero.id, x: w.hero.x, z: w.hero.z });
  }
  w.events.push({ type: 'death', id: f.id, x: f.x, z: f.z });
  if (f.kind !== 'hero') w.stats.killed++;
  if (f.kind !== 'hero') scareNearby(w, f, by === 'finisher' ? w.tuning.fearOnFinish : 12);
}

function topple(w: World, f: Fighter): void {
  setState(f, 'down', RULES.downFrames);
  w.events.push({ type: 'fall', id: f.id, x: f.x, z: f.z });
}

/** ¿Protege algo de este golpe? Solo cuenta lo que viene de frente. */
function isFront(fromX: number, victim: Fighter): boolean {
  return Math.sign(fromX - victim.x || victim.facing) === victim.facing;
}

/** El arma se gasta con cada golpe que acierta; al romperse queda la espada vieja. */
function wear(w: World): void {
  if (w.weapon === 'sword' || --w.uses > 0) return;
  w.weapon = 'sword';
  w.uses = Infinity;
  w.events.push({ type: 'weaponBreak', id: w.hero.id, x: w.hero.x, z: w.hero.z });
}

export interface Blow {
  id: AttackId;
  /** De dónde viene, para saber si da de frente y hacia dónde empuja. */
  fromX: number;
  attacker?: Fighter;
  damage?: number;
  /** La magia no se para con una espada. */
  magic?: boolean;
  /** Cae de arriba: el escudo lo para mire donde mire. */
  overhead?: boolean;
  /** Lo lanza alguien de los tuyos. */
  ally?: boolean;
  /** Magia robada: la has soltado tú. */
  mine?: boolean;
  /** Quién lo soltó, si no lo da en persona. */
  by?: Source;
}

/** Lo que pega el héroe con cada golpe, sin contar el arma. */
function heft(w: World, id: AttackId): number {
  const { lightDamage, heavyDamage } = w.tuning;
  switch (id) {
    case 'light': return lightDamage;
    case 'roll': return lightDamage * RULES.rollDamage;
    case 'whirl': return lightDamage * RULES.whirlDamage;
    case 'heavy': return heavyDamage;
    case 'leap': return heavyDamage * RULES.leapDamage;
    default: return 0;
  }
}

/** Con qué ganas pega uno de los tuyos: según la orden y según qué tropa sea. */
function zeal(w: World, by: Fighter | undefined, { ally }: Blow): number {
  if (!w.setup.king) return RULES.allyDamage;
  // De una flecha no se sabe la mano, pero sí la tropa.
  const kind = by ? !by.companion && by.kind : ally && w.setup.squad;
  const drill = kind ? DRILL[kind] : undefined;
  return drill?.[w.order] ?? (w.order === 'charge' ? RULES.chargeDamage : RULES.allyDamage);
}

export function strike(w: World, attacker: Fighter, victim: Fighter, id: AttackId): void {
  hurt(w, victim, { id, fromX: attacker.x, attacker });
  if (attacker.kind === 'hero') wear(w);
}

/** Resuelve un golpe, una flecha o un conjuro que ya ha llegado a su objetivo. */
export function hurt(w: World, victim: Fighter, blow: Blow): void {
  const trick = tricked(w, victim, blow, isFront(blow.fromX, victim));
  const open = victim.combo?.open ?? 0;
  if (trick === 'riposte') { riposte(w, victim, blow.attacker!); return; }
  land(w, victim, blow);
  if (trick === 'open') expose(w, victim, open);
}

function land(w: World, victim: Fighter, blow: Blow): void {
  const { id, fromX, attacker } = blow;
  if (victim.illusion) { if (attacker?.kind === 'hero') flare(w, victim); kill(w, victim, 'blade'); return; }
  if (KINDS[victim.kind].still) { batter(w, victim, blow); return; }
  // Solo se nota en la mano lo que das o recibes tú, no lo que pasa entre los demás.
  const felt = victim.kind === 'hero' || attacker?.kind === 'hero' || blow.mine;
  const jolt = (stop: number, shake: number): void => { if (felt) impact(w, stop, shake); };
  const own = attacker ? specOf(w, attacker, id) : ATTACKS[id];
  // El fuego verde tumba; el hierro del demonio lo nota como un mazazo.
  const a = blow.mine ? { ...own, topples: id === 'eruption' || isPlated(victim), shieldDamage: 50 } : own;
  const dir: 1 | -1 = victim.x >= fromX ? 1 : -1;
  const at = { id: victim.id, x: (fromX + victim.x * 2) / 3, z: victim.z, dir, from: attacker?.id };
  if (Math.abs(fromX - victim.x) > 200) at.x = victim.x;
  const push = a.knockback * w.tuning.knockback;
  let damage =
    id === 'bash' ? w.tuning.lightDamage * 0.5 :
    attacker?.kind === 'hero' ? heft(w, id) * WEAPONS[w.weapon].damage :
    blow.mine ? blow.damage! :
    (blow.damage ?? a.damage) * (blow.ally || attacker?.ally ? zeal(w, attacker, blow) * (w.heart > 0 ? RULES.heartDamage : 1) : w.tuning.foeDamage * (attacker && LAST.has(attacker.kind) ? w.tuning.lastBoss : 1) * (1 - RULES.mercy.soft * mercyOf(w)));
  if (!victim.aware) damage *= RULES.ambush;
  // Quien aguanta la línea para casi todo lo que le llega de frente.
  const steady = victim.ally && w.setup.king && w.order === 'hold' && isFront(fromX, victim) && !blow.magic;
  if (steady) damage *= (!victim.companion && DRILL[victim.kind]?.guard) || RULES.holdGuard;

  const braced = victim.kind === 'hero' && shielded(w);
  if (victim.state === 'block' && !blow.magic && (isFront(fromX, victim) || (blow.overhead && braced))) {
    const just = victim.kind === 'hero' && victim.t < RULES.parryAt;
    if (just) stoke(w, RULES.furyParry);
    spend(w, victim, damage * RULES.blockCostPerDamage * (victim.kind === 'hero' ? w.setup.blockCost * (braced ? w.setup.shieldCost : 1) : 1) * (braced && !a.topples ? RULES.shieldBlock : 1));
    victim.vx = dir * push * 0.6;
    // El empellón abre cualquier guardia.
    if (victim.exhausted || id === 'bash') {
      setState(victim, 'stagger', 46);
      w.events.push({ type: 'guardBreak', ...at });
      jolt(a.hitstop + IMPACT.guardBreak.stop, IMPACT.guardBreak.shake);
    } else {
      victim.t = 0;
      w.events.push({ type: 'block', ...at, heavy: a.topples });
      if (just) parried(w, attacker);
      else if (victim.kind === 'hero' && attacker?.combo?.key === 'parry') w.events.push({ type: 'early', id: victim.id, x: victim.x, z: victim.z });
      jolt(Math.ceil(a.hitstop * IMPACT.block.share), IMPACT.block.shake);
    }
    return;
  }

  if (isPlated(victim)) { rebound(w, victim, a, attacker, at); return; }

  // El escudo cubre mientras espera o prepara el golpe, no mientras golpea.
  const covered = victim.state === 'idle' || victim.state === 'walk' ||
    (victim.state === 'attack' && victim.attack !== null && victim.t < timing(w, victim, victim.attack).windup);
  if (victim.shield > 0 && covered && isFront(fromX, victim) && !blow.mine) {
    victim.shield -= a.shieldDamage;
    if (victim.shield <= 0) {
      victim.shield = 0;
      setState(victim, 'stagger', 78);
      victim.vx = dir * push;
      w.events.push({ type: 'shieldBreak', ...at });
      jolt(IMPACT.shieldBreak.stop, IMPACT.shieldBreak.shake);
      scare(w, victim, 25);
      if (attacker?.kind === 'hero') {
        attacker.stamina = Math.min(RULES.stamina, attacker.stamina + RULES.shieldBreath);
        if (attacker.stamina >= RULES.recoverAt) attacker.exhausted = false;
      }
    } else {
      victim.vx = dir * push * 0.35;
      w.events.push({ type: 'clang', ...at, heavy: a.topples });
      const felt = a.topples ? IMPACT.clangHeavy : IMPACT.clang;
      jolt(felt.stop, felt.shake);
      // El molinete no se para en el primer escudo, ni quien va lanzado en una serie.
      if (!a.topples && attacker && !attacker.combo && id !== 'whirl') {
        // El acero rebota: castiga insistir con golpes ligeros.
        setState(attacker, 'stagger', 20);
        attacker.vx = -dir * 3;
      }
    }
    return;
  }

  damage *= hide(w, victim);
  // Quien pelea por series no se deja machacar de frente: hay que esperar a que falle, rodearlo o darle de verdad.
  // La magia robada no se aguanta a pie firme.
  const set = !blow.mine && isSet(victim) && !KINDS[victim.kind].beast && isFront(fromX, victim);
  if (victim.bare > 0) damage *= RULES.bareHurt;
  else if (a.topples && (set || (victim.combo && victim.wise && !blow.mine && !KINDS[victim.kind].beast))) damage *= RULES.setHurt;
  else if (isWary(victim) && attacker && !a.topples && isFront(fromX, victim) && victim.state !== 'stagger') damage *= RULES.waryHurt;
  if (victim.exhausted) damage *= RULES.exhaustedDamage;
  // En clase nadie cae: ni tú ni el maestro.
  if (inClass(w) && w.phase === 'fight') {
    const hero = victim.kind === 'hero';
    damage = Math.max(0, Math.min(damage * (hero ? LEARNING.damage : 1), victim.hp - victim.maxHp * (hero ? LEARNING.floor : LEARNING.foeFloor)));
  }
  victim.hp -= damage;
  w.events.push({ type: 'hit', ...at, damage, heavy: a.topples, by: attacker?.kind ?? blow.by?.kind, ...(victim.kind === 'hero' && { how: howHurt(victim, blow), combo: attacker?.combo?.id ?? blow.by?.combo }) });
  jolt(a.hitstop + (victim.hp <= 0 ? IMPACT.kill.stop : 0), (a.topples ? IMPACT.heavy : IMPACT.light).shake);
  if (victim.kind === 'hero') w.stats.hitsTaken++;
  if (attacker?.kind === 'hero' && id !== 'bash') {
    stoke(w, a.topples ? RULES.furyHeavy : RULES.furyLight);
    envenom(w, victim);
  }

  if ((a.topples || id === 'bash') && (attacker?.kind === 'hero' || blow.mine) && tips(w, victim)) { plunge(w, victim); return; }
  if (victim.hp <= 0) {
    victim.vx = dir * push * 1.3;
    kill(w, victim, 'blade', a.topples);
    return;
  }
  if (victim.kind !== 'hero' && victim.hp < victim.maxHp * 0.3 && victim.hp + damage >= victim.maxHp * 0.3) scare(w, victim, 18);
  if (victim.state === 'surrender') return;

  victim.hitsTaken = victim.sinceHit < RULES.comboWindow ? victim.hitsTaken + 1 : 1;
  victim.sinceHit = 0;

  const holdsFirm = steady || !a.topples && id !== 'bash' && (victim.armor > 0 || (KINDS[victim.kind].sturdy && victim.state === 'attack'));
  if (holdsFirm) return;
  if (victim.combo && a.topples && !blow.mine && !KINDS[victim.kind].beast) {
    if (victim.wise) {
      // Dos veces seguidas, no: esta la aguanta y sigue con lo suyo.
      if (!victim.armor) w.events.push({ type: 'pattern', id: victim.id, shout: '¡Otra vez no!', x: victim.x, z: victim.z });
      victim.armor = 60;
      return;
    }
    victim.wise = true;
  }
  if (set && a.topples && id !== 'bash') {
    // Un mazazo solo lo tumba si le corta un golpe: esperándote, lo aguanta de pie y contesta.
    victim.vx = dir * push;
    victim.cooldown = Math.min(victim.cooldown, 12);
    return;
  }
  if (victim.state === 'drink' && victim.t < RULES.drinkAt) w.events.push({ type: 'spilt', id: victim.id, x: victim.x, z: victim.z });

  release(w, victim);
  victim.vx = dir * push;
  if (a.topples) {
    topple(w, victim);
  } else if (victim.kind !== 'hero' && victim.hitsTaken >= RULES.comboLimit) {
    // Fin del intercambio: sale empujado y vuelve con ganas de devolverla.
    victim.vx = dir * push * 2.4;
    victim.armor = 55;
    victim.hitsTaken = 0;
    victim.cooldown = 0;
    setState(victim, 'stagger', 16);
    if (KINDS[victim.kind].boss && attacker) {
      // Un jefe no se deja acorralar: al tercer golpe te aparta de un empellón.
      setState(attacker, 'stagger', 28);
      attacker.vx = -dir * 12;
      w.events.push({ type: 'shove', id: attacker.id, x: attacker.x, z: attacker.z });
    }
  } else {
    setState(victim, 'stagger', a.stun ?? (victim.kind === 'hero' ? 22 : 24));
  }
}

/** Una puerta no se aturde ni se asusta: solo cede. */
function batter(w: World, gate: Fighter, { id, attacker, fromX }: Blow): void {
  if (!attacker) return;
  const mine = attacker.kind === 'hero';
  const arm = WEAPONS[w.weapon];
  const big = id === 'heavy' || id === 'leap';
  const damage = !mine ? 3 : big ? heft(w, id) * Math.max(arm.damage, arm.shieldDamage * 0.6) : heft(w, id) * RULES.gateLight * arm.damage;
  if (mine) impact(w, big ? 9 : 3, big ? 9 : 2);
  crack(w, gate, damage, (gate.x + fromX) / 2, attacker.z);
}

/** Lo que le quita un golpe a la puerta, venga de donde venga. */
export function crack(w: World, gate: Fighter, damage: number, x: number, z: number): void {
  gate.hp -= damage;
  gate.sinceHit = 0;
  w.events.push({ type: 'thud', id: gate.id, x, z });
  if (gate.hp > 0) return;
  gate.hp = 0;
  setState(gate, 'dead');
  w.events.push({ type: 'gateBreak', id: gate.id, x: gate.x, z: 55 });
  impact(w, 14, 18);
}

/** Busca a quién alcanza el golpe en curso este fotograma. */
export function resolveAttack(w: World, f: Fighter, targets: Fighter[]): void {
  if (f.state !== 'attack' || !f.attack) return;
  const id = f.attack;
  if (ATTACKS[id].ranged) return;
  const { windup, active } = timing(w, f, id);
  // Lo que da contra el suelo suena al dar; lo demás silba justo antes.
  const lead = id === 'drop' || id === 'hammer' ? 0 : Math.min(RULES.swingLead, windup - 1);
  if (f.t === windup - lead) w.events.push({ type: 'swing', id: f.id, attack: id, x: f.x, z: f.z });
  if (f.t < windup || f.t >= windup + active) return;
  for (const v of targets) {
    if (f.hitIds.includes(v.id) || isGone(v) || v.safe > 0) continue;
    if (v.state === 'kneel' || v.state === 'down' || v.state === 'held') continue;
    // En pleno salto, los tajos pasan por debajo.
    if (v.kind === 'hero' && v.lift > 40) continue;
    // El filo no busca a quien ya se ha rendido, salvo que vaya a por él.
    if (f.kind === 'hero' && v.state === 'surrender' && w.aim !== v.id) continue;
    const { around } = ATTACKS[id];
    const ahead = around ? Math.abs(v.x - f.x) : (v.x - f.x) * f.facing;
    if (ahead < -14 || ahead > specOf(w, f, id).reach || Math.abs(v.z - f.z) > (around ?? (f.kind === 'hero' ? RULES.heroDepth : RULES.depth))) continue;
    f.hitIds.push(v.id);
    strike(w, f, v, id);
    if (f.state !== 'attack') return;
  }
}

/** Inercia, fricción y contadores que corren en cualquier estado. */
export function tick(f: Fighter): void {
  f.t++;
  f.sinceHit++;
  if (f.lift > 0 && isGone(f)) f.lift = Math.max(0, f.lift - 7);
  if (f.armor > 0) f.armor--;
  if (f.safe > 0) f.safe--;
  if (f.bare > 0) f.bare--;
  f.x += f.vx;
  f.z = Math.min(DEPTH, Math.max(0, f.z + f.vz));
  const friction = f.state === 'down' || f.state === 'dead' ? 0.9 : 0.8;
  f.vx *= friction;
  f.vz *= friction;
  if (Math.abs(f.vx) < 0.05) f.vx = 0;
  if (Math.abs(f.vz) < 0.05) f.vz = 0;
  if (f.state === 'stagger' && f.t >= f.duration) {
    setState(f, 'idle');
    if (f.kind === 'hero') f.safe = Math.max(f.safe, RULES.safeAfterHit);
  }
  if (f.state === 'down' && f.t >= f.duration) {
    f.thrown = false;
    f.safe = f.kind === 'hero' ? 40 : 12;
    setState(f, 'idle');
  }
}
