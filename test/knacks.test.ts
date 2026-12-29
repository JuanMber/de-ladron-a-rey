import { describe, expect, it } from 'vitest';
import { applyRigor, RIGOR_IDS, RIGORS, sanitizeRigor } from '../src/campaign/rigor';
import { newCampaign, setupRaid } from '../src/campaign/campaign';
import { begin } from '../src/sim/ai';
import { ALL_KNACKS, dueKnack, knackBrief, KNACKS, knackTip, PRAYER } from '../src/sim/knacks';
import { LEVELS } from '../src/sim/levels';
import { ALL_PATTERNS, isWary } from '../src/sim/patterns';
import { DEFAULT_TUNING, sanitizeTuning } from '../src/sim/tuning';
import { setState } from '../src/sim/fighter';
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
    expect(new Set(ALL_KNACKS.map(([, p]) => p.id)).size).toBe(7);
    for (const [kind, p] of ALL_KNACKS) {
      expect(knackTip(kind, p.id).length).toBeGreaterThan(60);
      expect(knackBrief(kind, p.id).length).toBeLessThan(80);
      expect(shouts.filter((s) => s === p.shout).length).toBeLessThanOrEqual(1);
    }
  });

  it('no los vuelve de los que hay que aprenderse: el acero les entra igual', () => {
    for (const kind of Object.keys(KNACKS) as Kind[]) expect(isWary(facing(kind).foes[0]!)).toBe(false);
  });

  it('van por cuenta: uno de cada dos golpes, y ninguno mientras se aprende a pelear ni fuera de la primera etapa', () => {
    const w = facing('guard');
    w.tuning.tricks = 0.5;
    const f = w.foes[0]!;
    const turns = Array.from({ length: 6 }, () => { const k = dueKnack(w, f) !== null; f.turn++; return k; });
    expect(turns.filter(Boolean).length).toBe(3);
    expect(turns[0]).not.toBe(turns[1]);
    w.tuning.tricks = 1;
    expect(dueKnack(w, f)).not.toBeNull();
    const plain = w.setup;
    w.setup = { ...plain, veteran: true };
    expect(dueKnack(w, f)).toBeNull();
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
