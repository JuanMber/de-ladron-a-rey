import { describe, expect, it } from 'vitest';
import { joints, WEAPON_LENGTH } from '../src/render/figure';
import { swayed } from '../src/render/cloth';
import { advance, isLying, newAnim, type Anim, type Motion } from '../src/render/motion';
import type { Pose } from '../src/render/pose';
import { rigOf } from '../src/render/rigs';
import { isLine } from '../src/render/clips';
import { isFolk } from '../src/render/folk';
import { scaleOf } from '../src/render/stance';
import { startAttack, timing } from '../src/sim/fighter';
import { ALL_KNACKS } from '../src/sim/knacks';
import { ALL_PATTERNS } from '../src/sim/patterns';
import type { AttackId, Fighter, Input, Kind, World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { kingCampaign, newCampaign, setupRaid, veteranCampaign, type Campaign } from '../src/campaign/campaign';
import { LEVELS, type LevelId } from '../src/sim/levels';
import { DEFAULT_TUNING, KINDS } from '../src/sim/tuning';
import { dutiful, masher, reader, roller } from './bots';
import { arena, input } from './helpers';

/** Lo que se ve en cada fotograma, en píxeles del mundo. */
interface Shot {
  frame: number; state: string; t: number; hitstop: number; pose: Pose; facing: number; turn: number; look: number; melt: number;
  tip: { x: number; y: number }; hand: { x: number; y: number }; feet: { x: number; z: number; y: number }[]; face: number; windup: number;
}
type Script = readonly (readonly [from: number, to: number, keys: Partial<Input>])[];
interface Scene { foe?: { kind: Kind; dx: number }; z?: number; tune?: (w: World) => void; /** A quién se sigue: al enemigo, no al héroe. */ other?: boolean }

const gap = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u);
};

/** Rueda una secuencia sin lienzo, con el paso de animación del juego. */
function film(motion: Motion, script: Script, frames: number, { foe, z = 50, tune, other }: Scene = {}): Shot[] {
  const w = arena(foe ? [foe] : []);
  w.hero.z = z;
  tune?.(w);
  const h = other ? w.foes[0]! : w.hero;
  const long = h.kind === 'soldier' ? WEAPON_LENGTH.spear : WEAPON_LENGTH.sword;
  const a = newAnim(w, h, 0);
  const out: Shot[] = [];
  for (let i = 0; i < frames; i++) {
    const keys = Object.assign({}, ...script.filter(([from, to]) => i >= from && i < to).map(([, , k]) => k)) as Partial<Input>;
    step(w, input(keys));
    advance(a, w, h, 0, motion, { frozen: w.hitstop > 0, contact: w.hitstop > 0 && w.events.some((e) => e.type === 'hit') });
    const s = scaleOf(h);
    const j = joints(a.pose, rigOf(h, w.level.id)!);
    const at = (q: { x: number; y: number }): { x: number; y: number } => ({ x: h.x + q.x * a.facing * s, y: q.y * s });
    const p = a.pose;
    out.push({
      frame: i, state: h.state, t: h.t, hitstop: w.hitstop, pose: { ...p }, facing: a.facing, turn: a.turn, look: a.look, melt: a.melt,
      hand: at(j.hand), tip: at({ x: j.hand.x + j.tipDir.x * long, y: j.hand.y + j.tipDir.y * long }),
      feet: [[p.f1x, p.f1z, p.f1y], [p.f2x, p.f2z, p.f2y]].map(([x, d, y]) => ({ x: h.x + x! * a.facing * s, z: h.z + d! * s, y: y! })),
      face: Math.min(gap({ x: j.head.x + 6, y: j.head.y }, j.shoulder, j.elbow), gap({ x: j.head.x + 6, y: j.head.y }, j.elbow, j.hand)),
      windup: h.attack ? timing(w, h, h.attack).windup : 0,
    });
  }
  return out;
}
const far = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
/** La racha más larga de fotogramas seguidos que cumplen algo. */
const streak = (shots: readonly Shot[], ok: (s: Shot, before: Shot) => boolean): number => {
  let [best, run] = [0, 0];
  for (let i = 1; i < shots.length; i++) { run = ok(shots[i]!, shots[i - 1]!) ? run + 1 : 0; best = Math.max(best, run); }
  return best;
};
const HEAVY: Script = [[6, 7, { heavy: true }]];

describe('la animación de antes', () => {
  it('no ha cambiado: es con lo que se compara', () => {
    const shots = film('antes', HEAVY, 70).filter((s) => s.state === 'attack');
    const at = (t: number): Shot => shots.find((s) => s.t === t)!;
    expect(at(23).pose.hip).toBeCloseTo(86, 0);
    expect(at(27).pose.hip).toBeCloseTo(59, 0);
    expect(at(33).pose.hip).toBeCloseTo(54.4, 0);
    expect(at(23).pose.w).toBeCloseTo(4.75, 1);
  });
  it('es la que sale si nadie pide otra', () => {
    const shots = film('antes', [[4, 40, { x: 1 }]], 50);
    for (const s of shots) { expect(s.pose.tw).toBe(0); expect(s.pose.f1z).toBe(s.pose.f2z); }
  });
});

describe('el golpe pesado', () => {
  const swing = film('ahora', HEAVY, 70).filter((s) => s.state === 'attack');
  const windup = swing[0]!.windup;

  it('nunca se queda congelado mientras se arma', () => {
    const still = (motion: Motion): number => streak(film(motion, HEAVY, 70).filter((s) => s.state === 'attack' && s.t <= s.windup), (s, b) => far(s.tip, b.tip) < 0.5);
    expect(still('antes')).toBeGreaterThan(5);
    expect(still('ahora')).toBeLessThanOrEqual(3);
  });
  it('sale de la cadera: va por delante de la hoja', () => {
    const first = (from: (s: Shot, b: Shot) => boolean): number => swing.find((s, i) => i > 0 && s.t > windup * 0.7 && from(s, swing[i - 1]!))!.t;
    const hip = first((s, b) => s.pose.hx - b.pose.hx > 0.5);
    const blade = first((s, b) => b.pose.w - s.pose.w > 0.3);
    expect(blade - hip).toBeGreaterThanOrEqual(3);
  });
  it('no pisa con los dos pies a la vez en el aire', () => {
    for (const s of swing) expect(Math.min(s.feet[0]!.y, s.feet[1]!.y)).toBeLessThan(1);
  });
});

describe('cuando algo la interrumpe', () => {
  it('la pausa del impacto la detiene: no sigue el golpe con el mundo parado', () => {
    const shots = film('ahora', HEAVY, 70, { foe: { kind: 'hunter', dx: 110 } });
    const held = shots.filter((s) => s.hitstop > 0);
    expect(held.length).toBeGreaterThan(4);
    for (let i = 1; i < held.length; i++) expect(far(held[i]!.tip, held[i - 1]!.tip)).toBeLessThan(4);
  });
  it('un golpe recibido a medias la corta y los dos pies acaban en el suelo', () => {
    const shots = film('ahora', [[24, 25, { heavy: true }]], 130, { foe: { kind: 'hunter', dx: 95 }, tune: (w) => { w.foes[0]!.aware = true; w.foes[0]!.cooldown = 0; } });
    const cut = shots.findIndex((s, i) => s.state === 'stagger' && shots[i - 1]?.state === 'attack');
    expect(cut).toBeGreaterThan(0);
    for (const s of shots.slice(cut, cut + 6)) expect(Math.min(s.feet[0]!.y, s.feet[1]!.y)).toBeLessThan(0.5);
    expect(shots.slice(cut).some((s) => s.feet.every((f) => f.y === 0))).toBe(true);
  });
});

describe('lo que se ve es lo que pega', () => {
  const cases: [string, Script, Scene][] = [
    ['pesado', HEAVY, {}],
    ['ligero', [[6, 7, { light: true }]], {}],
    ['segundo', [[6, 7, { light: true }], [30, 33, { light: true }]], {}],
    ['tercero', [[6, 7, { light: true }], [30, 33, { light: true }], [58, 61, { light: true }]], {}],
    ['tras cubrirse', [[2, 20, { block: true }], [21, 22, { light: true }]], { foe: { kind: 'hunter', dx: 300 } }],
    ['pegado al enemigo', HEAVY, { foe: { kind: 'hunter', dx: 60 } }],
    ['con la preparación corta', HEAVY, { tune: (w) => { w.tuning.heroWindup = 0.6; } }],
    ['con la preparación larga', HEAVY, { tune: (w) => { w.tuning.heroWindup = 1.6; } }],
  ];
  it.each(cases)('%s: la punta llega adonde llegaba', (_, script, scene) => {
    // El fotograma en que da el último golpe de la secuencia.
    const contact = (m: Motion): Shot => film(m, script, 120, scene).filter((q, i, all) => q.state === 'attack' && q.t === q.windup && all[i - 1]?.t !== q.t).at(-1)!;
    const [old, now] = [contact('antes'), contact('ahora')];
    expect(now.frame).toBe(old.frame);
    expect(far(old.tip, now.tip)).toBeLessThan(10);
  });
});

describe('las pisadas', () => {
  const WALKS: [string, Partial<Input>, number][] = [['de lado', { x: 1 }, 50], ['hacia quien mira', { z: 1 }, 5], ['hacia el fondo', { z: -1 }, 105], ['en diagonal', { x: 1, z: 1 }, 5], ['hacia atrás', { x: -1 }, 50]];
  it.each(WALKS)('%s: el pie apoyado no se mueve del suelo', (_, keys, z) => {
    const shots = film('ahora', [[4, 44, keys]], 70, { z });
    for (let i = 1; i < shots.length; i++) for (const n of [0, 1]) {
      const [a, b] = [shots[i - 1]!, shots[i]!];
      // Al volverse, el de delante pasa a ser el de atrás.
      const was = a.facing === b.facing ? a.feet[n]! : a.feet[1 - n]!;
      if (was.y > 0 || b.feet[n]!.y > 0) continue;
      expect(Math.hypot(b.feet[n]!.x - was.x, b.feet[n]!.z - was.z)).toBeLessThan(2);
    }
  });
  it.each(WALKS)('%s: al arrancar, andar y frenar siempre hay un pie en el suelo', (_, keys, z) => {
    for (const s of film('ahora', [[4, 44, keys]], 90, { z })) expect(Math.min(s.feet[0]!.y, s.feet[1]!.y)).toBeLessThan(0.5);
  });
  it.each(WALKS)('%s: las piernas no se estiran más de lo que dan', (_, keys, z) => {
    for (const s of film('ahora', [[4, 44, keys]], 90, { z })) for (const [x, y] of [[s.pose.f1x, s.pose.f1z - s.pose.f1y], [s.pose.f2x, s.pose.f2z - s.pose.f2y]] as const) expect(Math.hypot(x - s.pose.hx, s.pose.hip - 8.5 + y)).toBeLessThan(96);
  });
  it('hacia el fondo se patinaba', () => {
    const shots = film('antes', [[4, 44, { z: 1 }]], 50, { z: 5 });
    let slid = 0;
    for (let i = 1; i < shots.length; i++) if (shots[i]!.feet[0]!.y < 0.1 && shots[i - 1]!.feet[0]!.y < 0.1) slid += Math.abs(shots[i]!.feet[0]!.x - shots[i - 1]!.feet[0]!.x);
    expect(slid).toBeGreaterThan(40);
  });
});

describe('darse la vuelta', () => {
  const shots = film('ahora', [[2, 24, { x: 1 }], [24, 60, { x: -1 }]], 60);
  it('mira antes con la cabeza que con el cuerpo, y acaba en ocho fotogramas', () => {
    const head = shots.find((s) => s.frame >= 24 && s.facing * s.look < 0)!.frame;
    const body = shots.find((s) => s.frame >= 24 && s.facing < 0)!.frame;
    const done = shots.find((s) => s.frame >= 24 && s.turn === -1)!.frame;
    expect(head).toBeLessThan(body);
    expect(done - 24).toBeLessThanOrEqual(8);
  });
  it('la espada cruza por delante, no aparece al otro lado', () => {
    for (let i = 24; i < 40; i++) expect(far(shots[i]!.tip, shots[i - 1]!.tip)).toBeLessThan(75);
  });
  it('un golpe en plena vuelta sale ya hacia el lado nuevo', () => {
    const cut = film('ahora', [[2, 24, { x: 1 }], [24, 27, { x: -1 }], [27, 28, { x: -1, light: true }]], 50);
    const first = cut.find((s) => s.state === 'attack')!;
    expect(first.facing).toBe(-1);
    expect(first.look).toBe(1);
  });
});

describe('encadenar', () => {
  const jump = (shots: readonly Shot[], from: number, to: number): number => Math.max(...shots.slice(from, to).map((s, i) => far(s.hand, shots[from + i - 1]!.hand)));
  const CHAINS: [string, Script, number, number][] = [
    ['de la guardia al tajo', [[2, 20, { block: true }], [21, 22, { light: true }]], 20, 28],
    ['de un tajo cortado a la voltereta', [[2, 3, { light: true }], [22, 28, { dodge: true, x: 1 }]], 18, 32],
    ['de la voltereta al tajo', [[2, 3, { dodge: true, x: 1 }], [16, 17, { light: true }]], 12, 26],
  ];
  it.each(CHAINS)('%s: la mano no da saltos', (_, script, from, to) => {
    // Con alguien lejos: sin pelea, cubrirse es ir agachado.
    const foe = { kind: 'hunter', dx: 300 } as const;
    const [old, now] = [jump(film('antes', script, 60, { foe }), from, to), jump(film('ahora', script, 60, { foe }), from, to)];
    expect(now).toBeLessThan(45);
    expect(old).toBeGreaterThan(20);
  });
  it('al salir de la voltereta, el brazo no le tapa la cara', () => {
    const script: Script = [[2, 3, { dodge: true, x: 1 }], [16, 17, { light: true }]];
    const covered = (m: Motion): number => streak(film(m, script, 60).filter((s) => s.state === 'attack'), (s) => s.face < 11);
    expect(covered('antes')).toBeGreaterThan(8);
    expect(covered('ahora')).toBeLessThanOrEqual(4);
  });
  it('si ya ha pedido el siguiente golpe, no vuelve a la guardia entre los dos', () => {
    const low = (again: boolean): number => film('ahora', [[2, 3, { light: true }], ...(again ? [[24, 25, { light: true }]] as Script : [])], 30).at(27)!.pose.w;
    expect(low(true)).toBeLessThan(low(false) - 0.4);
  });
});

describe('lo que cuelga', () => {
  it('al parar se mece un poco y vuelve a su sitio', () => {
    let h = { x: 0, v: 0 };
    for (let i = 0; i < 20; i++) h = swayed(h, 3);
    expect(h.x).toBeLessThan(-0.5);
    for (let i = 0; i < 40; i++) h = swayed(h, 0);
    expect(Math.abs(h.x)).toBeLessThan(0.05);
  });
});

/** Rey con escudo y el grito cargado, y alguien a quien pegar que aguanta. */
const KING = (w: World): void => { w.setup = { ...w.setup, veteran: true, king: true }; w.fury = 100; for (const f of w.foes) Object.assign(f, { hp: 900, maxHp: 900 }); };
/** Quien tiene enfrente ataca en cuanto puede. */
const EAGER = (w: World): void => { w.tuning.tricks = 0; Object.assign(w.foes[0]!, { aware: true, cooldown: 0 }); };
const contact = (shots: readonly Shot[]): Shot => shots.find((q, i, all) => q.state === 'attack' && q.t === q.windup && all[i - 1]?.t !== q.t)!;

describe('el resto de golpes del héroe', () => {
  const far200 = { kind: 'hunter', dx: 200 } as const;
  const near85 = { kind: 'hunter', dx: 85 } as const;
  const MOVES: [string, Script, Scene, number][] = [
    ['salto', [[4, 5, { dodge: true, x: 1 }], [12, 18, { heavy: true, x: 1 }]], { foe: far200, tune: KING }, 10],
    ['golpe de escudo', [[2, 14, { block: true }], [13, 14, { block: true, light: true }]], { foe: near85, tune: KING }, 22],
    ['molinete', [[2, 14, { block: true }], [13, 14, { block: true, heavy: true }]], { foe: near85, tune: KING }, 10],
    ['grito', [[5, 7, { cry: true }]], { foe: far200, tune: KING }, 10],
  ];
  it.each(MOVES)('%s: da en el mismo fotograma y en el mismo sitio', (_, script, scene, slack) => {
    const [old, now] = [contact(film('antes', script, 120, scene)), contact(film('ahora', script, 120, scene))];
    expect(now.frame).toBe(old.frame);
    expect(far(old.tip, now.tip)).toBeLessThan(slack);
  });
  it.each(MOVES)('%s: no se queda clavado mientras se arma, ni con los dos pies en el aire', (_, script, scene) => {
    const shots = film('ahora', script, 120, scene).filter((s) => s.state === 'attack');
    expect(streak(shots.filter((s) => s.t <= s.windup && !s.hitstop), (s, b) => far(s.tip, b.tip) < 0.5)).toBeLessThanOrEqual(3);
    // El salto, claro, sí.
    if (_ !== 'salto') for (const s of shots) expect(Math.min(s.feet[0]!.y, s.feet[1]!.y)).toBeLessThan(1);
  });
  it('remata sin que la espada aparezca de golpe al otro lado', () => {
    const script: Script = [[4, 6, { grab: true }], [30, 32, { heavy: true }]];
    const scene: Scene = { foe: { kind: 'hunter', dx: 60 }, tune: (w) => { w.foes[0]!.hp = 1; } };
    const jump = (m: Motion): number => { const shots = film(m, script, 130, scene); return Math.max(...shots.map((s, i) => (i && s.state === 'finish' ? far(s.hand, shots[i - 1]!.hand) : 0))); };
    expect(jump('ahora')).toBeGreaterThan(20);
    expect(jump('ahora')).toBeLessThan(jump('antes') * 0.65);
  });
  it('soltar a quien se tiene agarrado es un empujón, no un tropiezo', () => {
    const shots = (m: Motion): Shot[] => film(m, [[4, 6, { grab: true }], [30, 32, { heavy: true }]], 60, { foe: { kind: 'hunter', dx: 60 }, tune: (w) => { w.foes[0]!.hp = 1000; w.foes[0]!.maxHp = 1000; } }).filter((s) => s.state === 'stagger');
    expect(Math.min(...shots('antes').map((s) => s.pose.lean))).toBeLessThan(-0.2);
    expect(Math.min(...shots('ahora').map((s) => s.pose.lean))).toBeGreaterThan(0);
  });
});

describe('caer y levantarse', () => {
  const shots = film('ahora', [], 160, { foe: { kind: 'brute', dx: 90 }, tune: EAGER });
  const down = shots.filter((s) => s.state === 'down');
  it('acusa el golpe en el fotograma en que llega, no después de la pausa', () => {
    const hit = shots.findIndex((s) => s.state === 'down');
    expect(shots[hit]!.hitstop).toBeGreaterThan(0);
    expect(shots[hit]!.pose.lean).toBeLessThan(shots[hit - 1]!.pose.lean - 0.2);
  });
  it('toca el suelo de espaldas, rebota y sube por una rodilla', () => {
    expect(Math.min(...down.map((s) => s.pose.rot))).toBeLessThan(-1.45);
    const kneel = down.filter((s) => s.pose.rot > -0.3 && s.t > 20);
    expect(Math.min(...kneel.map((s) => s.pose.hip))).toBeLessThan(56);
    expect(kneel.at(-1)!.pose.hip).toBeGreaterThan(70);
  });
});

describe('los soldados', () => {
  const FOES: [Kind, number][] = [['guard', 95], ['merc', 95], ['soldier', 140]];
  const HOLD: Script = [[0, 200, {}]];
  it.each(FOES)('%s: el golpe llega cuando y adonde llegaba', (kind, dx) => {
    const scene: Scene = { foe: { kind, dx }, tune: EAGER, other: true };
    const [old, now] = [contact(film('antes', HOLD, 90, scene)), contact(film('ahora', HOLD, 90, scene))];
    expect(now.frame).toBe(old.frame);
    expect(far(old.tip, now.tip)).toBeLessThan(10);
  });
  it.each(FOES)('%s: avisa con el arma quieta un rato, pero el cuerpo no se congela', (kind, dx) => {
    const armed = (m: Motion): Shot[] => film(m, HOLD, 90, { foe: { kind, dx }, tune: EAGER, other: true }).filter((s) => s.state === 'attack' && s.t <= s.windup && !s.hitstop);
    // El arma se queda casi en su sitio: ese rato es el que se lee.
    expect(streak(armed('ahora'), (s, b) => far(s.tip, b.tip) < 9)).toBeGreaterThanOrEqual(8);
    expect(streak(armed('ahora'), (s, b) => far(s.tip, b.tip) < 0.2)).toBeLessThanOrEqual(3);
  });
  it('cada uno a su manera: ni la guardia ni el tajo del mercenario son los del guardia', () => {
    const armed = (kind: Kind): Shot => film('ahora', HOLD, 90, { foe: { kind, dx: 95 }, tune: EAGER, other: true }).find((s) => s.state === 'attack' && s.t === 5)!;
    expect(far(armed('guard').tip, armed('merc').tip)).toBeGreaterThan(60);
  });
  it('andan como en el juego, se pida lo que se pida para los demás', () => {
    const walk = (m: Motion, kind: Kind): Pose[] => film(m, HOLD, 60, { foe: { kind, dx: 260 }, tune: EAGER, other: true }).map((s) => s.pose);
    expect(walk('ahora', 'guard')).not.toEqual(walk('antes', 'guard'));
    expect(walk('todo', 'guard')).toEqual(walk('ahora', 'guard'));
    expect((['guard', 'soldier', 'merc'] as const).every(isLine)).toBe(true);
    expect(isLine('captain')).toBe(false);
  });
});

describe('los demás enemigos de dos piernas', () => {
  const FOLK = (Object.keys(KINDS) as Kind[]).filter(isFolk);
  /** Todos los golpes que da: los sueltos, los de sus series y los de sus trucos. */
  const blows = (kind: Kind): AttackId[] => [...new Set([...KINDS[kind].attacks, ...[...ALL_PATTERNS, ...ALL_KNACKS].filter(([of]) => of === kind).flatMap(([, p]) => p.beats.map((b) => b.attack))])];
  /** Un golpe suelto, con el héroe lejos. */
  const swing = (motion: Motion, kind: Kind, id: AttackId): Shot[] => film(motion, [], 150, { foe: { kind, dx: 300 }, other: true, tune: (w) => { w.foes[0]!.shield = 0; startAttack(w, w.foes[0]!, id); } }).filter((s) => s.state === 'attack' && !s.hitstop);
  const FAR: readonly AttackId[] = ['shoot', 'throwKnife', 'bolt', 'eruption', 'serpents', 'signal', 'pound'];

  it('están todos menos el héroe, los soldados y lo que no tiene dos piernas', () => {
    expect(FOLK.length).toBeGreaterThanOrEqual(20);
    for (const kind of ['hero', 'guard', 'soldier', 'merc', 'wolf', 'spider', 'naga', 'iron', 'fiend', 'severed', 'gate'] as const) expect(isFolk(kind), kind).toBe(false);
  });
  it.each(FOLK)('%s: cada golpe llega cuando y adonde llegaba, y el aviso se lee', (kind) => {
    for (const id of blows(kind)) {
      const [old, now] = [swing('antes', kind, id), swing('todo', kind, id)];
      const where = `${kind} ${id}`;
      expect(now.map((s) => s.t), where).toEqual(old.map((s) => s.t));
      // Lo que se lanza sale de una mano ya extendida: antes iba con retraso.
      if (!FAR.includes(id)) expect(far(contact(old).tip, contact(now).tip), where).toBeLessThan(15);
      const armed = now.filter((s) => s.t <= s.windup);
      expect(streak(armed, (s, b) => far(s.tip, b.tip) < 9), where).toBeGreaterThanOrEqual(7);
      expect(streak(armed, (s, b) => far(s.tip, b.tip) < 0.2), where).toBeLessThanOrEqual(3);
      for (const s of now) expect(Math.min(s.feet[0]!.y, s.feet[1]!.y), `${where} ${s.t}`).toBeLessThan(1);
    }
  });
  it('en el juego siguen como estaban hasta que se apruebe', () => {
    for (const kind of FOLK) expect(swing('ahora', kind, blows(kind)[0]!).map((s) => s.pose), kind).toEqual(swing('antes', kind, blows(kind)[0]!).map((s) => s.pose));
  });
  it('si se vuelve justo al empezar el golpe, el arma no salta atrás', () => {
    const w = arena([{ kind: 'archer', dx: 300 }]);
    const f = w.foes[0]!;
    f.facing = 1;
    const a = newAnim(w, f, 0);
    startAttack(w, f, 'shoot');
    f.facing = -1;
    for (let i = 0; i < 12; i++) { const was = a.pose.w; f.t = i + 1; advance(a, w, f, 0, 'todo', { frozen: false, contact: false }); if (i) expect(Math.abs(a.pose.w - was)).toBeLessThan(0.3); }
    expect(a.facing).toBe(-1);
  });
  it('el muerto arrastra una pierna; el bandido no', () => {
    const lifts = (kind: Kind): number[] => { const shots = film('todo', [], 90, { foe: { kind, dx: 380 }, tune: EAGER, other: true }).filter((s) => s.state === 'walk'); return [0, 1].map((f) => Math.max(...shots.map((s) => s.feet[f]!.y))).sort((a, b) => a - b); };
    const [drags, steps] = lifts('undead');
    expect(steps).toBeGreaterThan(4);
    expect(drags).toBeLessThan(steps! * 0.5);
    expect(lifts('bandit')[0]).toBeGreaterThan(4);
  });
});

describe('en incursiones enteras', () => {
  const RAIDS: [LevelId, () => Campaign][] = [['callejon', newCampaign], ['mazmorras', newCampaign], ['aldea', veteranCampaign], ['fortaleza', veteranCampaign], ['shamar', kingCampaign], ['trono', kingCampaign], ['torre', newCampaign], ['foso', veteranCampaign], ['alcoba', kingCampaign]];
  it.each(RAIDS)('%s: haga lo que haga, ni se descoyunta ni flota, y la punta pega donde pegaba', (id, make) => {
    const seen = new Set<string>();
    for (const [n, bot] of [masher, dutiful(reader), roller('heavy')].entries()) {
      const w = createWorld(7 + n, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(make(), id));
      const h = w.hero;
      const [old, now] = [newAnim(w, h, 0), newAnim(w, h, 0)];
      const tip = (a: typeof now): { x: number; y: number } => { const j = joints(a.pose, rigOf(h, id)!); return { x: j.hand.x + j.tipDir.x * WEAPON_LENGTH.sword, y: j.hand.y + j.tipDir.y * WEAPON_LENGTH.sword }; };
      for (let i = 0; i < 4000; i++) {
        // Cada tanto, algo que el jugador simulado no haría.
        step(w, { ...bot(w), ...(i % 97 === 0 && { grab: true }), ...(i % 173 === 0 && { block: true, light: true }), ...(i % 211 === 0 && { cry: true }), ...(i % 331 === 0 && { drink: true }) });
        if (w.phase !== 'dead') h.hp = Math.max(h.hp, i % 1500 < 1300 ? 60 : 0);
        const pause = { frozen: w.hitstop > 0, contact: w.hitstop > 0 && w.events.some((e) => e.type === 'hit') };
        advance(old, w, h, i / 60, 'antes', pause);
        advance(now, w, h, i / 60, 'ahora', pause);
        seen.add(h.attack && h.state === 'attack' ? h.attack : h.state);
        const p = now.pose;
        const where = `${id} ${n} ${i} ${h.state} ${h.attack ?? ''} ${h.t}`;
        if (!Object.values(p).every(Number.isFinite)) throw new Error(`postura rota: ${where}`);
        if (h.lift >= 1 || ['down', 'dead', 'dodge', 'held'].includes(h.state)) continue;
        for (const [x, y, z] of [[p.f1x, p.f1y, p.f1z], [p.f2x, p.f2y, p.f2z]] as const) expect(Math.hypot(x - p.hx, p.hip - 8.5 + z - y), where).toBeLessThan(98);
        expect(Math.min(p.f1y, p.f2y), where).toBeLessThan(1);
        if (h.attack && h.t === timing(w, h, h.attack).windup && w.hitstop <= 0 && h.state === 'attack' && old.facing === now.facing) expect(far(tip(old), tip(now)), where).toBeLessThan(15);
      }
    }
    for (const s of ['light', 'heavy', 'dodge', 'stagger', 'finish']) expect([...seen]).toContain(s);
  });

  it.each(RAIDS)('%s: lo mismo con todos los demás', (id, make) => {
    for (const [n, bot] of [masher, dutiful(reader), roller('heavy')].entries()) {
      const w = createWorld(7 + n, { ...DEFAULT_TUNING }, LEVELS[id], setupRaid(make(), id));
      const anims = new Map<Fighter, { old: Anim; now: Anim }>();
      for (let i = 0; i < 2500; i++) {
        step(w, { ...bot(w), ...(i % 97 === 0 && { grab: true }), ...(i % 173 < 2 && { block: true, light: i % 173 === 1 }), ...(i % 149 < 2 && { block: true, heavy: i % 149 === 1 }), ...(i % 211 === 0 && { cry: true }), ...(i % 331 === 0 && { drink: true }) });
        if (w.phase !== 'dead') w.hero.hp = Math.max(w.hero.hp, i % 1500 < 1300 ? 60 : 0);
        const pause = { frozen: w.hitstop > 0, contact: w.hitstop > 0 && w.events.some((e) => e.type === 'hit') };
        for (const f of [w.hero, ...w.foes, ...w.allies]) {
          if (f.kind !== 'hero' && !isLine(f.kind) && !isFolk(f.kind)) continue;
          let a = anims.get(f);
          if (!a) anims.set(f, a = { old: newAnim(w, f, 0), now: newAnim(w, f, 0) });
          advance(a.old, w, f, i / 60, 'antes', pause);
          advance(a.now, w, f, i / 60, 'todo', pause);
          const p = a.now.pose;
          const where = `${id} ${n} ${i} ${f.kind} ${f.state} ${f.attack ?? ''} ${f.t}`;
          if (!Object.values(p).every(Number.isFinite)) throw new Error(`postura rota: ${where}`);
          if (f.lift >= 1 || isLying(f) || ['down', 'dodge', 'held'].includes(f.state)) continue;
          for (const [x, y, z] of [[p.f1x, p.f1y, p.f1z], [p.f2x, p.f2y, p.f2z]] as const) if (Math.hypot(x - p.hx, p.hip - 8.5 + z - y) >= 98) throw new Error(`pierna estirada: ${where}`);
          if (Math.min(p.f1y, p.f2y) >= 1) throw new Error(`flota: ${where}`);
          if (!isLine(f.kind) || f.state !== 'attack' || f.t !== timing(w, f, f.attack!).windup || w.hitstop > 0 || a.old.facing !== a.now.facing) continue;
          const tip = (q: Pose): { x: number; y: number } => { const j = joints(q, rigOf(f, id)!); return { x: j.hand.x + j.tipDir.x * 100, y: j.hand.y + j.tipDir.y * 100 }; };
          expect(far(tip(a.old.pose), tip(p)), where).toBeLessThan(15);
        }
      }
    }
  });
});
