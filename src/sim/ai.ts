import { ATTACKS, KINDS, RULES } from './tuning';
import type { AttackId, Fighter, Kind, World } from './types';
import { createFighter, DEPTH, hurt, impact, isFighting, isFree, isGone, mercyOf, random, setState, startAttack, timing } from './fighter';
import { unleash } from './magic';
import { callArrows } from './assault';
import { isClement, rally } from './palace';
import { drift, grope, isHeadless } from './severed';
import { unmask, WAYS } from './beasts';
import { drill } from './lessons';
import { watch } from './stealth';
import { beatOf, isTaught, nextPattern, type Pattern } from './patterns';
import { dueKnack, graspFor, jumpFor, KNACK_FROM, prayerFor, toRaise } from './knacks';
import { armless, expose, scatter, split } from './tricks';
import { mark, marked, isHeartless } from './goals';
import { laneOpen, moveOn, post, waits, wayOf } from './tactics';

export function walk(f: Fighter, dx: number, dz: number, speed: number): void {
  const len = Math.hypot(dx, dz);
  if (len < 3) {
    if (f.state === 'walk') setState(f, 'idle');
    return;
  }
  const s = Math.min(speed, len);
  const mx = (dx / len) * s;
  const mz = (dz / len) * s * 0.7;
  f.x += mx;
  f.z = Math.min(DEPTH, Math.max(0, f.z + mz));
  f.walked += Math.hypot(mx, mz) * (Math.sign(mx || 1) === f.facing ? 1 : -1);
  if (f.state !== 'walk') setState(f, 'walk');
}

function chooseAttack(w: World, f: Fighter, dist: number): AttackId {
  const roll = random(w);
  if (f.calls) return 'signal';
  switch (f.kind) {
    // Los jefes arriesgan más con el golpe grande cuando van perdiendo.
    case 'captain': case 'outlaw': case 'usurper': return roll < (f.hp < f.maxHp * 0.5 ? 0.45 : 0.3) ? 'execute' : 'cut';
    case 'chief': return dist > 190 ? 'throwKnife' : roll < 0.28 ? 'execute' : 'cut';
    case 'priest': return dist < 115 ? 'stab' : 'serpents';
    case 'lieutenant': case 'warlord': return roll < (f.hp < f.maxHp * 0.5 ? 0.4 : 0.25) ? 'execute' : 'cut';
    case 'knight': return roll < 0.35 ? 'execute' : 'pierce';
    case 'ape': return dist < 150 && roll < 0.55 ? 'chop' : roll < 0.78 ? 'pound' : 'smash';
    case 'general': case 'overlord': return f.stage >= 1 && roll > 0.86 ? 'signal' : roll < (f.hp < f.maxHp * 0.5 ? 0.42 : 0.3) ? 'execute' : 'cut';
    case 'sorcerer': return f.illusion || roll < 0.5 ? 'bolt' : 'eruption';
    case 'warlock': return roll < 0.4 ? 'bolt' : roll < 0.72 ? 'serpents' : 'eruption';
    default: return KINDS[f.kind].attacks[0]!;
  }
}

function newCooldown(w: World, f: Fighter): number {
  const [min, max] = f.calls ? RULES.hornEvery : KINDS[f.kind].cooldown;
  // Sin el Corazón, Yara se queda sin trucos y ataca con lo que tiene, más deprisa.
  const pace = f.illusion ? 1.8 : f.kind === 'sorcerer' && isHeartless(w) ? 0.55 : f.mood === 'doubt' ? 1.7 : KINDS[f.kind].boss && f.hp < f.maxHp * 0.5 ? 0.65 : 1;
  // El sacerdote deja respirar mientras los suyos te tienen ocupado.
  const helped = f.kind === 'priest' && w.foes.some((o) => o !== f && isFighting(o));
  // Sin escudo, las flechas pesan más: el arquero tira menos mientras otros te tienen ocupado.
  const crossfire = f.kind === 'archer' && !f.ally && !w.setup.veteran && w.foes.some((o) => KINDS[o.kind].keeps === undefined && o.aware && isFighting(o) && !isGone(o));
  const rest = KINDS[f.kind].boss ? 1 + RULES.mercy.rest * mercyOf(w) : 1;
  // La dificultad es cosa de los enemigos: tus compañeros pelean siempre igual. Y quien tira de lejos no aprieta más mientras hay un jefe.
  const cover = KINDS[f.kind].keeps !== undefined && !KINDS[f.kind].boss && w.foes.some((o) => o !== f && KINDS[o.kind].boss && isFighting(o) && !isGone(o));
  const haste = f.ally ? 1 : cover ? Math.max(1, w.tuning.foeRest) : w.tuning.foeRest;
  return Math.round((min + random(w) * (max - min)) * pace * rest * haste * (helped ? 2.2 : crossfire ? 1.5 : 1));
}

/** Los buenos esgrimistas leen al héroe y levantan la espada ante golpes ligeros. */
function guards(w: World, f: Fighter): boolean {
  const h = w.hero;
  const chance = KINDS[f.kind].guards;
  if (!chance || f.engaged > 0 || f.cooldown <= 0) return false;
  return h.state === 'attack' && h.attack === 'light' && h.t < 3 && Math.abs(h.x - f.x) < 150 && random(w) < chance;
}

/** Un refuerzo entra en la pelea en curso. */
export function join(w: World, kind: Kind, x: number, z: number): Fighter {
  const f = createFighter(w.nextId++, kind, x, z, w.encounter);
  f.baseMorale = f.morale = f.baseMorale * (w.setup.morale[KINDS[kind].side!] ?? 1);
  f.facing = w.hero.x >= x ? 1 : -1;
  f.cooldown = 50;
  w.foes.push(f);
  return f;
}

function raise(w: World, n: number): void {
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const x = Math.min(w.lockX + 880, Math.max(w.lockX + 80, w.hero.x + side * (190 + random(w) * 120)));
    const u = join(w, 'undead', x, random(w) * DEPTH);
    u.risen = true; // Los invocados no se levantan otra vez.
    setState(u, 'down', 70 + i * 20);
    w.events.push({ type: 'summon', id: u.id, x: u.x, z: u.z });
  }
}

/** Los que han caído vuelven a ponerse en pie, fueran de quien fueran. */
export function raiseFallen(w: World, n: number): void {
  const fallen = [...w.allies, ...w.foes].filter((f) => f.state === 'dead' && !KINDS[f.kind].still && f.kind !== 'undead' && f.x > w.lockX + 40 && f.x < w.lockX + 920).slice(0, n);
  for (const [i, c] of fallen.entries()) {
    const u = join(w, 'undead', c.x, c.z);
    u.risen = true;
    setState(u, 'down', 60 + i * 20);
    // El cuerpo es el mismo: ya no queda tendido.
    setState(c, 'gone');
    w.events.push({ type: 'summon', id: u.id, x: u.x, z: u.z });
  }
  raise(w, n - fallen.length);
}

function blink(w: World, f: Fighter): void {
  w.events.push({ type: 'blink', id: f.id, x: f.x, z: f.z });
  const left = w.hero.x - w.lockX > 480;
  f.x = w.lockX + (left ? 120 + random(w) * 120 : 720 + random(w) * 120);
  f.z = random(w) * DEPTH;
  f.facing = w.hero.x >= f.x ? 1 : -1;
  // En el hechicero, `post` guarda cuándo fue el último salto.
  f.post = w.frame;
  f.cooldown = Math.max(f.cooldown, 30);
  setState(f, 'idle');
  w.events.push({ type: 'blink', id: f.id, x: f.x, z: f.z });
}

/** Lo que los jefes hacen al ir perdiendo. */
function bossTurn(w: World, f: Fighter): void {
  if (f.illusion) return;
  const left = f.hp / f.maxHp;
  if (f.kind === 'chief' && f.stage === 0 && left < 0.55) {
    f.stage = 1;
    w.events.push({ type: 'summon', id: f.id, x: f.x, z: f.z });
    join(w, 'bandit', w.lockX - 60, 25);
    join(w, 'bandit', w.lockX + 1020, 85);
  } else if (f.kind === 'lieutenant') {
    if ((f.stage === 0 && left < 0.7) || (f.stage === 1 && left < 0.35)) {
      f.stage++;
      w.events.push({ type: 'howl', id: f.id, x: f.x, z: f.z });
      join(w, 'wolf', w.lockX - 60, 25);
      if (!w.setup.fewerFoes) join(w, 'wolf', w.lockX + 1020, 85);
    }
  } else if (f.kind === 'warlord' || f.kind === 'knight') {
    if (f.stage === 0 && left < 0.5) {
      f.stage = 1;
      w.events.push({ type: 'summon', id: f.id, x: f.x, z: f.z });
      join(w, f.kind === 'knight' ? 'soldier' : 'clansman', w.lockX + 1020, 85);
    }
  } else if (f.kind === 'general' || f.kind === 'overlord') {
    if (f.stage === 0 && left < 0.75) { f.stage = 1; f.post = w.frame - 300; }
    else if (f.stage === 1 && left < 0.5) {
      f.stage = 2;
      w.events.push({ type: 'summon', id: f.id, x: f.x, z: f.z });
      const kind = f.kind === 'overlord' ? 'torcher' : 'merc';
      join(w, kind, w.lockX - 60, 25);
      if (!w.setup.fewerFoes) join(w, kind, w.lockX + 1020, 85);
    } else if (f.stage === 2 && left < 0.25) f.stage = 3;
    // En el general, `post` guarda cuándo cayó la última lluvia de flechas.
    else if (f.kind === 'overlord' && f.stage >= 1 && w.frame - f.post > (f.stage >= 3 ? 330 : 460)) {
      f.post = w.frame;
      w.events.push({ type: 'signal', id: f.id, x: f.x, z: f.z });
      callArrows(w, f.stage + 2);
    }
  } else if (f.kind === 'outlaw') {
    if (f.stage === 0 && left < 0.55) {
      f.stage = 1;
      w.events.push({ type: 'summon', id: f.id, x: f.x, z: f.z });
      // Por la puerta atrancada no entra nadie.
      if (!marked(w, 'puerta2')) join(w, 'bandit', w.lockX - 60, 85);
      if (!w.setup.fewerFoes) join(w, 'bandit', w.lockX + 1020, 25);
    }
  } else if (f.kind === 'warlock') {
    if ((f.stage === 0 && left < 0.8) || (f.stage === 1 && left < 0.55) || (f.stage === 2 && left < 0.3)) {
      f.stage++;
      if (!marked(w, 'altar')) raiseFallen(w, w.setup.fewerFoes ? 1 : 2);
      blink(w, f);
    } else if (w.frame - f.post > 230 && Math.abs(w.hero.x - f.x) < 150) blink(w, f);
  } else if (f.kind === 'usurper') {
    if (f.stage === 0 && left < 0.7) {
      f.stage = 1;
      w.events.push({ type: 'summon', id: f.id, x: f.x, z: f.z });
      if (isClement(w)) { rally(w, w.lockX - 60, 25); if (!w.setup.fewerFoes) rally(w, w.lockX + 1020, 85); } else {
        join(w, 'guard', w.lockX - 60, 25);
        if (!w.setup.fewerFoes) join(w, 'guard', w.lockX + 1020, 85);
      }
    } else if (left < 0.5) unmask(w, f);
  } else if (f.kind === 'priest') {
    if (f.stage === 0 && left < 0.65) { f.stage = 1; raise(w, 2); }
    else if (f.stage === 1 && left < 0.3) { f.stage = 2; raise(w, 1); }
  } else if (f.kind === 'sorcerer') {
    if (f.stage === 0 && left < 0.75) { f.stage = 1; blink(w, f); f.cooldown = 40; }
    else if (f.stage === 1 && left < 0.5) { f.stage = 2; raise(w, w.setup.fewerFoes ? 1 : 2); }
    else if (f.stage === 2 && left < 0.28) { f.stage = 3; blink(w, f); }
    else if (w.frame - f.post > 210 && Math.abs(w.hero.x - f.x) < 150) blink(w, f);
  }
}

/** A quién se enfrenta: al héroe, salvo que un aliado le quede más a mano. */
function preyOf(w: World, f: Fighter): Fighter {
  const now = f.prey ? w.allies.find((a) => a.id === f.prey) : w.hero;
  if (now && !isGone(now) && (f.engaged > 0 || f.state === 'attack')) return now;
  // Hay quien solo viene a tirar el estandarte.
  const flag = f.hunts ? w.allies.find((a) => a.bearer && !isGone(a) && a.safe <= 0) : undefined;
  if (flag) { f.prey = flag.id; return flag; }
  let best = w.hero;
  let least = Infinity;
  for (const c of [w.hero, ...w.allies]) {
    // El estandarte ya clavado no es de nadie: los de Koth van a por quien pelea.
    if (isGone(c) || (c.bearer && c.safe > 0)) continue;
    const crowd = w.foes.filter((o) => o !== f && o.prey === (c === w.hero ? 0 : c.id) && isFighting(o)).length;
    const score = Math.abs(c.x - f.x) + Math.abs(c.z - f.z) + crowd * 110 - (c === w.hero || c.bearer ? 60 : 0) - ((c === w.hero ? 0 : c.id) === f.prey ? 70 : 0);
    if (score < least) { least = score; best = c; }
  }
  f.prey = best === w.hero ? 0 : best.id;
  return best;
}

/** Sigue con el golpe empezado. Devuelve si aún está en ello. */
export function carryOn(w: World, f: Fighter, h: Fighter): boolean {
  if (f.state !== 'attack' || !f.attack) return false;
  const { windup, total } = timing(w, f, f.attack);
  if (f.combo) return playOn(w, f, h);
  if (ATTACKS[f.attack].ranged && f.t === windup) unleash(w, f, h);
  if (f.attack === 'burn' && f.t === windup) scorch(w, f);
  if (f.t < total) return true;
  // El tajo de los jefes encadena con un barrido si su presa sigue cerca.
  if (f.attack === 'cut' && Math.abs(h.x - f.x) < 170 && Math.abs(h.z - f.z) < 40 && random(w) < 0.65) {
    f.facing = h.x >= f.x ? 1 : -1;
    startAttack(w, f, 'sweep');
    return true;
  }
  f.engaged = 0;
  f.cooldown = newCooldown(w, f);
  setState(f, 'idle');
  moveOn(w, f, h);
  return true;
}

/** Desde dónde se empieza cada serie: una embestida, de lejos. */
const START: Partial<Record<AttackId, number>> = { charge: 400, throwKnife: 340, signal: 250, pound: 330 };
const startReach = (id: AttackId): number => START[id] ?? ATTACKS[id].reach * 0.9;

/** Empieza la serie que toca. */
export function openPattern(w: World, f: Fighter): void {
  begin(w, f, nextPattern(f, isHeartless(w)), w.hero);
  if (f.combo!.beats[0]!.mirror) split(w, f);
}

/** Empieza esta, sea de un jefe o el truco de uno cualquiera. */
export function begin(w: World, f: Fighter, p: Pattern, h: Fighter): void {
  f.combo = p;
  f.beat = 0;
  f.turn++;
  f.since = w.frame;
  startBeat(w, f, h);
  w.events.push({ type: 'pattern', id: f.id, shout: p.shout, x: f.x, z: f.z });
}

function startBeat(w: World, f: Fighter, h: Fighter): void {
  const { attack, go } = beatOf(f)!;
  startAttack(w, f, attack);
  const side = h.x >= f.x ? 1 : -1;
  // `drift` guarda hacia dónde salta. Contra la pared no puede saltar atrás: te pasa por encima.
  const fits = (x: number): boolean => x > w.lockX + 50 && x < w.lockX + 910;
  if (go === 'away' && Math.abs(h.x - f.x) > 260) { f.drift = 0; return; }
  const back = go === 'away' && fits(f.x - side * 120);
  f.drift = !go ? 0 : back ? -side : Math.abs(h.x - f.x) < 170 && fits(h.x + side * 100) ? side : 0;
}

/** Cruza o salta atrás en los primeros fotogramas de armar el golpe. Devuelve si aún va. */
function leapTo(f: Fighter, h: Fighter): boolean {
  const go = beatOf(f)?.go;
  if (!go || !f.drift || f.t > RULES.goFor) return false;
  const past = (h.x - f.x) * f.drift > 0 || go === 'past';
  if (past && (f.x - h.x) * f.drift > (KINDS[f.kind].boss ? 96 : 78)) { if (!KINDS[f.kind].boss) f.flank = f.drift > 0 ? 1 : -1; f.drift = 0; return false; }
  f.x += f.drift * (past ? RULES.goSpeed : RULES.awaySpeed);
  return true;
}

/** Un rezo que nadie corta: se cura y levanta a otro. El de un cultista solo levanta a uno que haya caído. */
function answered(w: World, f: Fighter): void {
  if (!KINDS[f.kind].boss) {
    const c = toRaise(w);
    if (!c) return;
    const u = join(w, 'undead', c.x, c.z);
    u.risen = true;
    setState(u, 'down', 50);
    setState(c, 'gone');
    w.events.push({ type: 'summon', id: u.id, x: u.x, z: u.z });
    return;
  }
  f.hp = Math.min(f.maxHp, f.hp + f.maxHp * RULES.chantHeals);
  w.events.push({ type: 'mend', id: f.id, x: f.x, z: f.z });
  if (w.foes.filter((o) => o.kind === 'undead' && isFighting(o) && !isGone(o)).length < RULES.chantDead) raise(w, 1);
}

/** Sigue con la serie: arma, corrige, da, y al siguiente. Al acabar sin haberte dado, queda vendido. */
function playOn(w: World, f: Fighter, h: Fighter): boolean {
  const combo = f.combo!;
  const { feint, chant, waits: thrown, run } = beatOf(f)!;
  const { ranged } = ATTACKS[f.attack!];
  const { windup, active, total } = timing(w, f, f.attack!);
  const next = f.beat < 0 ? undefined : combo.beats[f.beat + 1];
  if (chant && f.t === windup) answered(w, f);
  if (ranged && f.t === windup) { unleash(w, f, h); if (thrown) w.events.push({ type: 'bare', id: f.id, x: f.x, z: f.z }); }
  if (leapTo(f, h)) { f.facing = h.x >= f.x ? 1 : -1; return true; }
  if (combo.blind) {
    // Avanza por donde iba, estés o no.
    const far = (h.x - f.x) * f.facing - ATTACKS[f.attack!].reach * 0.6;
    if (f.t < windup - RULES.beatLock && far > 0 && f.attack !== 'charge') f.x += f.facing * Math.min(RULES.beatStep, far);
  } else if (f.t < windup - RULES.beatLock && !['down', 'finish'].includes(h.state)) {
    // Mientras arma el golpe te sigue; al final ya no corrige, y por ahí se le escapa.
    f.facing = h.x >= f.x ? 1 : -1;
    const far = Math.abs(h.x - f.x) - ATTACKS[f.attack!].reach * 0.72;
    // Quien reza no se mueve del sitio.
    if (far > 0 && f.attack !== 'charge' && !chant) f.x += f.facing * Math.min(RULES.beatStep, far);
    if (KINDS[f.kind].keeps === undefined && !chant) f.z += Math.max(-1.3, Math.min(1.3, h.z - f.z));
  }
  // Con el hacha en el aire no puede hacer nada.
  if (thrown && f.t > windup) {
    if (armless(w, f)) { f.bare = Math.max(f.bare, 3); f.t = Math.min(f.t, windup + 14); return true; }
    f.bare = 0;
    f.cooldown = Math.round(newCooldown(w, f) * 0.6);
    f.engaged = 0;
    setState(f, 'idle');
    return true;
  }
  if (run && f.t > windup) {
    const wall = f.x <= w.lockX + 32 || f.x >= w.lockX + 928;
    if (wall) {
      impact(w, 10, 14);
      w.events.push({ type: 'thud', id: f.id, x: f.x + f.facing * 40, z: f.z });
      if (!next) { hurt(w, f, { id: 'pound', fromX: f.x + f.facing, damage: RULES.crashHurt, mine: true }); expose(w, f, combo.open!); return true; }
      f.beat++;
      f.facing = f.facing === 1 ? -1 : 1;
      startBeat(w, f, h);
      return true;
    }
    // Si te arrolla, se para encima.
    if (f.hitIds.includes(h.id) && f.t < windup + active) f.t = windup + active;
  }
  const given = feint !== undefined && f.t >= feint;
  // Lo que se lanza aún tarda en llegar: hasta entonces no se sabe si te ha dado.
  const struck = f.t >= windup + active + (next ? RULES.beatGap : ranged ? 30 : 0);
  if (next && (given || struck)) {
    f.beat++;
    if (!combo.blind) f.facing = h.x >= f.x ? 1 : -1;
    else if (combo.beats[f.beat]!.turns) f.facing = f.facing === 1 ? -1 : 1;
    startBeat(w, f, h);
    return true;
  }
  if (next || !struck) return true;
  f.wise = false;
  scatter(w, f);
  const landed = h.sinceHit <= f.t - windup + 1;
  if (combo.open && !combo.key && f.beat >= 0 && !landed && w.phase === 'fight') {
    // Solo si le has leído la serie entera; si alguno te ha dado, se rehace antes de que puedas aprovecharlo.
    const open = h.sinceHit > w.frame - f.since ? combo.open : Math.round(combo.open * RULES.halfRead);
    expose(w, f, open);
    f.cooldown = Math.round(newCooldown(w, f) * 0.6);
    return true;
  }
  if (f.t < total) return true;
  f.engaged = 0;
  f.cooldown = newCooldown(w, f);
  setState(f, 'idle');
  moveOn(w, f, h);
  return true;
}

const BURN_FROM = 92;

export function scorch(w: World, f: Fighter, by: number = RULES.wardBurn): void {
  const { ward } = w;
  if (!ward || ward.hp <= 0 || Math.abs(ward.x - f.x) > BURN_FROM + 30) return;
  ward.hp = Math.max(0, ward.hp - by);
  if (f.attack === 'burn') ward.fire += RULES.wardFire;
  w.events.push({ type: ward.hp > 0 ? 'wardHit' : 'wardLost', id: f.id, x: ward.x, z: ward.z });
}

/** Carretera adelante con la antorcha, o calle arriba con el aviso. Solo se para si le pegas, y si sale por el otro lado llega antes que tú. Devuelve si corre. */
function dash(w: World, f: Fighter): boolean {
  if (!f.runs || w.phase !== 'fight' || f.sinceHit < 70) return false;
  // Con el aviso en la boca: se le oye al echar a correr.
  if (!w.ward && f.stage === 0) { f.stage = 1; w.events.push({ type: 'warns', id: f.id, x: f.x, z: f.z }); }
  f.facing = 1;
  walk(f, 200, 0, KINDS[f.kind].speed * 1.1);
  if (f.x < w.lockX + 985) return true;
  setState(f, 'gone');
  mark(w, 'paso');
  if (w.ward) w.ward.fire += RULES.roadFire;
  w.events.push({ type: 'slipped', id: f.id, x: f.x, z: f.z });
  return true;
}

/** El incendiario va a lo suyo mientras no le estorben. Devuelve si le toca. */
function torchWard(w: World, f: Fighter, spec: (typeof KINDS)[Kind]): boolean {
  const { ward } = w;
  if (!spec.arson || !ward || ward.hp <= 0 || f.sinceHit < 110) return false;
  const side = f.x < ward.x ? 1 : -1;
  if (Math.abs(ward.x - f.x) > BURN_FROM || Math.abs(ward.z - f.z) > 40) { walk(f, ward.x - side * (BURN_FROM - 12) - f.x, ward.z + (f.id % 3) * 14 - f.z, spec.speed); f.facing = side; return true; }
  f.facing = side;
  if (f.cooldown <= 0) startAttack(w, f, 'burn');
  else if (f.state === 'walk') setState(f, 'idle');
  return true;
}

/** Perdonado, se pone en pie, te mira un momento y se va sin prisa. Los suyos que se rindieron, con él. */
function depart(w: World, f: Fighter): void {
  const t = w.phase === 'end' ? RULES.pardonFrames : w.phaseT - 45;
  f.vx = 0;
  f.exhausted = true;
  if (!KINDS[f.kind].boss) f.yielded = true;
  if (t < RULES.riseAt || f.state === 'down') return;
  if (!isFree(f)) setState(f, 'idle');
  if (t < RULES.leaveAt) return;
  const boss = w.foes.find((o) => KINDS[o.kind].boss && o.mood === 'surrender') ?? f;
  const away: 1 | -1 = boss.x >= w.hero.x ? 1 : -1;
  f.facing = away;
  walk(f, away * 200, 0, 2.5);
}

const reachableNow = (h: Fighter): boolean => !['down', 'finish'].includes(h.state) && h.safe < 10;

export function think(w: World, f: Fighter): void {
  const spec = KINDS[f.kind];
  const pace = spec.speed * (f.ally ? 1 : w.tuning.foeSpeed);
  if (spec.still) return;
  if (w.ending === 'spared' && f.mood === 'surrender') { depart(w, f); return; }
  const own = WAYS[f.kind];
  if (own) { own(w, f); return; }
  if (f.kind === 'severed') { drift(w, f); return; }
  if (isHeadless(f)) { grope(w, f); return; }
  const h = preyOf(w, f);
  const dx = h.x - f.x;
  const dz = h.z - f.z;
  const dist = Math.abs(dx);
  const side: 1 | -1 = dx >= 0 ? 1 : -1;

  if (!f.aware) { watch(w, f); return; }

  // Rendido, no te quita ojo.
  if (f.state === 'surrender') f.facing = side;
  if (carryOn(w, f, h)) return;
  if (f.state === 'block') {
    // Tras parar, abre la guardia y responde.
    if (f.t < 26) return;
    setState(f, 'idle');
    f.stamina = RULES.stamina;
    f.exhausted = false;
    f.cooldown = 0;
    return;
  }
  if (!isFree(f)) return;
  if (f.mood === 'surrender') {
    setState(f, 'surrender');
    return;
  }

  if (f.mood === 'flee') {
    const away: 1 | -1 = f.x < w.camX + 480 ? -1 : 1;
    f.facing = away;
    walk(f, away * 200, 0, spec.speed * 1.45);
    if (f.x < w.camX - 90 || f.x > w.camX + 1050) {
      setState(f, 'gone');
      w.stats.fled++;
    }
    return;
  }

  if (dash(w, f)) return;
  f.facing = side;
  const grasp = w.phase === 'fight' && graspFor(w, f, h);
  if (grasp) { begin(w, f, grasp, h); return; }
  if (f.cooldown > 0) f.cooldown--;
  // La daga huele la sangre: si bebes o te falta el aliento, se decide antes.
  if (f.cooldown > 0 && f.prey === 0 && wayOf(f.kind) === 'flank' && (h.exhausted || h.state === 'drink')) f.cooldown--;
  // Acorralado, el sacerdote muerde: no se le puede machacar en un rincón.
  if (f.kind === 'priest' && dist < 135) f.cooldown = Math.max(0, f.cooldown - 3);
  if (w.phase !== 'fight') {
    if (f.state === 'walk') setState(f, 'idle');
    return;
  }
  // Nadie pelea desde fuera de la pantalla: primero entra.
  if (f.x < w.lockX + 24 || f.x > w.lockX + 936) {
    f.facing = f.x < w.lockX + 480 ? 1 : -1;
    walk(f, f.facing * 100, (h.z - f.z) * 0.3, pace);
    return;
  }
  if (spec.boss) {
    const before = f.x;
    bossTurn(w, f);
    if (f.x !== before || !isFree(f)) return;
  }
  if (drill(w, f, h)) return;
  if (torchWard(w, f, spec)) return;
  if (guards(w, f)) {
    setState(f, 'block');
    return;
  }

  const prayer = reachableNow(h) ? prayerFor(w, f, h) : null;
  if (prayer) { f.stage = 1; begin(w, f, prayer, h); return; }

  // Turnos: solo unos pocos atacan a la vez; el resto acecha. Los de lejos llevan su propia cuenta.
  const far = spec.keeps !== undefined;
  const busy = w.foes.filter((o) => o !== f && o.engaged > 0 && o.prey === f.prey && isFighting(o) && !isGone(o) && (KINDS[o.kind].keeps !== undefined) === far).length;
  // Ni con un jefe delante: a ese hay que aprendérselo.
  const boss = w.foes.some((o) => KINDS[o.kind].boss && isFighting(o) && !isGone(o));
  // La gente de armas de las etapas siguientes viene como mucho de dos en dos: tres a la vez no dejan leer nada.
  const limit = w.falls >= w.tuning.mercyAt && !boss ? 1 : far || boss || w.setup.veteran ? Math.min(2, w.tuning.maxAttackers) : w.tuning.maxAttackers;
  const reachable = reachableNow(h);
  // Mientras un jefe encadena, los demás hacen corro: así se le lee.
  const hush = !spec.boss && f.prey === 0 && w.foes.some((o) => o.combo !== null && KINDS[o.kind].boss && o.prey === 0);
  if (f.engaged === 0 && !hush && f.cooldown <= 0 && busy < limit && reachable && (far || laneOpen(w, f, h, limit))) f.engaged = 1;

  if (far) {
    const jump = jumpFor(w, f, h);
    if (jump) { begin(w, f, jump, h); return; }
    fightFromAfar(w, f, dz, dist, side);
    return;
  }

  if (f.engaged > 0) {
    f.engaged++;
    if (f.engaged > 260) {
      f.engaged = 0;
      f.cooldown = newCooldown(w, f);
      return;
    }
    if (f.kind === 'chief' && !isTaught(f) && f.engaged === 2 && dist > 230 && dist < 520 && Math.abs(dz) < 60 && random(w) < 0.6) {
      startAttack(w, f, 'throwKnife');
      return;
    }
    if (spec.charges && !isTaught(f) && f.engaged === 2 && dist > 210 && dist < 540 && Math.abs(dz) < 34 && random(w) < 0.55) {
      startAttack(w, f, 'charge');
      return;
    }
    if (isTaught(f)) {
      const from = startReach(nextPattern(f).beats[0]!.attack);
      if (dist <= from && Math.abs(dz) <= 12) openPattern(w, f);
      else walk(f, dist <= from ? 0 : dx - side * from * 0.86, dz, pace);
      return;
    }
    const reach = ATTACKS[spec.attacks[0]!].reach;
    const want = reach * 0.78;
    const knack = dueKnack(w, f);
    if (dist <= Math.max(reach * 0.9, (knack && KNACK_FROM[f.kind]) || 0) && Math.abs(dz) <= 12) {
      if (waits(w, f)) { if (f.state === 'walk') setState(f, 'idle'); return; }
      if (knack) { begin(w, f, knack, h); return; }
      f.turn++;
      startAttack(w, f, chooseAttack(w, f, dist));
      return;
    }
    walk(f, dx - side * want, dz, pace);
    return;
  }

  // Acecho: cada uno en su sitio del corro, sin hacer cola ni taparse.
  const at = post(w, f, h);
  if (Math.abs(at.x - f.x) > 22 || Math.abs(at.z - f.z) > 9) walk(f, at.x - f.x, at.z - f.z, pace * at.pace);
  else if (f.state === 'walk') setState(f, 'idle');
}

/** Arqueros y magos: buscan distancia y línea, y sufren si los acorralas. */
function fightFromAfar(w: World, f: Fighter, dz: number, dist: number, side: 1 | -1): void {
  const spec = KINDS[f.kind];
  const inside = Math.min(w.lockX + 900, Math.max(w.lockX + 60, f.x));
  if (f.engaged > 0) {
    f.engaged++;
    const ready = f.kind === 'archer' && !f.calls ? Math.abs(dz) < 14 && dist > 150 : true;
    // Con más holgura que al andar: si no, se planta a un paso de su sitio y no ataca nunca.
    if (Math.abs(f.x - inside) < 6 && (ready || f.engaged > 120)) {
      // Acorralado, el sacerdote apuñala en vez de invocar; pero dos veces seguidas, no.
      const stabs = f.kind === 'priest' && dist < 115 && nextPattern(f).key !== 'chant' && w.frame - f.post > RULES.stabEvery;
      if (isTaught(f) && !stabs) { openPattern(w, f); return; }
      if (stabs) f.post = w.frame;
      startAttack(w, f, chooseAttack(w, f, dist));
      return;
    }
  }
  const keep = spec.keeps!;
  let tx = f.x;
  if (dist < keep * 0.6) tx = f.x - side * 90;
  else if (dist > keep * 1.35) tx = f.x + side * 90;
  tx = Math.min(w.lockX + 900, Math.max(w.lockX + 60, tx));
  const tz = f.kind === 'archer' ? dz : dz * 0.4;
  if (Math.abs(tx - f.x) > 4 || Math.abs(tz) > 10) walk(f, tx - f.x, tz, spec.speed * (f.ally ? 1 : w.tuning.foeSpeed) * (dist < 140 ? 1 : 0.75));
  else if (f.state === 'walk') setState(f, 'idle');
}
