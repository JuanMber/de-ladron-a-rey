import { describe, expect, it } from 'vitest';
import { applyRigor, RIGOR_IDS, RIGORS, sanitizeRigor } from '../src/campaign/rigor';
import { newCampaign, setupRaid } from '../src/campaign/campaign';
import { begin } from '../src/sim/ai';
import { ALL_KNACKS, CROWN, dueKnack, knackBrief, knackOf, KNACKS, knackTip, PRAYER, WAR } from '../src/sim/knacks';
import { LEVELS } from '../src/sim/levels';
import { ALL_PATTERNS, isWary } from '../src/sim/patterns';
import { DEFAULT_TUNING, sanitizeTuning } from '../src/sim/tuning';
import { setState, timing } from '../src/sim/fighter';
import type { Kind, SimEvent, World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { clumsy, play, reader, type Bot } from './bots';
import { arena, input } from './helpers';

const until = (w: World, bot: Bot, done: (e: SimEvent) => boolean, most = 700): SimEvent | undefined => {
  for (let i = 0; i < most; i++) { step(w, bot(w)); const e = w.events.find(done); if (e) return e; }
  return undefined;
};
const still: Bot = () => input();
/** En guardia, mirando siempre al primero. */
const shield: Bot = (w) => input({ block: true, x: Math.sign(w.foes[0]!.x - w.hero.x) });
/** En guardia, sin girarse. */
const stiff: Bot = () => input({ block: true });
const bare = (e: SimEvent): boolean => e.type === 'bare';
const hurt = (e: SimEvent): boolean => e.type === 'hit' && e.id === 0;
const trick = (e: SimEvent): boolean => e.type === 'pattern';

/** Uno delante, y su próximo golpe es el truco. */
function facing(kind: Kind, dx = 80): World {
  const w = arena([{ kind, dx }], { tricks: 1 });
  w.lesson = null;
  w.foes[0]!.cooldown = 0;
  return w;
}

describe('los trucos de los enemigos comunes', () => {
  it('cada uno tiene el suyo, no lo comparte con nadie y se explica', () => {
    const shouts = [...ALL_KNACKS, ...ALL_PATTERNS].map(([, p]) => p.shout).filter(Boolean);
    expect(new Set(ALL_KNACKS.map(([, p]) => p.id)).size).toBe(16);
    for (const [kind, p] of ALL_KNACKS) {
      expect(knackTip(kind, p.id).length).toBeGreaterThan(60);
      expect(knackBrief(kind, p.id).length).toBeLessThan(80);
      expect(shouts.filter((s) => s === p.shout).length).toBeLessThanOrEqual(1);
    }
  });

  it('no los vuelve de los que hay que aprenderse: el acero les entra igual', () => {
    for (const kind of Object.keys(KNACKS) as Kind[]) expect(isWary(facing(kind).foes[0]!)).toBe(false);
  });

  it('van por cuenta: uno de cada dos golpes, y ninguno mientras se aprende a pelear', () => {
    const w = facing('guard');
    w.tuning.tricks = 0.5;
    const f = w.foes[0]!;
    const turns = Array.from({ length: 6 }, () => { const k = dueKnack(w, f) !== null; f.turn++; return k; });
    expect(turns.filter(Boolean).length).toBe(3);
    expect(turns[0]).not.toBe(turns[1]);
    w.tuning.tricks = 1;
    expect(dueKnack(w, f)).not.toBeNull();
    const plain = w.setup;
    w.setup = { ...plain, novice: true };
    expect(dueKnack(w, f)).toBeNull();
  });

  it('guardia: hay que parar los dos tajos, y entonces está vendido', () => {
    const w = facing('guard');
    expect(until(w, shield, bare)).toBeDefined();
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('bandido: a quien no se gira le entra por la espalda; a quien se gira, no', () => {
    const a = facing('bandit');
    expect(until(a, stiff, hurt)).toMatchObject({ how: 'back', combo: 'cruce' });
    const b = facing('bandit');
    expect(until(b, shield, bare)).toBeDefined();
    expect(b.hero.hp).toBe(b.hero.maxHp);
    // Y se queda en el lado al que ha pasado.
    expect(b.foes[0]!.x).toBeLessThan(b.hero.x);
  });

  it('bruto: con escudo pega como siempre; roto, pega a ciegas y también a los suyos', () => {
    const w = facing('brute', 100);
    expect(dueKnack(w, w.foes[0]!)).toBeNull();
    w.foes[0]!.shield = 0;
    expect(dueKnack(w, w.foes[0]!)).toBe(KNACKS.brute);
    const v = arena([{ kind: 'brute', dx: 300 }, { kind: 'guard', dx: 220 }], { tricks: 1 });
    const [b, g] = v.foes as [typeof v.foes[0], typeof v.foes[0]];
    b!.shield = 0;
    begin(v, b!, KNACKS.brute, v.hero);
    const e = until(v, still, (o) => o.type === 'hit' && o.id === g!.id, 90);
    expect(e).toMatchObject({ by: 'brute', heavy: true });
  });

  it('arquero: salta atrás si te arrimas, y contra el borde no puede', () => {
    const w = arena([{ kind: 'archer', dx: 100 }], { tricks: 1 });
    const from = w.foes[0]!.x;
    expect(until(w, still, trick, 30)).toBeDefined();
    for (let i = 0; i < 25; i++) step(w, input());
    expect(w.foes[0]!.x - from).toBeGreaterThan(100);
    const c = arena([{ kind: 'archer', dx: 100 }], { tricks: 1 });
    c.foes[0]!.x = c.lockX + 890;
    c.hero.x = c.lockX + 800;
    expect(until(c, still, trick, 60)).toBeUndefined();
  });

  it('cultista: retroceder no salva, y la guardia sí', () => {
    const back: Bot = (o) => input({ x: o.foes[0]!.state === 'attack' && o.frame % 2 ? -0.5 : 0 });
    expect(until(facing('cultist', 120), back, hurt)).toMatchObject({ combo: 'fanatico' });
    expect(until(facing('cultist', 120), shield, bare)).toBeDefined();
  });

  it('cultista: su rezo levanta al muerto que haya caído, una vez, y un golpe se lo corta', () => {
    const start = (): World => {
      const w = arena([{ kind: 'cultist', dx: 300 }, { kind: 'undead', dx: -200 }], { tricks: 1 });
      setState(w.foes[1]!, 'dead');
      w.foes[1]!.t = 100;
      return w;
    };
    const w = start();
    expect(until(w, still, trick, 60)).toMatchObject({ shout: PRAYER.shout });
    const { x } = w.foes[0]!;
    expect(until(w, still, (e) => e.type === 'summon', 260)).toBeDefined();
    // Reza sin moverse del sitio; solo cuenta la zancada del último fotograma.
    expect(Math.abs(w.foes[0]!.x - x)).toBeLessThan(10);
    expect(w.foes.filter((f) => f.kind === 'undead' && f.state !== 'gone')).toHaveLength(1);
    expect(w.foes[0]!.stage).toBe(1);
    const cut = start();
    until(cut, still, trick, 60);
    cut.hero.x = cut.foes[0]!.x - 70;
    cut.hero.z = cut.foes[0]!.z;
    cut.hero.facing = 1;
    const hit: Bot = (o) => input({ light: o.frame % 8 === 0 });
    expect(until(cut, hit, bare, 60)).toBeDefined();
    expect(cut.foes[0]!.bare).toBeGreaterThan(60);
    expect(until(cut, still, (e) => e.type === 'summon', 200)).toBeUndefined();
  });

  it('muerto: se levanta dando un zarpazo si sigues encima, y nada si te apartas', () => {
    const rise = (dx: number): World => {
      const w = arena([{ kind: 'undead', dx }], { tricks: 1 });
      const f = w.foes[0]!;
      f.risen = true;
      setState(f, 'down', 10);
      return w;
    };
    expect(until(rise(60), still, trick, 20)).toBeDefined();
    expect(until(rise(180), still, trick, 60)).toBeUndefined();
    expect(until(rise(60), shield, bare)).toBeDefined();
  });
});

type Stage = 'mercenario' | 'rey';
/** Como `facing`, en una etapa posterior. */
function later(kind: Kind, dx: number, stage: Stage, more: Kind[] = []): World {
  const w = arena([{ kind, dx }, ...more.map((k, i) => ({ kind: k, dx: -300 - i * 60 }))], { tricks: 1 });
  w.lesson = null;
  w.setup = { ...w.setup, veteran: true, king: stage === 'rey' };
  w.foes[0]!.cooldown = 0;
  return w;
}
/** Se aparta de su calle cuando ya no corrige. */
const aside: Bot = (w) => {
  const f = w.foes[0]!;
  return input({ z: f.combo && f.attack && timing(w, f, f.attack).windup - f.t < 14 && Math.abs(f.z - w.hero.z) < 40 ? -1 : 0 });
};
/** En guardia hasta que brilla en rojo; entonces rueda, y al acabar vuelve a cubrirse. */
const wise = (red: string): Bot => (w) => {
  const f = w.foes[0]!;
  const to = Math.sign(f.x - w.hero.x);
  if (f.attack === red) { const left = timing(w, f, f.attack).windup - f.t; return input({ dodge: left < 8 && left > 0, x: left < 8 ? -to : 0 }); }
  return input({ block: true, x: to });
};
const untouched = (w: World): void => { expect(w.hero.hp).toBe(w.hero.maxHp); expect(w.stats.hitsTaken).toBe(0); };

describe('los trucos de la etapa de mercenario', () => {
  it('se suman a los de antes', () => {
    const w = later('merc', 80, 'mercenario');
    for (const [k, p] of Object.entries({ ...KNACKS, ...WAR })) expect(knackOf(w, k as Kind)).toBe(p);
    expect(knackOf(facing('guard'), 'merc')).toBeUndefined();
  });

  it('no los usan contigo ni los tuyos ni quien pelea con otro', () => {
    const w = later('merc', 80, 'mercenario');
    const f = w.foes[0]!;
    expect(dueKnack(w, f)).toBe(WAR.merc);
    f.prey = 99;
    expect(dueKnack(w, f)).toBeNull();
    f.prey = 0;
    f.ally = true;
    expect(dueKnack(w, f)).toBeNull();
  });

  it('lancero: devuelve lo que le das de frente, el empellón lo abre y sin escudo no puede', () => {
    const start = (): World => { const w = later('soldier', 90, 'mercenario'); until(w, still, trick, 60); for (let i = 0; i < 12; i++) step(w, input()); return w; };
    const w = start();
    const poke: Bot = (o) => input({ light: o.frame % 10 === 0 });
    expect(until(w, poke, (e) => e.type === 'pattern' && e.shout === '¡Picaste!', 60)).toBeDefined();
    expect(until(w, still, hurt, 60)).toMatchObject({ combo: 'muralla' });
    const v = start();
    const shove: Bot = (o) => input({ block: true, light: o.hero.state === 'block' && o.frame % 6 === 0 });
    expect(until(v, shove, bare, 40)).toBeDefined();
    untouched(v);
    // Quien no pica solo tiene que parar la lanza.
    const p = start();
    expect(until(p, shield, bare)).toBeDefined();
    untouched(p);
    const n = later('soldier', 90, 'mercenario');
    n.foes[0]!.shield = 0;
    expect(dueKnack(n, n.foes[0]!)).toBeNull();
  });

  it('cimmerio: embiste recto; la guardia no basta y apartarse de su calle, sí', () => {
    const a = later('clansman', 260, 'mercenario');
    expect(until(a, still, hurt)).toMatchObject({ combo: 'carga', heavy: true });
    const b = later('clansman', 260, 'mercenario');
    expect(until(b, aside, bare)).toBeDefined();
    untouched(b);
  });

  it('mercenario: abre la guardia de un empellón y entonces pega; rodar a tiempo lo deja vendido', () => {
    const a = later('merc', 90, 'mercenario');
    expect(until(a, shield, (e) => e.type === 'guardBreak' && e.id === 0)).toBeDefined();
    expect(until(a, shield, (e) => hurt(e) && 'damage' in e && e.damage > 0, 60)).toMatchObject({ combo: 'amago' });
    const b = later('merc', 90, 'mercenario');
    expect(until(b, wise('bash'), bare)).toBeDefined();
    untouched(b);
  });

  it('lobo: salta de lejos, y al caer sin presa está vendido', () => {
    const a = later('wolf', 230, 'mercenario');
    expect(until(a, still, hurt)).toMatchObject({ combo: 'salto' });
    for (const bot of [aside, shield]) {
      const b = later('wolf', 230, 'mercenario');
      expect(until(b, bot, bare)).toBeDefined();
      untouched(b);
    }
  });

  it('incendiario: el suelo arde donde estabas, quema al que se queda y también a los suyos', () => {
    const a = later('torcher', 300, 'mercenario');
    expect(until(a, still, hurt)).toMatchObject({ combo: 'antorcha' });
    const hits = a.stats.hitsTaken;
    for (let i = 0; i < 140; i++) step(a, input());
    expect(a.stats.hitsTaken).toBeGreaterThan(hits);
    const b = later('torcher', 300, 'mercenario');
    expect(until(b, still, (e) => e.type === 'pattern', 120)).toBeDefined();
    while (!b.hazards.length) step(b, input());
    const [z] = b.hazards;
    for (let i = 0; i < 40; i++) step(b, input({ x: -1 }));
    b.foes[0]!.x = z!.x;
    b.foes[0]!.z = z!.z;
    b.foes[0]!.safe = 0;
    setState(b.foes[0]!, 'idle');
    expect(until(b, () => input({ x: -1 }), (e) => e.type === 'hit' && e.id === b.foes[0]!.id, 20)).toMatchObject({ by: 'torcher' });
    untouched(b);
    // Y se apaga.
    for (let i = 0; i < 260 && b.hazards.includes(z!); i++) step(b, input({ x: -1 }));
    expect(b.hazards.includes(z!)).toBe(false);
  });
});

describe('los trucos de la etapa de rey', () => {
  it('los viejos conocidos traen otro final', () => {
    const w = later('guard', 80, 'rey');
    for (const [k, p] of Object.entries(CROWN)) { expect(knackOf(w, k as Kind)).toBe(p); expect(p.id).not.toBe(KNACKS[k as keyof typeof CROWN].id); }
    expect(knackOf(w, 'cultist')).toBe(KNACKS.cultist);
    expect(knackOf(w, 'wolf')).toBe(WAR.wolf);
  });

  it('guardia: a los dos tajos les sigue un tercero en rojo', () => {
    const a = later('guard', 80, 'rey');
    expect(until(a, still, trick, 60)).toMatchObject({ shout: CROWN.guard.shout });
    expect(until(a, shield, (e) => e.type === 'block' && 'heavy' in e && e.heavy === true)).toBeDefined();
    const b = later('guard', 80, 'rey');
    expect(until(b, wise('execute'), bare)).toBeDefined();
    untouched(b);
  });

  it('bandido: cruza dos veces, y acaba donde empezó', () => {
    const w = later('bandit', 80, 'rey');
    const sides = new Set<number>();
    const watch: Bot = (o) => { if (o.foes[0]!.beat === 1) sides.add(Math.sign(o.foes[0]!.x - o.hero.x)); return shield(o); };
    expect(until(w, watch, bare)).toBeDefined();
    expect(sides.size).toBe(2);
    expect(w.foes[0]!.x).toBeGreaterThan(w.hero.x);
    untouched(w);
  });

  it('arquero: tras el salto, dos flechas', () => {
    const w = later('archer', 100, 'rey');
    expect(until(w, still, trick, 30)).toMatchObject({ shout: CROWN.archer.shout });
    const f = w.foes[0]!;
    let arrows = 0;
    for (let i = 0; i < 160 && f.combo; i++) { const n = w.nextId; step(w, shield(w)); if (w.nextId > n) arrows++; }
    expect(arrows).toBe(2);
    untouched(w);
  });

  it('bruto: el último mazazo va hacia atrás', () => {
    const w = later('brute', 100, 'rey');
    const f = w.foes[0]!;
    f.shield = 0;
    begin(w, f, CROWN.brute, w.hero);
    const { facing: first } = f;
    // Quien le gana la espalda y se queda allí, se lo lleva.
    w.hero.x = f.x + 90;
    w.hero.z = f.z;
    w.hero.facing = -1;
    expect(until(w, still, hurt)).toMatchObject({ combo: 'revuelta' });
    expect(f.beat).toBe(2);
    expect(f.facing).toBe(-first);
  });

  it('cultista: levanta a cualquiera de los suyos que haya caído', () => {
    const w = later('cultist', 300, 'rey', ['merc']);
    setState(w.foes[1]!, 'dead');
    w.foes[1]!.t = 100;
    expect(until(w, still, (e) => e.type === 'summon', 300)).toBeDefined();
    expect(w.foes.filter((f) => f.kind === 'undead')).toHaveLength(1);
  });
});

describe('la dificultad', () => {
  it('cambia cómo pelean, y normal es el juego tal cual', () => {
    expect(RIGORS.normal.changes).toEqual({});
    const [easy, hard] = [RIGORS.facil.changes, RIGORS.dificil.changes];
    expect(easy.foeWindup!).toBeGreaterThan(1);
    expect(hard.foeWindup!).toBeLessThan(1);
    expect(easy.foeRest!).toBeGreaterThan(1);
    expect(hard.foeRest!).toBeLessThan(1);
    expect(easy.maxAttackers!).toBeLessThan(hard.maxAttackers!);
    // Todo cabe en el panel de afinar.
    for (const id of RIGOR_IDS) expect(sanitizeTuning({ ...DEFAULT_TUNING, ...RIGORS[id].changes })).toEqual({ ...DEFAULT_TUNING, ...RIGORS[id].changes });
  });

  it('se puede ir y volver sin que quede nada de la anterior, y lo guardado que no se entiende es normal', () => {
    const t = { ...DEFAULT_TUNING };
    applyRigor(t, DEFAULT_TUNING, 'dificil');
    expect(t.maxAttackers).toBe(3);
    applyRigor(t, DEFAULT_TUNING, 'normal');
    expect(t).toEqual(DEFAULT_TUNING);
    expect([null, 'x', 7, 'facil'].map(sanitizeRigor)).toEqual(['normal', 'normal', 'normal', 'facil']);
  });

  const raid = (seed: number, id: 'facil' | 'dificil') => createWorld(seed, { ...DEFAULT_TUNING, ...RIGORS[id].changes }, LEVELS.caravana, setupRaid(newCampaign(), 'caravana'));
  const SEEDS = [1, 2, 3, 4].map((s) => s * 77);
  it('en fácil llega al final quien aún no sabe', () => {
    for (const s of SEEDS) expect(play(raid(s, 'facil'), clumsy(), 6).finished, `semilla ${s}`).toBe(true);
  }, 30000);
  it('en difícil entran más golpes, y quien lee los golpes acaba igual', () => {
    const taken = (id: 'facil' | 'dificil'): number => SEEDS.reduce((n, s) => { const r = play(raid(s, id), reader, 25); expect(r.finished).toBe(true); return n + r.w.stats.hitsTaken; }, 0);
    expect(taken('dificil')).toBeGreaterThan(taken('facil') * 2);
  }, 30000);
});
