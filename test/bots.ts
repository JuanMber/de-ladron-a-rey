import { ATTACKS, KINDS, RULES, WEAPONS } from '../src/sim/tuning';
import { isFighting, isGone, isRed, timing } from '../src/sim/fighter';
import type { Fighter, Input, World } from '../src/sim/types';
import { canFinish, canSpare, grabTarget, heldFoe, retry, step } from '../src/sim/world';
import { hasPurse, marked } from '../src/sim/goals';
import { choreAt, isLocked, isReady, shadesOf } from '../src/sim/chores';
import { turnsIn } from '../src/sim/stealth';
import { tips } from '../src/sim/river';
import { beatOf, isTaught, isWary } from '../src/sim/patterns';
import { armless } from '../src/sim/tricks';
import { input } from './helpers';

export type Bot = (w: World) => Input;

/** Hasta cuándo quema lo que hay en el suelo. */
const hotFor = (z: World['hazards'][number]): number => (z.kind === 'blaze' ? RULES.hazardWarn + RULES.blazeFor : 60);

const rank = (w: World, f: Fighter): number =>
  Math.abs(f.x - w.hero.x) + (KINDS[f.kind].still ? 3000 : 0) - (w.ward && KINDS[f.kind].arson && f.x > w.lockX ? 1500 : 0) - (f.runs && !w.ward && f.stage > 0 ? 1500 : 0);
const nearest = (w: World): Fighter | null =>
  w.foes.filter((f) => (isFighting(f) && f.state !== 'down' && f.lift < RULES.overhead && !f.hidden) || (f.mood === 'flee' && !isGone(f)))
    .sort((a, b) => rank(w, a) - rank(w, b))[0] ?? null;

const approach = (w: World, f: Fighter, dist: number): Partial<Input> => {
  const dx = f.x - w.hero.x;
  const dz = f.z - w.hero.z;
  const wantX = Math.abs(dx) > dist ? Math.sign(dx) : 0;
  return { x: wantX || (Math.sign(dx) !== w.hero.facing ? Math.sign(dx) * 0.3 : 0), z: Math.abs(dz) > 8 ? Math.sign(dz) : 0 };
};

/** Va hacia el enemigo más cercano y pulsa el golpe ligero sin parar. */
export const masher: Bot = (w) => {
  if (w.phase === 'choice') return input({ grab: true });
  const f = nearest(w);
  if (!f) return input({ x: 1 });
  const close = Math.abs(f.x - w.hero.x) < 100 && Math.abs(f.z - w.hero.z) < 18;
  return input({ ...approach(w, f, 80), light: close && w.frame % 4 === 0 });
};

/** Abusa de un movimiento: voltereta hacia el más cercano y, a media vuelta, `key`. Espera a tener aliento. */
export const roller = (key: 'light' | 'heavy'): Bot => (w) => {
  if (w.phase === 'choice') return input({ grab: true });
  const f = nearest(w);
  if (!f) return input({ x: 1 });
  const h = w.hero;
  const to = Math.sign(f.x - h.x);
  if (h.state === 'dodge') return input({ [key]: h.t === 7, x: to });
  if (h.stamina < (key === 'heavy' ? 63 : 45) || h.exhausted) return input({ x: -to });
  const from = key === 'heavy' ? 300 : 200;
  const near = Math.abs(f.x - h.x) < from && Math.abs(f.z - h.z) < 30;
  return near ? input({ dodge: w.frame % 4 === 0, x: to }) : input(approach(w, f, from - 20));
};

/** Lee cada golpe como lo haría una persona con reflejos normales: reacciona 14 fotogramas tarde. No sabe el truco de ningún jefe. */
export const wary: Bot = (w) => {
  const h = w.hero;
  if (w.phase === 'choice') return input(canSpare(w) ? { block: w.phaseT % 60 > 50 } : { grab: w.phaseT % 60 === 50 });
  if (w.phase === 'walk' && w.wine > 0 && h.hp < h.maxHp * 0.5) return input({ drink: w.frame % 60 === 0 });
  const f = nearest(w);
  // Si lo único que queda está en las sombras o en el techo, espera a que salga.
  if (!f) return input({ x: w.phase === 'fight' ? 0 : 1 });
  const held = heldFoe(w);
  if (held) return input({ grab: h.t > 12 && w.frame % 6 === 0 });

  const fire = w.hazards.find((z) => z.t > 14 && z.t < hotFor(z) && Math.abs(z.x - h.x) < 58 && Math.abs(z.z - h.z) < 34);
  if (fire?.kind === 'arrows' && w.setup.veteran && h.stamina > 25) return input({ block: true });
  if (fire) return input({ x: h.x - w.camX < 200 ? 1 : h.x - w.camX > 760 ? -1 : Math.sign(h.x - fire.x) || 1, z: h.z > 55 ? -1 : 1, dodge: fire.t > 36 && h.state !== 'dodge' });
  const shot = w.shots.find((s) => s.life < 200 && (h.x - s.x) * s.vx > 0 && Math.abs(h.x - s.x) < 130 && Math.abs(s.z - h.z) < 34);
  if (shot) {
    if (shot.kind !== 'bolt') return input({ block: true, x: -Math.sign(shot.vx) });
    return Math.abs(h.x - shot.x) < 70 ? input({ dodge: h.state !== 'dodge', x: -Math.sign(shot.vx) }) : input({ z: h.z > 55 ? -1 : 1 });
  }

  const threat = w.foes.find((o) => {
    if (o.state !== 'attack' || !o.attack || ATTACKS[o.attack].ranged || o.t < 14) return false;
    const { windup, active } = timing(w, o, o.attack);
    return o.t < windup + active && Math.abs(o.x - h.x) < ATTACKS[o.attack].reach + 40 && Math.abs(o.z - h.z) < 34;
  });
  if (threat) {
    const toward = threat.x > h.x ? 1 : -1;
    const left = timing(w, threat, threat.attack!).windup - threat.t;
    if (isRed(threat.attack!)) return left < 8 ? input({ dodge: h.state !== 'dodge', x: -toward, z: h.z > 55 ? -1 : 1 }) : input();
    return input({ block: true, x: toward });
  }
  const crowd = w.foes.some((o) => isFighting(o) && Math.abs(o.x - h.x) < 150 && o.state !== 'down');
  if (h.hp < h.maxHp * 0.4 && w.wine > 0 && !crowd) return input({ drink: w.frame % 30 === 0 });
  if (h.exhausted || h.stamina < 30) return input({ x: -Math.sign(f.x - h.x) * 0.8 });
  const target = grabTarget(w);
  if (target && canFinish(w, target) && isFighting(target)) return input({ grab: w.frame % 8 === 0 });
  const reach = 85 * WEAPONS[w.weapon].reach;
  const close = Math.abs(f.x - h.x) < reach + 15 && Math.abs(f.z - h.z) < 16;
  if (!close) return input(approach(w, f, reach));
  // Contra un jefe, dos golpes y fuera.
  if (isWary(f) && f.bare === 0 && f.state !== 'stagger') return input({ x: Math.abs(f.x - h.x) < 150 ? -Math.sign(f.x - h.x) * 0.6 : 0 });
  if (KINDS[f.kind].boss && f.bare === 0 && f.hitsTaken >= 2 && f.sinceHit < 50) return input({ x: -Math.sign(f.x - h.x) * 0.8 });
  if (f.safe > 0 || f.state === 'down' || f.armor > 0) return input({ x: -Math.sign(f.x - h.x) * 0.5 });
  const heavy = f.shield > 0 || KINDS[f.kind].still || (f.kind === 'undead' && f.hp <= 28) || (f.state === 'stagger' && f.duration > 40);
  return input({ ...approach(w, f, reach), heavy: heavy && w.frame % 10 === 0, light: !heavy && h.stamina > 45 && w.frame % 10 === 0 });
};

/** Se sale de la calle de `z` hacia donde haya más sitio. */
const sidestep = (w: World, z: number, x = 0): Input => input({ x, z: w.hero.z === z ? (z > 55 ? -1 : 1) : w.hero.z < 14 ? 1 : w.hero.z > 96 ? -1 : Math.sign(w.hero.z - z) });

/** Va a por él y le pega, sin mirar nada más. */
const press = (w: World, f: Fighter): Input => {
  const reach = 85 * WEAPONS[w.weapon].reach;
  const close = Math.abs(f.x - w.hero.x) < reach + 10 && Math.abs(f.z - w.hero.z) < 16;
  return input({ ...approach(w, f, reach - 8), light: close && w.hero.stamina > 40 && w.frame % 8 === 0 });
};

/** Quien ya ha aprendido el juego: como `wary`, y además conoce el truco de cada jefe. */
export const reader: Bot = (w) => {
  const h = w.hero;
  const f = w.foes.find((o) => isTaught(o) && isFighting(o));
  const base = wary(w);
  // Quien provoca tras el escudo: se le espera, no se le pega de frente.
  const wall = w.foes.find((o) => !isTaught(o) && beatOf(o)?.bait && isFighting(o) && Math.abs(o.x - h.x) < 170 && Math.abs(o.z - h.z) < 30 && (h.x - o.x) * o.facing > 0);
  if (wall && (base.light || base.heavy)) return input({ block: true, x: Math.sign(wall.x - h.x) });
  if (!f || w.phase !== 'fight' || h.state === 'dodge') return base;
  // El de Brenna es girarse con ella, y eso ya lo hace quien lee los golpes. Cebarse con ella deja la espalda a sus lobos.
  if (f.kind === 'lieutenant') return base;
  const danger = w.hazards.some((z) => z.t > 8 && z.t < hotFor(z) && Math.abs(z.x - h.x) < 58 && Math.abs(z.z - h.z) < 34);
  const beat = beatOf(f);
  const t = f.attack ? timing(w, f, f.attack) : null;
  // Fotogramas que le faltan para soltar el golpe.
  const left = t ? t.windup - f.t : 0;
  const arming = left > 0;
  const away = -Math.sign(f.x - h.x) || 1;

  const axe = w.shots.find((s) => s.kind === 'axe' && Math.abs(s.z - h.z) < 40 && (h.x - s.x) * s.vx > 0 && Math.abs(s.x - h.x) < 330);
  if (axe) return Math.abs(axe.x - h.x) < 70 && Math.abs(axe.z - h.z) < 26 ? input({ dodge: true, z: h.z > 55 ? -1 : 1 }) : sidestep(w, axe.z);
  if (w.shots.some((s) => s.kind === 'axe') && armless(w, f) && !danger) return press(w, f);
  if (danger) return base;

  const orb = w.shots.find((s) => s.kind === 'bolt' && s.owner !== undefined && !s.mine && (h.x - s.x) * s.vx > 0);
  if (orb) {
    const far = Math.abs(orb.x - h.x);
    if (far > 260) return input({ z: Math.abs(orb.z - h.z) > 8 ? Math.sign(orb.z - h.z) : 0 });
    const lead = timing(w, h, 'light').windup * Math.abs(orb.vx) + 60;
    return input({ x: Math.sign(orb.x - h.x) * 0.01, z: Math.abs(orb.z - h.z) > 8 ? Math.sign(orb.z - h.z) : 0, light: far < lead });
  }
  if (f.bare > 0 && !base.dodge && !base.block && !base.grab) return base.light || base.heavy ? base : press(w, f);
  if (!f.combo || !beat || f.t < 14) return base;

  // A un paso, el cuchillo no se ve venir: hay que cubrirse al verle el brazo.
  if (f.kind === 'chief' && f.attack === 'throwKnife' && left < 14 && left > -12) return input({ block: true, x: -away });
  if (f.attack === 'bolt' && !beat.mirror && f.combo.key !== 'return' && arming && left < 30 && Math.abs(f.z - h.z) < 40) return sidestep(w, f.z);
  if (beat.chant && arming) return press(w, f);
  if (beat.mirror && arming && !base.dodge) {
    // Da un rodeo si hay una copia de por medio.
    const copy = w.foes.find((o) => o.illusion && isFighting(o) && Math.abs(o.x - h.x) < 150 && (o.x - h.x) * (f.x - h.x) > 0 && Math.abs(o.x - h.x) < Math.abs(f.x - h.x) && Math.abs(o.z - h.z) < 30);
    return copy ? sidestep(w, copy.z, Math.sign(f.x - h.x)) : press(w, f);
  }
  if (beat.run) return Math.abs(f.z - h.z) < 46 && (!arming || left < 24) ? sidestep(w, f.z) : arming ? input({ x: Math.abs(h.x - w.camX - 480) > 330 ? Math.sign(w.camX + 480 - h.x) : 0 }) : base;
  if (f.combo.key === 'parry' && arming && beat.feint === undefined) return input({ block: left <= 8, x: left < 20 ? -away : 0 });
  if (f.combo.key === 'parry' && beat.feint !== undefined) return input();
  if (f.combo.key === 'arrows' && f.beat === 0) return input({ x: away });
  if (f.combo.key === 'arrows' && arming && left > 8) return input({ x: away });
  if (f.combo.key === 'behind') {
    const behind = (h.x - f.x) * f.facing < 0;
    if (behind) return press(w, f);
    if (f.attack === 'charge') return Math.abs(f.z - h.z) < 46 ? sidestep(w, f.z) : base;
    return Math.abs(f.x - h.x) < 130 && arming && left < 10 ? input({ dodge: true, x: -away }) : left < 10 ? input({ x: away }) : input();
  }
  return base;
};

/** Golpe ligero siempre, y rueda ante cualquier amago sin mirar cuál es: con eso solo no se debería ganar a quien pelea por series. */
export const dodger: Bot = (w) => {
  const h = w.hero;
  if (w.phase === 'choice') return input({ grab: w.phaseT % 60 === 50 });
  const near = (x: number, z: number, r: number): boolean => Math.abs(x - h.x) < r && Math.abs(z - h.z) < 36;
  const from = w.foes.find((o) => o.state === 'attack' && o.attack && !ATTACKS[o.attack].ranged && o.t >= 15 && o.t < timing(w, o, o.attack).windup + 3 && near(o.x, o.z, ATTACKS[o.attack].reach + 45))
    ?? w.shots.find((q) => near(q.x, q.z, 110)) ?? w.hazards.find((q) => q.t > 25 && q.t < 60 && near(q.x, q.z, 60));
  if (from) return input({ dodge: w.frame % 5 === 0, x: h.x < w.camX + 140 ? 1 : h.x > w.camX + 820 ? -1 : -Math.sign(from.x - h.x) || 1 });
  if (h.hp < h.maxHp * 0.4 && w.wine > 0) return input({ drink: w.frame % 30 === 0 });
  if (h.stamina < 40 || h.exhausted) { const f = w.foes.find(isFighting); return input({ x: f ? -Math.sign(f.x - h.x) * 0.8 : 0 }); }
  return masher(w);
};

/** Como `reader`, pero primero intenta robar por la espalda a quien no le ha visto. */
export const thief: Bot = (w) => {
  if (w.phase !== 'prowl') return reader(w);
  const h = w.hero;
  const f = w.foes.filter((o) => !isGone(o) && !o.aware).sort((a, b) => a.x - b.x)[0];
  if (!f) return input({ x: 1 });
  if (f.facing === -1 && !f.dozes && f.x - h.x < 420) return input({ block: true, x: f.x - h.x < 345 ? -1 : 0 });
  if (grabTarget(w) === f) return input({ block: true, grab: w.frame % 8 === 0 });
  const dz = f.z - h.z;
  return input({ block: f.x - h.x < 420, x: f.x - h.x > 55 ? 1 : 0, z: Math.abs(dz) > 6 ? Math.sign(dz) : 0 });
};

/** Ladrón con paciencia: se mueve agachado cuando nadie mira, espera a la sombra cuando alguien se vuelve, y registra lo que tiene a mano. */
export const ghost: Bot = (w) => {
  if (w.phase !== 'prowl') return dutiful(reader)(w);
  const h = w.hero;
  const shades = shadesOf(w);
  const inside = shades.some(([a, b]) => h.x > a + 6 && h.x < b - 6);
  const posts = w.foes.filter((f) => !isGone(f) && !f.aware);
  const wary = posts.filter((f) => !f.dozes && Math.abs(f.x - h.x) < 470 && ((h.x - f.x) * f.facing > 0 || turnsIn(f) < 95));
  const back = shades.filter(([a]) => a < h.x).at(-1);
  if (wary.length) {
    // Ante quien no se mueve no vale esperar: se sigue, pegado a la sombra.
    if (inside || !back) return input({ block: true, x: inside && h.z <= 8 && wary.every((f) => !f.patrols) ? 1 : 0, z: h.z > 6 ? -1 : 0 });
    // A media carrera entre dos sombras: a la que quede más cerca.
    const next = shades.find(([a]) => a > h.x);
    const to = next && next[0] - h.x < h.x - back[1] ? next[0] + 20 : back[1] - 20;
    return input({ block: true, x: Math.sign(to - h.x), z: h.z > 6 ? -1 : 0 });
  }
  if (h.state === 'toil') return input();
  const spot = w.spots.find((s) => !marked(w, s.id) && !isLocked(w, s) && s.of === w.encounter && Math.abs(s.x - h.x) < 60);
  if (spot && choreAt(w)) return input({ grab: w.frame % 8 === 0 });
  const f = posts.filter((o) => o.x > h.x - 20 && o.kind !== 'brute' && (!KINDS[o.kind].boss || hasPurse(w, o))).sort((a, b) => a.x - b.x)[0];
  // Si ya no hay más sala, vuelve a por quien haya dejado atrás.
  if (!f && w.phaseT > 60 * 40 && posts.length) return masher(w);
  if (!f) return input({ block: true, x: 1 });
  if (grabTarget(w) === f) return input({ block: true, grab: w.frame % 8 === 0 });
  const near = f.x - h.x < 130;
  const dz = (near ? f.z : 10) - h.z;
  return input({ block: true, x: f.x - h.x > 55 ? 1 : 0, z: Math.abs(dz) > 6 ? Math.sign(dz) : 0 });
};

/** Va a por los objetivos: registra lo que brilla en cuanto puede y apaga lo que arde; lo demás, como `by`. */
export const dutiful = (by: Bot): Bot => (w) => {
  const h = w.hero;
  if (h.state === 'toil') return input();
  if (w.phase === 'walk') {
    const spot = w.spots.find((s) => isReady(w, s) && s.of < w.encounter + (w.level.encounters[w.encounter]?.stealth ? 0 : 1) && Math.abs(s.x - h.x) < 1000);
    if (spot) {
      const [dx, dz] = [spot.x - h.x, spot.z - h.z];
      if (Math.abs(dx) < 30 && Math.abs(dz) < 20) return input({ grab: w.frame % 8 === 0 });
      return input({ x: Math.abs(dx) >= 30 ? Math.sign(dx) : 0, z: Math.abs(dz) >= 20 ? Math.sign(dz) : 0 });
    }
  }
  const { ward } = w;
  const close = w.foes.some((f) => isFighting(f) && Math.abs(f.x - h.x) < 170);
  // Un fuego de brujo se apaga, y el Corazón se arranca, en cuanto no hay nadie encima.
  const task = w.phase === 'fight' && w.spots.find((s) => isReady(w, s));
  if (task && !w.foes.some((f) => isFighting(f) && f.state !== 'down' && Math.abs(f.x - h.x) < 130) && !w.hazards.some((z) => Math.abs(z.x - h.x) < 70) && !w.shots.some((s) => Math.abs(s.x - h.x) < 150)) {
    const [dx, dz] = [task.x - h.x, task.z - h.z];
    if (Math.abs(dx) < 30 && Math.abs(dz) < 20) return input({ grab: w.frame % 8 === 0 });
    return input({ x: Math.abs(dx) >= 30 ? Math.sign(dx) : 0, z: Math.abs(dz) >= 20 ? Math.sign(dz) : 0 });
  }
  if (ward && ward.fire > 4 && ward.hp > 0 && !close && (w.phase === 'fight' || w.phase === 'walk') && (w.phase === 'walk' || !w.foes.some((f) => isFighting(f) && KINDS[f.kind].arson && Math.abs(f.x - ward.x) < 420))) {
    const dx = ward.x - h.x;
    if (Math.abs(dx) < RULES.douseReach - 30 && h.z < RULES.douseDepth - 8) return input({ grab: w.frame % 8 === 0 });
    return input({ x: Math.abs(dx) >= RULES.douseReach - 30 ? Math.sign(dx) : 0, z: h.z >= RULES.douseDepth - 8 ? -1 : 0 });
  }
  return by(w);
};

/** En el puente: primero, el del cuerno; a los demás, golpe pesado cuando están junto a un boquete. Lo demás, como `reader`. */
export const bridger: Bot = (w) => {
  const base = reader(w);
  const h = w.hero;
  if (w.phase !== 'fight' || base.block || base.dodge || base.drink || heldFoe(w) || h.exhausted || h.stamina < 40) return base;
  const horn = w.foes.find((f) => f.calls && isFighting(f));
  if (horn && !marked(w, 'toque3')) {
    const close = Math.abs(horn.x - h.x) < 95 && Math.abs(horn.z - h.z) < 16;
    return close ? input({ light: w.frame % 10 === 0, x: Math.sign(horn.x - h.x) * 0.3 }) : input(approach(w, horn, 80));
  }
  // Se planta en el boquete y deja que vengan.
  const gap = w.level.gaps?.find(([a, b]) => a > w.camX + 60 && b < w.camX + 900);
  // Los arqueros no vienen: si solo quedan ellos, hay que ir.
  if (gap && w.encounter < 3 && w.foes.some((f) => isFighting(f) && f.mood === 'firm' && KINDS[f.kind].keeps === undefined)) {
    const [x, z] = [(gap[0] + gap[1]) / 2 - 30, 12];
    const near = w.foes.some((f) => isFighting(f) && Math.abs(f.x - h.x) < 130 && Math.abs(f.z - h.z) < 24 && f.state !== 'down');
    if (!near && (Math.abs(h.x - x) > 30 || h.z > z + 6)) return input({ x: Math.abs(h.x - x) > 30 ? Math.sign(x - h.x) : 0, z: h.z > z + 6 ? -1 : 0 });
    if (!near) return input({ x: 0 });
  }
  const edge = w.foes.find((f) => isFighting(f) && tips(w, f) && Math.abs(f.x - h.x) < 105 && Math.abs(f.z - h.z) < 18 && f.state !== 'down');
  if (edge && Math.sign(edge.x - h.x) === h.facing) return input({ heavy: w.frame % 10 === 0 });
  return base;
};

/**
 * Quien aún no conoce el juego: mira, elige y no vuelve a mirar en `every` fotogramas.
 * No vigila su aliento ni a quien tiene a la espalda, y ante un escudo insiste con el golpe pesado.
 */
export function clumsy(every = 24): Bot {
  let plan = input();
  let next = 0;
  return (w) => {
    const h = w.hero;
    if (w.phase === 'choice') return input({ grab: w.phaseT % 60 === 50 });
    if (w.frame < next) return { ...plan, light: false, heavy: false, dodge: false, grab: false, drink: false };
    next = w.frame + every;
    const f = nearest(w);
    if (!f) return (plan = input({ x: w.phase === 'fight' ? 0 : 1, drink: w.wine > 0 && h.hp < h.maxHp * 0.5 }));
    if (heldFoe(w)) return (plan = input({ grab: true }));
    const threat = w.foes.find((o) => o.state === 'attack' && o.attack && o.t > 10 && o.t < timing(w, o, o.attack).windup
      && (o.x - h.x) * h.facing > 0 && Math.abs(o.x - h.x) < ATTACKS[o.attack].reach + 30 && Math.abs(o.z - h.z) < 34);
    if (threat) return (plan = isRed(threat.attack!) ? input({ dodge: true, x: -h.facing }) : input({ block: true, x: h.facing }));
    if (h.hp < h.maxHp * 0.35 && w.wine > 0) return (plan = input({ drink: true }));
    if (Math.abs(f.x - h.x) > 100 || Math.abs(f.z - h.z) > 20) return (plan = input(approach(w, f, 85)));
    const x = Math.sign(f.x - h.x) * 0.3;
    return (plan = f.shield > 0 ? input({ heavy: true, x }) : canFinish(w, f) ? input({ grab: true, x }) : input({ light: true, x }));
  };
}

export interface Result { finished: boolean; deaths: number; seconds: number; furthest: number; w: World }

export function play(w: World, bot: Bot, maxDeaths: number, maxFrames = 60 * 60 * 12): Result {
  let furthest = 0;
  for (let i = 0; i < maxFrames; i++) {
    furthest = Math.max(furthest, w.encounter);
    if (w.phase === 'end') return { finished: true, deaths: w.stats.deaths, seconds: w.stats.frames / 60, furthest, w };
    if (w.phase === 'dead') {
      if (w.stats.deaths >= maxDeaths) break;
      retry(w);
    }
    step(w, bot(w));
  }
  return { finished: false, deaths: w.stats.deaths, seconds: w.stats.frames / 60, furthest, w };
}
