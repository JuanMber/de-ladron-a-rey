import { ATTACKS, DEFAULT_SETUP, KINDS, RULES, WEAPONS, type Tuning, IMPACT } from './tuning';
import type { Begun, Action, Chore, Fighter, Input, Kind, Order, Refusal, Setup, World } from './types';
import { accompany, greet, muster, raise, recruit, regroup, reinforce, troop } from './allies';
import {
  createFighter, DEPTH, impact, isFighting, isFree, isGone, kill, recoverStamina, release,
  resolveAttack, setState, shielded, specOf, spend, startAttack, tick, timing, vanish,
} from './fighter';
import { recoverMorale, scare } from './morale';
import { walk, join, think } from './ai';
import { deploy, separate, yieldTo } from './tactics';
import { LEVELS, type Encounter, type Level, type Spawn } from './levels';
import { stepMagic } from './magic';
import { fly as hurl, shower } from './assault';
import { seep } from './palace';
import { apply, fester, gather, reach, swap } from './items';
import { cry, fly, stoke } from './moves';
import { enrol, firstLesson, teach } from './lessons';
import { alarm, behind } from './stealth';
import { choreAt, hitchAt, pocket, rampart, smoulder, spotsOf, toil } from './chores';
import { hasPurse, isAsleep, isSly, mark, marked, marksBefore, pursue } from './goals';
import { openGate, please, weigh } from './arena';
import { hush, plunge, tips } from './river';
import { returnShots } from './tricks';
import { wildTargets } from './knacks';
import { disband, riot, takeKeys } from './jail';
import { kindle } from './heist';

export const VIEW_W = 960;
/** Dónde queda el héroe en pantalla. */
const LEAD = 400;
/** Cuánto puede correrse la cámara en plena pelea, y a qué distancia del borde empieza. */
const SLIDE = 100;
const SLIDE_FROM = 340;
/** Lo que ocupa el héroe a cada lado: no se le deja más cerca del borde. */
const EDGE = 62;
/** Lo que la cámara cede para que se le vea entero contra el borde: de pie y tumbado, que cae hacia atrás. */
const ROOM = 112;
const ROOM_LYING = 196;
/** A qué distancia aparece en escena un encuentro de sigilo, y cuándo queda atrás. */
const PROWL_FROM = 620;
const PROWL_PAST = 640;

export const NO_INPUT: Readonly<Input> = { x: 0, z: 0, block: false, light: false, heavy: false, dodge: false, grab: false, drink: false, order: false, item: false, cry: false };

/** Las órdenes del rey, en el orden en que pasa la tecla. */
/** Qué orden viene detrás de cada una al pulsar O. */
export const NEXT_ORDER: Readonly<Record<Order, Order>> = { follow: 'charge', charge: 'hold', hold: 'follow' };

/** Dónde se retoma una incursión que se dejó en la pelea `at`: las oleadas que llegan sin moverse se empiezan por la primera. */
export function resumeAt(level: Level, at: number): number {
  let i = Math.min(Math.max(0, Math.floor(at)), level.encounters.length - 1);
  while (i > 0 && level.encounters[i]!.wait) i--;
  return i;
}

export function createWorld(seed: number, tuning: Tuning, level: Level = LEVELS.callejon, setup: Setup = DEFAULT_SETUP, at = 0): World {
  const { weapon, uses, wine } = setup;
  const bag = [...setup.bag];
  const w: World = {
    tuning, level, setup, rng: seed | 0, frame: 0, hitstop: 0, shake: 0, camX: 0, lockX: 0, arena: 0, stalked: false,
    hero: createHero(260, setup), weapon, uses, wine, drunk: 0, webbed: 0, guard: 99, rolled: 99,
    bag, using: null, drops: [], venom: 0, scar: 0, falls: 0, fury: 0, heart: 0,
    foes: [], allies: [], shots: [],
    crowd: 0, tricks: [], order: 'follow', rally: 260, reserve: setup.reserve,
    boulder: null,
    ward: level.ward === undefined ? null : { x: level.ward, z: 8, hp: RULES.wardHp, maxHp: RULES.wardHp, fire: 0 },
    hazards: [], encounter: 0, phase: 'walk', phaseT: 0, ending: null,
    buffer: null, blockHeld: false, aim: null, events: [], nextId: 1, checkpoint: { weapon, uses, wine, ward: RULES.wardHp, reserve: setup.reserve, lost: 0, others: 0, felled: 0, bag: [...bag], venom: 0, scar: 0, fury: 0, spells: 0, drops: [], crowd: 0 },
    stats: { frames: 0, deaths: 0, finished: 0, killed: 0, fled: 0, hitsTaken: 0, robbed: 0, unseen: 0, lost: 0, others: 0, felled: 0, spells: 0, purse: 0 },
    lesson: null,
    spots: spotsOf({ level, setup }), marks: [], goals: {}, effort: {},
  };
  const from = resumeAt(level, at);
  w.marks = marksBefore(setup.marks, from);
  w.hero.hp = w.hero.maxHp = vigour(w);
  if (setup.tutorial && from === 0) w.lesson = firstLesson();
  if (from > 0) {
    const e = level.encounters[from]!;
    w.encounter = from;
    w.hero.x = e.x - (isSly(w) ? PROWL_FROM + 60 : 260);
    w.camX = w.lockX = w.arena = Math.max(0, w.hero.x - LEAD);
    w.rally = w.hero.x;
  }
  if (setup.companion) recruit(w, setup.companion, w.hero.x - 90, 30, true);
  raise(w, w.hero.x - 95);
  // La antorcha que se coló sigue haciendo de las suyas.
  if (w.ward && marked(w, 'paso', from - 1)) w.ward.fire = RULES.roadFire;
  // Lo que ya estaba hecho al volver no se anuncia otra vez: se ve en la lista.
  if (from > 0) pursue(w);
  return w;
}

function createHero(x: number, setup: Setup): Fighter {
  const h = createFighter(0, 'hero', x, 60, -1);
  h.hp = h.maxHp = setup.maxHp;
  return h;
}

/** La vida entera del héroe, con la armadura si se la ha puesto. */
const vigour = (w: World): number => w.setup.maxHp + (marked(w, 'arnes') ? RULES.armourHp : 0);

function setPhase(w: World, phase: World['phase']): void {
  w.phase = phase;
  w.phaseT = 0;
}

/** Los niveles se escriben contra Aquilonia; si el enemigo es Cimmeria, se cambian los soldados. */
export const CLAN: Partial<Record<Kind, Kind>> = { soldier: 'clansman', knight: 'warlord' };

/** Lo que de verdad te espera, con los cambios que trae el mapa. */
function lineup(w: World, e: Encounter): Spawn[] {
  const all = isAsleep(w) ? e.asleep! : e.foes;
  const foes = all.filter((s) => !(w.setup.fewerFoes && s.spare) && !(s.via && marked(w, s.via)));
  return w.setup.against === 'clanes' ? foes.map((s) => ({ ...s, kind: CLAN[s.kind] ?? s.kind })) : foes;
}

function startEncounter(w: World): void {
  const e = w.level.encounters[w.encounter]!;
  const sly = isSly(w);
  const base = e.x - LEAD;
  // Una oleada que llega sin moverse del sitio empieza donde haya acabado la cámara.
  const cam = e.wait && Math.abs(w.lockX - base) <= SLIDE ? w.lockX : base;
  w.checkpoint = { weapon: w.weapon, uses: w.uses, wine: w.wine, ward: w.ward?.hp ?? 0, reserve: w.reserve + troop(w).length, lost: w.stats.lost, others: w.stats.others, felled: w.stats.felled, bag: [...w.bag], venom: w.venom, scar: w.scar, fury: w.fury, spells: w.stats.spells, drops: w.drops.map((d) => ({ ...d })), crowd: w.crowd };
  w.lockX = cam;
  w.arena = base;
  w.rally = w.hero.x;
  muster(w);
  // En clase entra uno solo; el otro, cuando toque.
  const schooling = w.lesson !== null && w.lesson.step !== 'two';
  for (const s of lineup(w, e).slice(0, schooling ? 1 : undefined)) {
    const far = s.far ?? 0;
    const x = sly ? e.x + (s.at ?? 0) : s.from === 'right' ? cam + VIEW_W + 60 + far : cam - 60 - far;
    const f = createFighter(w.nextId++, s.kind, x, s.z, w.encounter);
    const { side, boss, still } = KINDS[s.kind];
    f.baseMorale = f.morale *= side ? w.setup.morale[side] ?? 1 : 1;
    if (boss) f.hp = f.maxHp = f.maxHp * w.setup.bossHp * (s.kind === 'usurper' ? w.tuning.lastBoss : 1);
    f.cooldown = 40 + far / 3;
    if (w.setup.finds && s.carries) f.carries = s.carries;
    if (still) { f.x = e.x + (s.at ?? 0); f.hp = f.maxHp = f.maxHp * w.setup.gate; }
    // Con el aviso ya dado, nadie corre a darlo otra vez.
    if (s.runs && (w.ward || !marked(w, 'paso'))) f.runs = true;
    if (s.calls) f.calls = true;
    if (s.captive) f.captive = true;
    if (s.keys) f.keys = true;
    if (s.hunts) f.hunts = true;
    if (sly) {
      f.aware = false;
      f.dozes = s.dozes === true;
      f.facing = s.looks ?? 1;
      f.patrols = s.patrols ?? false;
    }
    if (schooling) enrol(f);
    w.foes.push(f);
  }
  openGate(w);
  riot(w);
  greet(w);
  const { kept } = w.setup;
  if (kept?.at === w.encounter) {
    unshield(w, kept.broken);
    unhinge(w, kept.door);
    w.falls = Math.max(w.falls, kept.falls);
  }
  w.stalked = w.setup.hunter && e === w.level.encounters.filter((o) => !o.stealth)[1];
  setPhase(w, sly ? 'prowl' : 'fight');
  w.events.push({ type: 'encounter', index: w.encounter });
}

/** Vuelve a empezar el encuentro en el que se cayó. */
/** Los de la alineación entran siempre en el mismo orden; quien vino de refuerzo va detrás. */
const brokenIn = (w: World): number[] =>
  w.foes.filter((f) => f.encounter === w.encounter).flatMap((f, i) => (KINDS[f.kind].shield > 0 && f.shield <= 0 ? [i] : []));

/** El escudo que rompiste, roto se queda. */
function unshield(w: World, broken: readonly number[]): void {
  const foes = w.foes.filter((f) => f.encounter === w.encounter);
  for (const i of broken) if (foes[i] && KINDS[foes[i].kind].shield > 0) foes[i].shield = 0;
}

const doorIn = (w: World): Fighter | undefined => w.foes.find((f) => f.encounter === w.encounter && f.kind === 'gate');

/** Lo que le queda, de cien, a la puerta de esta pelea, si ya le has dado. */
function doorLeft(w: World): number | undefined {
  const g = doorIn(w);
  return g && g.hp < g.maxHp ? Math.max(1, Math.round((g.hp / g.maxHp) * 100)) : undefined;
}

/** Los golpes que ya llevaba la puerta, dados están. */
function unhinge(w: World, door: number | undefined): void {
  const g = doorIn(w);
  if (g && door !== undefined) g.hp = (g.maxHp * door) / 100;
}

/** Lo hecho en la pelea actual, para seguirla otro día. */
export function begun(w: World): Begun {
  // Se va antes de que empiece: vale lo que ya traía.
  if (w.setup.kept?.at === w.encounter && !w.foes.some((f) => f.encounter === w.encounter)) return w.setup.kept;
  const door = doorLeft(w);
  return { broken: brokenIn(w), falls: w.falls + (w.phase === 'dead' ? 1 : 0), ...(door !== undefined && { door }) };
}

export function retry(w: World): void {
  if (w.phase !== 'dead') return;
  const broken = brokenIn(w);
  const door = doorLeft(w);
  w.foes = w.foes.filter((f) => f.encounter !== w.encounter);
  w.shots = [];
  w.hazards = [];
  const e = w.level.encounters[w.encounter]!;
  // Lo que pasó en la pelea que se repite no ha pasado.
  w.marks = marksBefore(w.marks, w.encounter);
  w.effort = {};
  w.boulder = null;
  const x = isSly(w) ? e.x - PROWL_FROM + 60 : e.x;
  w.hero = createHero(x, w.setup);
  w.scar = w.checkpoint.scar;
  w.hero.hp = w.hero.maxHp = Math.max(40, vigour(w) - w.scar);
  w.bag = [...w.checkpoint.bag];
  w.venom = w.checkpoint.venom;
  w.fury = w.checkpoint.fury;
  w.stats.spells = w.checkpoint.spells;
  w.drops = w.checkpoint.drops.map((d) => ({ ...d }));
  w.crowd = w.checkpoint.crowd;
  w.tricks = [];
  w.using = null;
  w.heart = 0;
  w.rolled = 99;
  w.camX = Math.max(0, x - LEAD);
  w.lockX = w.camX;
  w.weapon = w.checkpoint.weapon;
  w.uses = w.checkpoint.uses;
  w.wine = Math.max(1, w.checkpoint.wine);
  w.drunk = 0;
  w.webbed = 0;
  w.buffer = null;
  w.hitstop = 0;
  w.shake = 0;
  w.stats.deaths++;
  if (w.ward) { w.ward.hp = Math.max(RULES.wardHp * 0.6, w.checkpoint.ward); w.ward.fire = 0; }
  w.allies = w.allies.filter((f) => f.companion && !f.guest);
  w.reserve = w.checkpoint.reserve;
  w.stats.lost = w.checkpoint.lost;
  w.stats.others = w.checkpoint.others;
  w.stats.felled = w.checkpoint.felled;
  for (const f of w.allies) { f.hp = f.maxHp; f.x = x - 80; f.engaged = 0; setState(f, 'idle'); }
  raise(w, x - 95);
  w.falls++;
  startEncounter(w);
  unshield(w, broken);
  unhinge(w, door);
}

export function heldFoe(w: World): Fighter | null {
  return w.hero.partner === null ? null : w.foes.find((f) => f.id === w.hero.partner) ?? null;
}

export function canFinish(w: World, f: Fighter): boolean {
  return !KINDS[f.kind].boss && (f.mood === 'surrender' || f.hp <= f.maxHp * WEAPONS[w.weapon].finishAt);
}

/** A quién agarraría el héroe ahora mismo; también sirve para el aviso en pantalla. */
export function grabTarget(w: World): Fighter | null {
  const h = w.hero;
  let best: Fighter | null = null;
  let bestD = Infinity;
  for (const f of w.foes) {
    if (KINDS[f.kind].beast || KINDS[f.kind].still) continue;
    if (isGone(f) || f.state === 'kneel' || f.state === 'down' || f.state === 'held' || f.safe > 0) continue;
    if (f.shield > 0 && f.state !== 'surrender') continue;
    if (KINDS[f.kind].boss && (f.illusion || f.state !== 'stagger') && !hasPurse(w, f)) continue;
    // A quien no te ha visto, solo por la espalda.
    if (!f.aware && !behind(w, f)) continue;
    const ahead = (f.x - h.x) * h.facing;
    if (ahead < -10 || ahead > RULES.grabReach || Math.abs(f.z - h.z) > RULES.heroDepth) continue;
    if (ahead < bestD) { best = f; bestD = ahead; }
  }
  return best;
}

/** Lo que hará la mano si se pulsa ahora: a quien se remata, se roba o se tambalea, primero; si no, lo que haya que abrir o apagar; y si no, a quien esté delante. */
export function handAt(w: World): { foe: Fighter } | { chore: Chore } | null {
  const foe = grabTarget(w);
  const chore = choreAt(w);
  if (chore && (!foe || (foe.aware && !canFinish(w, foe) && !KINDS[foe.kind].boss && foe.state !== 'stagger'))) return { chore };
  return foe && { foe };
}

/** Por qué no se deja agarrar quien está al alcance de la mano; `null` si no hay nadie. */
function refusal(w: World): { foe: Fighter; why: Refusal } | null {
  const h = w.hero;
  const foe = w.foes.find((f) => {
    const ahead = (f.x - h.x) * h.facing;
    return !isGone(f) && f.aware && f.state !== 'down' && f.state !== 'kneel' && ahead > -10 && ahead < RULES.grabReach && Math.abs(f.z - h.z) <= RULES.heroDepth;
  });
  if (!foe) return null;
  const { beast, still, boss } = KINDS[foe.kind];
  if (beast || still) return { foe, why: 'beast' };
  if (foe.shield > 0) return { foe, why: 'shield' };
  return boss ? { foe, why: 'boss' } : null;
}

function startFinish(w: World, foe: Fighter): void {
  const h = w.hero;
  h.partner = foe.id;
  foe.partner = h.id;
  foe.vx = 0;
  setState(foe, 'held');
  setState(h, 'finish', RULES.finishFrames);
  h.safe = RULES.finishFrames + 10;
}

function throwFoe(w: World, foe: Fighter): void {
  const h = w.hero;
  h.partner = null;
  foe.partner = null;
  setState(h, 'stagger', 16);
  foe.hp -= RULES.throwDamage;
  foe.vx = h.facing * 15 * Math.max(0.4, w.tuning.knockback);
  w.events.push({ type: 'throw', id: foe.id, x: foe.x, z: foe.z });
  impact(w, IMPACT.throw.stop, IMPACT.throw.shake);
  if (tips(w, foe)) { plunge(w, foe); return; }
  if (foe.hp <= 0) { kill(w, foe, 'blade'); return; }
  setState(foe, 'down', RULES.downFrames);
  foe.thrown = true;
  foe.hitIds = [foe.id];
}

/** Elige a quién va el golpe: el más cercano hacia donde se mira o, sin dirección pulsada, el que se tenga pegado a la espalda. */
function takeAim(w: World, action: Action, input: Input, leap = 0): void {
  const h = w.hero;
  const reach = leap ? leap - RULES.aimAhead : action === 'grab' ? RULES.grabReach : specOf(w, h, action === 'heavy' ? 'heavy' : 'light').reach;
  let best: Fighter | null = null;
  let bestD = Infinity;
  for (const f of w.foes) {
    if (isGone(f) || f.safe > 6 || ['kneel', 'down', 'held'].includes(f.state)) continue;
    // Agarrar tiene sus propias reglas para quien no te ha visto.
    if (action === 'grab' && !f.aware) continue;
    const ahead = (f.x - h.x) * h.facing;
    const dz = Math.abs(f.z - h.z);
    if (ahead > reach + RULES.aimAhead || (dz > RULES.aimDepth && !KINDS[f.kind].still)) continue;
    if (ahead < -14 && (input.x !== 0 || ahead < -RULES.aimBehind)) continue;
    // Antes quien pelea que quien se ha rendido, y antes el de delante que el de detrás.
    const d = Math.abs(ahead) + dz + (ahead < 0 ? 60 : 0) + (isFighting(f) ? 0 : 400) - (KINDS[f.kind].still ? -200 : 0);
    if (d < bestD) { best = f; bestD = d; }
  }
  w.aim = best?.id ?? null;
  if (best && Math.abs(best.x - h.x) > 14) h.facing = best.x > h.x ? 1 : -1;
}

/** Mientras carga, el héroe da el paso que le falta para llegar. */
function closeIn(w: World): void {
  const h = w.hero;
  const f = w.foes.find((o) => o.id === w.aim);
  if (!f || isGone(f) || KINDS[f.kind].still) return;
  const dz = f.z - h.z;
  if (Math.abs(dz) > 8) h.z += Math.sign(dz) * Math.min(RULES.aimStep, Math.abs(dz) - 8);
  const far = Math.abs(f.x - h.x);
  const reach = h.state === 'attack' ? specOf(w, h, h.attack!).reach : RULES.grabReach;
  const gap = far - reach * (h.state === 'attack' ? RULES.aimStand : 0.78);
  if (gap <= 0 || (f.x - h.x) * h.facing <= 0) return;
  // Si ha apuntado a alguien, llega: el paso se alarga lo justo para que el filo lo alcance.
  const left = h.state === 'attack' ? Math.max(1, timing(w, h, h.attack!).windup - h.t) : Infinity;
  h.x += h.facing * Math.min(gap, Math.max(RULES.aimStep, Math.min(RULES.aimRush, (far - reach * 0.95) / left)));
}

/** De la voltereta se sale cortando o saltando. Se busca a quien esté más cerca, aunque se le haya pasado de largo. */
function spring(w: World, a: 'light' | 'heavy'): void {
  const h = w.hero;
  w.rolled = 99;
  if (Math.abs(h.vx) > 0.5) h.facing = h.vx > 0 ? 1 : -1;
  takeAim(w, a, NO_INPUT, a === 'heavy' ? RULES.leapReach : 0);
  startAttack(w, h, a === 'heavy' ? 'leap' : 'roll');
  if (a === 'heavy') { h.vx = 0; h.vz = 0; }
}

/** Al final de un golpe ya se puede cubrir o rodar; encadenar otro golpe pide acabarlo entero. */
function recovers(w: World, h: Fighter, input: Input, done: number): boolean {
  if (h.exhausted || done < (h.attack === 'light' || h.attack === 'bash' ? w.tuning.cancelLight : w.tuning.cancelHeavy)) return false;
  return w.buffer ? w.buffer.action === 'dodge' : input.block;
}

function heroAct(w: World, input: Input): void {
  const h = w.hero;
  const take = (...allowed: Action[]): Action | null => {
    if (!w.buffer || !allowed.includes(w.buffer.action)) return null;
    const a = w.buffer.action;
    w.buffer = null;
    return a;
  };

  switch (h.state) {
    case 'attack': {
      const { windup, active, total } = timing(w, h, h.attack!);
      if (h.attack === 'leap') { if (h.t < windup) fly(w); else h.lift = 0; } else if (h.t < windup) closeIn(w);
      if (h.attack === 'cry' && h.t === windup) cry(w);
      if (h.t >= windup && h.t < windup + active) h.x += h.facing * specOf(w, h, h.attack!).lunge;
      if (h.t < total && !recovers(w, h, input, (h.t - windup - active) / (total - windup - active))) return;
      setState(h, 'idle');
      break;
    }
    case 'dodge':
      if (h.t >= RULES.rollFrom && !h.exhausted) {
        const a = take('light', 'heavy');
        if (a) { spring(w, a as 'light' | 'heavy'); return; }
      }
      if (h.t < RULES.dodgeFrames) return;
      w.rolled = 0;
      setState(h, 'idle');
      break;
    case 'reach': {
      if (h.t < RULES.grabWindup) closeIn(w);
      if (h.t === RULES.grabWindup) {
        const foe = grabTarget(w);
        if (foe && hasPurse(w, foe)) {
          // La bolsa ya es tuya, pero este lo nota: el primer golpe es para ti.
          mark(w, 'bolsa');
          w.events.push({ type: 'robbed', id: foe.id, x: foe.x, z: foe.z });
          setState(foe, 'stagger', RULES.purseStun);
          alarm(w, foe);
        } else if (foe && !foe.aware) {
          // Una mano en la boca y otra en la bolsa.
          setState(foe, 'out');
          foe.robbed = true;
          w.stats.robbed++;
          w.events.push({ type: 'robbed', id: foe.id, x: foe.x, z: foe.z });
          takeKeys(w, [foe]);
        } else if (foe) {
          h.partner = foe.id;
          foe.partner = h.id;
          foe.engaged = 0;
          foe.vx = 0;
          setState(foe, 'held');
          setState(h, 'grab', RULES.holdFrames);
          w.events.push({ type: 'grab', id: foe.id, x: foe.x, z: foe.z });
          impact(w, 3, 2);
        } else {
          const why = refusal(w);
          const hitch = why ? null : hitchAt(w);
          if (why) w.events.push({ type: 'refused', id: why.foe.id, why: why.why, x: why.foe.x, z: why.foe.z });
          else if (hitch) w.events.push({ type: 'snag', id: h.id, why: hitch.why, x: hitch.at.x, z: hitch.at.z });
        }
        return;
      }
      if (h.t < RULES.grabMiss) return;
      setState(h, 'idle');
      break;
    }
    case 'grab': {
      const foe = heldFoe(w);
      if (!foe) { h.partner = null; setState(h, 'idle'); return; }
      const a = take('grab', 'heavy', 'light');
      if (a && canFinish(w, foe) && !tips(w, foe)) startFinish(w, foe);
      else if (a) throwFoe(w, foe);
      else if (h.t >= h.duration) { release(w, h); setState(h, 'idle'); }
      return;
    }
    case 'finish': {
      const foe = heldFoe(w);
      if (h.t === RULES.finishImpact && foe) {
        w.events.push({ type: 'finisher', id: foe.id, x: foe.x, z: foe.z });
        impact(w, IMPACT.finisher.stop, IMPACT.finisher.shake);
        w.stats.finished++;
        stoke(w, RULES.furyFinish);
        h.partner = null;
        foe.partner = null;
        kill(w, foe, 'finisher');
        foe.vx = h.facing * 2;
      }
      if (h.t >= h.duration) { h.partner = null; setState(h, 'idle'); }
      return;
    }
    case 'drink':
      if (h.t === RULES.drinkAt) {
        w.wine--;
        h.hp = Math.min(h.maxHp, h.hp + RULES.wineHeal);
        w.drunk += RULES.drunkPerDrink;
        w.events.push({ type: 'drink', id: h.id, x: h.x, z: h.z });
        if (isDrunk(w)) w.events.push({ type: 'drunk', id: h.id, x: h.x, z: h.z });
      }
      if (h.t < RULES.drinkFrames) return;
      setState(h, 'idle');
      break;
    case 'toil': {
      // Se deja en cuanto se manda otra cosa: moverse, cubrirse, pegar.
      const busy = !w.buffer && !input.block && Math.hypot(input.x, input.z) <= 0.3;
      if (busy && toil(w)) { h.facing = choreAt(w)!.x >= h.x ? 1 : -1; return; }
      setState(h, 'idle');
      if (busy) return;
      break;
    }
    case 'use':
      if (h.t === RULES.useAt) apply(w);
      if (h.t < RULES.useFrames) return;
      setState(h, 'idle');
      break;
    case 'idle': case 'walk': case 'block': case 'sneak': break;
    default: return;
  }

  if (take('drink')) {
    if (w.wine > 0 && h.hp >= h.maxHp) w.events.push({ type: 'sated', id: h.id, x: h.x, z: h.z });
    else if (w.wine > 0) setState(h, 'drink');
    else w.events.push({ type: 'noWine', id: h.id, x: h.x, z: h.z });
    return;
  }
  if (take('item')) { reach(w); return; }
  if (take('cry')) {
    if (w.fury >= 100) { w.aim = null; startAttack(w, h, 'cry'); } else w.events.push({ type: 'notYet', id: h.id, x: h.x, z: h.z });
    return;
  }
  const calm = w.phase === 'walk' || w.phase === 'prowl';
  const guarded = input.block || w.guard < RULES.bashAfter;
  const fresh = w.rolled++ < RULES.rollAfter;
  if (h.state === 'block') w.guard = 0; else w.guard++;
  if (!h.exhausted) {
    const a = take('light', 'heavy', 'dodge', 'grab');
    if (a) {
      if (fresh && !input.block && (a === 'light' || a === 'heavy')) { spring(w, a); return; }
      w.rolled = 99;
      const hand = a === 'grab' ? handAt(w) : null;
      if (hand && 'chore' in hand) { setState(h, 'toil'); return; }
      if (a !== 'dodge' && input.x !== 0) h.facing = input.x > 0 ? 1 : -1;
      if (a !== 'dodge') takeAim(w, a, input);
      if (a === 'light' && shielded(w) && guarded) startAttack(w, h, 'bash');
      else if (a === 'heavy' && w.setup.veteran && guarded) { w.aim = null; startAttack(w, h, 'whirl'); }
      else if (a === 'light') {
        h.swing = w.frame - h.swungAt < 45 ? (h.swing + 1) % 3 : 0;
        h.swungAt = w.frame;
        startAttack(w, h, 'light');
      } else if (a === 'heavy') startAttack(w, h, 'heavy');
      else if (a === 'grab') { spend(w, h, RULES.grabCost); setState(h, 'reach'); }
      else {
        spend(w, h, RULES.dodgeCost * w.setup.dodgeCost);
        const len = Math.hypot(input.x, input.z);
        // Sin dirección, la esquiva es un paso atrás.
        h.vx = (len > 0.2 ? input.x / len : -h.facing) * RULES.dodgeSpeed;
        h.vz = (len > 0.2 ? input.z / len : 0) * RULES.dodgeSpeed * 0.6;
        setState(h, 'dodge');
        w.webbed = Math.max(0, w.webbed - RULES.webShake);
        w.events.push({ type: 'dodge', id: h.id, x: h.x, z: h.z });
      }
      return;
    }
    if (input.block && (!calm || w.setup.veteran)) {
      if (h.state !== 'block') setState(h, 'block');
      if (Math.abs(input.x) > 0.5) h.facing = input.x > 0 ? 1 : -1;
      return;
    }
  }

  // Borracho: los pies van por su cuenta.
  const sway = isDrunk(w) ? 0.75 : 0;
  const ix = input.x + Math.sin(w.frame * 0.043) * sway * 0.6;
  const iz = input.z + Math.sin(w.frame * 0.031 + 1) * sway;
  const len = Math.hypot(ix, iz);
  const sneaking = calm && input.block && !w.setup.veteran;
  if (sneaking && Math.hypot(input.x, input.z) <= 0.2) {
    if (h.state !== 'sneak') setState(h, 'sneak');
    return;
  }
  if (len > 0.2 && Math.hypot(input.x, input.z) > 0.2) {
    const speed = (sneaking ? RULES.sneakSpeed : KINDS.hero.speed * w.setup.pace * (h.exhausted ? 0.55 : 1) * (w.webbed > 0 ? RULES.webPace : 1)) * Math.min(1, len);
    const mx = (ix / len) * speed;
    const mz = (iz / len) * speed * 0.65;
    h.x += mx;
    h.z = Math.min(DEPTH, Math.max(0, h.z + mz));
    if (Math.abs(input.x) > 0.2) h.facing = input.x > 0 ? 1 : -1;
    h.walked += Math.hypot(mx, mz);
    const gait = sneaking ? 'sneak' : 'walk';
    if (h.state !== gait) setState(h, gait);
  } else if (h.state !== 'idle') setState(h, 'idle');
}

export const isDrunk = (w: World): boolean => w.drunk > RULES.drunkAt;

function dodgeGlide(h: Fighter): void {
  if (h.state !== 'dodge') return;
  // Mantiene el impulso durante el tramo invulnerable y luego frena.
  if (h.t < 12) { h.vx /= 0.8; h.vz /= 0.8; }
  if (h.t >= RULES.dodgeSafe[0] && h.t <= RULES.dodgeSafe[1]) h.safe = Math.max(h.safe, 2); // `tick` resta uno antes de resolver golpes
}

function plough(w: World): void {
  for (const f of w.foes) {
    if (!f.thrown || Math.abs(f.vx) < 3) continue;
    for (const o of w.foes) {
      if (f.hitIds.includes(o.id) || !isFighting(o) || o.state === 'down' || o.state === 'held') continue;
      if (Math.abs(o.x - f.x) > 56 || Math.abs(o.z - f.z) > 34) continue;
      f.hitIds.push(o.id);
      o.hp -= 6;
      w.events.push({ type: 'hit', id: o.id, x: o.x, z: o.z, dir: f.vx > 0 ? 1 : -1, damage: 6, heavy: false });
      impact(w, 4, 5);
      if (tips(w, o)) { plunge(w, o); continue; }
      if (o.hp <= 0) { kill(w, o, 'blade'); continue; }
      o.vx = f.vx * 0.5;
      setState(o, 'stagger', 34);
    }
  }
}

/** Si el jefe cae a tus pies, das unos pasos atrás: hay que ver a quién perdonas. Devuelve si aún andas. */
function giveRoom(w: World): boolean {
  const h = w.hero;
  const boss = w.foes.find((f) => f.state === 'kneel');
  if (!boss || w.ending) return false;
  const mine = h.x >= boss.x ? 1 : -1;
  // Las criaturas asoman más por delante que un hombre de rodillas.
  const room = RULES.pardonRoom + (KINDS[boss.kind].beast ? 45 : 0);
  const fits = (side: number): boolean => Math.abs(boss.x + side * room - w.camX - VIEW_W / 2) < VIEW_W / 2 - EDGE;
  const side = fits(mine) ? mine : -mine;
  if (side === mine && Math.abs(h.x - boss.x) >= room - 3) return false;
  h.facing = h.x >= boss.x ? -1 : 1;
  walk(h, boss.x + side * room - h.x, 0, KINDS.hero.speed);
  return true;
}

/** Al hechicero no se le perdona: mientras viva, su magia sigue. */
export const canSpare = (w: World): boolean => w.level.boss !== 'sorcerer' && w.level.boss !== 'warlock';

function choose(w: World, input: Input, blockPressed: boolean): void {
  const boss = w.foes.find((f) => f.state === 'kneel');
  // Lo que se pulsó antes de que se arrodillara no decide por ti.
  if (w.phaseT < 45) w.buffer = null;
  if (!boss || w.ending || w.phaseT < 45) return;
  if (w.buffer?.action === 'grab') {
    const h = w.hero;
    w.buffer = null;
    w.ending = 'killed';
    w.phaseT = 45;
    h.facing = boss.x >= h.x ? 1 : -1;
    h.x = boss.x - h.facing * RULES.holdDistance;
    h.z = boss.z;
    startFinish(w, boss);
  } else if (blockPressed && input.block && canSpare(w)) {
    w.ending = 'spared';
    w.phaseT = 45;
    setState(w.hero, 'mercy');
    boss.mood = 'surrender';
    w.events.push({ type: 'mercy', id: boss.id, x: boss.x, z: boss.z });
  }
}

/** Cae el jefe: su magia se deshace y a los suyos se les acaban las ganas. */
function bossFalls(w: World): void {
  w.shots = [];
  w.hazards = [];
  setPhase(w, 'choice');
  for (const f of w.foes) {
    if (isGone(f)) continue;
    if (f.illusion) vanish(w, f);
    else if (f.kind === 'undead') kill(w, f, 'blade', true);
    else scare(w, f, 999);
  }
  release(w, w.hero);
}

/** El cazarrecompensas espera a que los demás te cansen: entra por tu espalda cuando queda uno en pie. */
function ambush(w: World): void {
  if (!w.stalked || w.foes.filter((f) => f.encounter === w.encounter && isFighting(f)).length > 1) return;
  w.stalked = false;
  join(w, 'hunter', w.hero.facing > 0 ? w.lockX - 60 : w.lockX + VIEW_W + 60, 60);
}

/** Registra a los vencidos: solo al ganar la pelea, y una vez por pelea. */
function collect(w: World): void {
  if (w.encounter < w.setup.searched) return;
  let gold = 0;
  for (const f of w.foes) {
    if (f.encounter !== w.encounter || f.robbed || f.overboard || f.state === 'gone' || (f.mood === 'flee' && !isGone(f))) continue;
    gold += (KINDS[f.kind].coins ?? 0) * (f.state === 'surrender' ? 2 : 1);
  }
  if (!gold) return;
  w.stats.purse += gold;
  w.events.push({ type: 'coins', id: w.hero.id, gold, x: w.hero.x, z: w.hero.z });
}

function clearEncounter(w: World, unseen: boolean): void {
  if (unseen) { w.stats.unseen++; mark(w, 'calma'); } else { collect(w); takeKeys(w, w.foes.filter((f) => f.encounter === w.encounter)); }
  if (w.foes.some((f) => f.encounter === w.encounter && f.state === 'surrender')) mark(w, 'perdonado');
  pocket(w);
  weigh(w);
  disband(w);
  w.events.push({ type: 'clear', index: w.encounter, unseen });
  w.hero.hp = Math.min(w.hero.maxHp, w.hero.hp + RULES.breather);
  regroup(w);
  w.falls = 0;
  w.encounter++;
  setPhase(w, 'walk');
}

/** Entre oleadas no se sale del sitio. */
const holding = (w: World): Encounter | null => {
  const next = w.level.encounters[w.encounter];
  return w.phase === 'walk' && next?.wait ? next : null;
};

/** La pelea no se pega al borde: si el héroe se arrima a un lado, el escenario cede un trecho hacia allí. */
function slide(w: World): void {
  // Quieta si hay algo que defender o derribar, y ante los magos: más sitio para retroceder es más sitio para que disparen.
  if (w.ward || w.foes.some((f) => (KINDS[f.kind].still || f.kind === 'sorcerer' || f.kind === 'warlock') && !isGone(f))) return;
  const at = w.hero.x - w.lockX;
  const over = at < SLIDE_FROM ? at - SLIDE_FROM : at > VIEW_W - SLIDE_FROM ? at - VIEW_W + SLIDE_FROM : 0;
  const low = Math.max(0, w.arena - SLIDE);
  const high = Math.min(w.level.width - VIEW_W, w.arena + SLIDE);
  if (over && low < high) w.lockX = Math.min(high, Math.max(low, w.lockX + Math.max(-4, Math.min(4, over * 0.06))));
}

/** Contra el borde, el encuadre se asoma un poco más allá: el héroe se ve entero, también en el suelo. El sitio para pelear no cambia. */
function lean(w: World): number {
  if (w.phase !== 'fight' && w.phase !== 'dead') return 0;
  const h = w.hero;
  const lying = h.state === 'down' || h.hp <= 0;
  const at = h.x - w.lockX;
  // Con alguien encima en el rincón se abre más: caben los dos, también quien te gana la espalda.
  const mobbed = w.foes.some((f) => isFighting(f) && !f.hidden && Math.abs(f.x - h.x) < 170);
  const left = at - (mobbed || (lying && h.facing > 0) ? ROOM_LYING : ROOM);
  const right = at - VIEW_W + (mobbed || (lying && h.facing < 0) ? ROOM_LYING : ROOM);
  return left < 0 ? Math.max(-w.lockX, left) : right > 0 ? Math.min(w.level.width - VIEW_W - w.lockX, right) : 0;
}

/** Hasta dónde se puede desandar: con carros por registrar, lo que ocupaba la pelea de antes. */
const back = (w: World): number => (w.phase === 'walk' && w.spots.some((s) => !marked(w, s.id)) ? Math.max(0, (w.level.encounters[w.encounter - 1]?.x ?? 0) - VIEW_W) : Infinity);

function moveCamera(w: World): void {
  if (w.phase === 'fight') slide(w);
  const target = holding(w) ? w.lockX : w.phase === 'fight' || w.phase === 'dead'
    ? w.lockX
    : Math.max(Math.min(w.camX, back(w)), Math.min(w.level.width - VIEW_W, w.hero.x - LEAD));
  w.camX += (target + lean(w) - w.camX) * 0.1;
}

/** El rey da la orden siguiente; quien aguanta, aguanta aquí. */
function command(w: World): void {
  w.order = NEXT_ORDER[w.order];
  w.rally = w.hero.x;
  w.events.push({ type: 'order', id: w.hero.id, x: w.hero.x, z: w.hero.z });
}

/** Avanza el mundo un fotograma (1/60 s). */
export function step(w: World, input: Input): void {
  w.events = [];
  const blockPressed = input.block && !w.blockHeld;
  w.blockHeld = input.block;
  // Con la guardia puesta, la bolsa no se abre: se cambia lo que hay a mano.
  const turn = input.item && input.block && w.bag.length > 1;
  if (turn) swap(w);
  const pressed: Action | null = input.dodge ? 'dodge' : input.grab ? 'grab' : input.cry && w.setup.king ? 'cry' : input.item && !turn ? 'item' : input.drink ? 'drink' : input.heavy ? 'heavy' : input.light ? 'light' : null;
  if (pressed) w.buffer = { action: pressed, ttl: pressed === 'grab' ? RULES.grabBuffer : pressed === 'drink' ? RULES.drinkBuffer : w.tuning.buffer };
  w.shake = w.shake > 0.2 ? w.shake * 0.88 : 0;

  // La pausa de impacto congela a todos, pero recuerda lo que se pulse.
  if (w.hitstop > 0) { w.hitstop--; return; }
  if (w.buffer && !pressed) {
    // El trago pedido desde el suelo o aturdido espera a que puedas darlo; si aun así se pasa, se dice.
    const thirsty = w.buffer.action === 'drink' && w.hero.hp > 0;
    if (!(thirsty && (w.hero.state === 'stagger' || w.hero.state === 'down')) && --w.buffer.ttl <= 0) {
      if (thirsty) w.events.push({ type: 'cantDrink', id: w.hero.id, x: w.hero.x, z: w.hero.z });
      w.buffer = null;
    }
  }

  w.frame++;
  w.phaseT++;
  if (w.drunk > 0) w.drunk--;
  if (w.webbed > 0) w.webbed--;
  if (w.heart > 0) w.heart--;
  if (w.phase !== 'end') w.stats.frames++;
  const h = w.hero;

  if (input.order && w.setup.king && h.hp > 0 && w.phase !== 'choice' && w.phase !== 'end') command(w);

  if (w.phase === 'choice') {
    choose(w, input, blockPressed);
    if (h.state === 'finish' || h.state === 'attack' || h.state === 'dodge') heroAct(w, NO_INPUT);
    else if (isFree(h) && !giveRoom(w) && h.state !== 'idle') setState(h, 'idle');
  } else if (w.phase !== 'end' && h.hp > 0) heroAct(w, input);
  else if (isFree(h) && h.state !== 'idle') setState(h, 'idle');

  dodgeGlide(h);
  // Si le cortan el salto, cae.
  if (h.lift > 0 && h.attack !== 'leap') h.lift = Math.max(0, h.lift - 11);
  if (h.state !== 'use') w.using = null;
  recoverStamina(w, h);
  tick(h);

  deploy(w);
  for (const f of w.foes) {
    if (isGone(f)) { tick(f); continue; }
    recoverMorale(f);
    think(w, f);
    const attacking = f.state === 'attack' && f.attack;
    if (attacking) {
      const { windup, active } = timing(w, f, attacking);
      if (f.t >= windup && f.t < windup + active) f.x += f.facing * specOf(w, f, attacking).lunge;
    }
    tick(f);
    if (f.state === 'held') {
      f.x = h.x + h.facing * RULES.holdDistance;
      f.z = h.z;
      f.facing = h.facing === 1 ? -1 : 1;
      if (h.partner !== f.id) { f.partner = null; setState(f, 'idle'); }
    }
  }
  separate(w.foes, h);
  plough(w);
  stepMagic(w);
  for (const [i, f] of w.allies.entries()) {
    if (!isGone(f)) {
      accompany(w, f, i);
      if (f.state === 'attack' && f.attack) {
        const { windup, active } = timing(w, f, f.attack);
        if (f.t >= windup && f.t < windup + active) f.x += f.facing * ATTACKS[f.attack].lunge;
      }
    }
    tick(f);
  }
  if (w.allies.length) {
    separate(w.allies);
    // Con el jefe vencido tienen que apartarse del todo, y ya saben hacia dónde.
    if (w.phase !== 'choice') yieldTo(w);
    const open = w.foes.filter(isFighting);
    for (const f of w.allies) resolveAttack(w, f, open);
  }
  if (w.phase === 'fight' && w.phaseT % RULES.reinforceEvery === 0) reinforce(w);
  shower(w);
  hurl(w);
  seep(w);

  const unaware = w.phase === 'prowl' ? w.foes.filter((f) => !f.aware) : [];
  returnShots(w);
  resolveAttack(w, h, w.foes);
  // Un golpe se oye: atacar a quien no te ha visto da la alarma.
  const struck = unaware.find((f) => f.sinceHit === 0 || (f.state === 'dead' && f.t === 0));
  if (struck) alarm(w, struck);
  for (const f of w.foes) resolveAttack(w, f, [h, ...w.allies, ...wildTargets(w, f)]);

  smoulder(w);
  kindle(w);
  rampart(w);
  fester(w);
  gather(w);
  hush(w);
  please(w);

  if (w.phase === 'fight') {
    ambush(w);
    const cam = w.lockX;
    // La cámara va detrás de `lockX`: se cuenta también dónde está ahora, o el héroe asoma por el borde mientras se desliza.
    h.x = Math.min(Math.min(cam, w.camX) + VIEW_W - EDGE, Math.max(Math.max(cam, w.camX) + EDGE, h.x));
    for (const f of w.foes) {
      if (f.encounter !== w.encounter || f.mood === 'flee' || isGone(f)) continue;
      const inside = f.x > cam + 30 && f.x < cam + VIEW_W - 30;
      if (!inside && ['stagger', 'down', 'held', 'surrender', 'kneel', 'attack', 'block'].includes(f.state)) f.x = Math.min(cam + VIEW_W - 30, Math.max(cam + 30, f.x));
    }
    const gate = w.foes.find((f) => KINDS[f.kind].still && !isGone(f));
    for (const f of w.allies) if (w.phaseT > 90 || f.x > cam + 45) f.x = Math.min(cam + VIEW_W - 45, Math.max(cam + 45, f.x));
    if (gate) for (const f of [h, ...w.allies]) f.x = Math.min(gate.x - 66, f.x);
    if (h.hp <= 0 || w.ward?.hp === 0) setPhase(w, 'dead');
    else if (w.foes.some((f) => f.state === 'kneel')) { if (!w.foes.some((f) => KINDS[f.kind].passing && isFighting(f))) bossFalls(w); }
    else if (!w.foes.some((f) => f.encounter === w.encounter && isFighting(f))) clearEncounter(w, false);
  } else if (w.phase === 'walk' || w.phase === 'prowl') {
    h.x = Math.min(w.level.width - 60, Math.max(w.camX + 45, h.x));
    const wave = holding(w);
    if (wave) h.x = Math.min(w.lockX + VIEW_W - 45, Math.max(w.lockX + 45, h.x));
    const next = w.level.encounters[w.encounter];
    if (w.phase === 'walk') {
      if (wave || (next && h.x >= next.x - (isSly(w) ? PROWL_FROM : 0))) { if (w.phaseT > (next?.wait ?? 0)) startEncounter(w); }
    } else if (next && (h.x > next.x + PROWL_PAST || !w.foes.some((f) => f.encounter === w.encounter && !isGone(f)))) {
      // Nadie te vio: o los dejaste durmiendo, o pasaste de largo.
      for (const f of w.foes) if (f.encounter === w.encounter && !isGone(f)) setState(f, 'gone');
      clearEncounter(w, true);
    }
  } else if (w.phase === 'choice' && w.ending && w.phaseT > 45 + (w.ending === 'spared' ? RULES.pardonFrames : 110)) setPhase(w, 'end');

  // Caído también se le ve entero.
  if (w.phase === 'dead') h.x = Math.min(w.camX + VIEW_W - EDGE, Math.max(w.camX + EDGE, h.x));
  moveCamera(w);
  teach(w);
  pursue(w);
}

/** Enemigos que se rindieron y siguen vivos, más el jefe si se le perdonó. */
export function sparedCount(w: World): number {
  return w.foes.filter((f) => f.state === 'surrender' || f.yielded).length + (w.ending === 'spared' ? 1 : 0);
}
