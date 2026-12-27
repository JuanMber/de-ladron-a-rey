import { describe, expect, it } from 'vitest';
import { kingCampaign, newCampaign, setupRaid, veteranCampaign } from '../src/campaign/campaign';
import { openPattern } from '../src/sim/ai';
import { hurt, isFighting, timing } from '../src/sim/fighter';
import { bossOnly, LEVELS, type LevelId } from '../src/sim/levels';
import { ALL_PATTERNS, isTaught, isWary, tipOf } from '../src/sim/patterns';
import { DEFAULT_TUNING, RULES } from '../src/sim/tuning';
import type { Fighter, Input, Kind, SimEvent, World } from '../src/sim/types';
import { createWorld, step } from '../src/sim/world';
import { dodger, masher, play, reader, roller, type Bot } from './bots';
import { arena, input } from './helpers';

/** El jefe solo ante el héroe, a punto de empezar la serie `id`. */
function facing(kind: Kind, id: string, dx = 100): { w: World; f: Fighter } {
  const w = arena([{ kind, dx }]);
  const f = w.foes[0]!;
  const late = id === 'cinco' || id === 'dos' || id === 'rebota' || id === 'pulso' || id === 'espejo' || id === 'burla';
  if (late) f.hp = f.maxHp * 0.5;
  // Que los cambios de parte no interrumpan.
  f.stage = kind === 'warlock' ? 3 : 9;
  for (f.turn = late ? 100 : 0; f.turn < 110; f.turn++) {
    const turn = f.turn;
    openPattern(w, f);
    if (f.combo!.id === id) break;
    w.foes = [f];
    f.turn = turn;
  }
  w.events = [];
  return { w, f };
}
type Act = (w: World, f: Fighter) => Partial<Input>;
const until = (w: World, f: Fighter, act: Act, done: (e: SimEvent) => boolean, most = 600): SimEvent | undefined => {
  for (let i = 0; i < most; i++) { step(w, input(act(w, f))); const e = w.events.find(done); if (e) return e; }
  return undefined;
};
const bared = (e: SimEvent): boolean => e.type === 'bare';
const still: Act = () => ({});
const left = (w: World, f: Fighter): number => (f.attack ? timing(w, f, f.attack).windup - f.t : 999);

describe('el truco de cada jefe', () => {
  it('no hay dos series iguales, y todas se explican al caer', () => {
    const shouts = ALL_PATTERNS.map(([, p]) => p.shout).filter(Boolean);
    expect(new Set(shouts).size).toBe(shouts.length);
    for (const [kind, p] of ALL_PATTERNS) expect(tipOf(kind, p.id).length, `${kind}/${p.id}`).toBeGreaterThan(40);
    expect(new Set(ALL_PATTERNS.map(([k]) => k)).size).toBe(14);
  });

  it('el Tuerto: aguantar los tres cuchillos en guardia lo deja sin ninguno', () => {
    const { w, f } = facing('chief', 'tres', 320);
    let knives = 0;
    until(w, f, (o) => { knives = Math.max(knives, o.nextId); return { block: true, x: 0.01 }; }, bared);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(f.bare).toBeGreaterThan(80);
  });

  it('el sacerdote: un golpe le corta el rezo; si acaba, se cura y levanta a otro', () => {
    const cut = facing('priest', 'rezo');
    for (let i = 0; i < 40; i++) step(cut.w, input());
    hurt(cut.w, cut.f, { id: 'light', fromX: cut.w.hero.x, attacker: cut.w.hero });
    expect(cut.f.bare).toBeGreaterThan(90);
    const whole = facing('priest', 'rezo');
    whole.f.hp = 100;
    expect(until(whole.w, whole.f, still, (e) => e.type === 'mend')).toBeDefined();
    expect(whole.f.hp).toBeGreaterThan(110);
    expect(whole.w.foes.some((o) => o.kind === 'undead')).toBe(true);
  });

  it('Yara: darle al de verdad lo abre y deshace las copias; tocar una copia la hace estallar', () => {
    const { w, f } = facing('sorcerer', 'espejo', 300);
    const copies = w.foes.filter((o) => o.illusion);
    expect(copies).toHaveLength(2);
    for (const c of [f, ...copies]) expect(Math.abs(c.x - w.hero.x)).toBeGreaterThan(120);
    hurt(w, copies[0]!, { id: 'light', fromX: w.hero.x, attacker: w.hero });
    expect(w.hazards.some((z) => z.kind === 'fire')).toBe(true);
    expect(f.bare).toBe(0);
    hurt(w, f, { id: 'light', fromX: w.hero.x, attacker: w.hero });
    expect(f.bare).toBeGreaterThan(90);
    expect(w.foes.filter((o) => o.illusion && isFighting(o))).toHaveLength(0);
  });

  it('Brenna: te cruza y vuelve a darte por el otro lado', () => {
    const { w, f } = facing('lieutenant', 'espalda');
    const before = Math.sign(f.x - w.hero.x);
    until(w, f, (o, b) => ({ block: true, x: Math.sign(b.x - o.hero.x) }), (e) => e.type === 'swing' && e.id === f.id && f.beat === 1);
    expect(Math.sign(f.x - w.hero.x)).toBe(-before);
    expect(until(w, f, (o, b) => ({ block: true, x: Math.sign(b.x - o.hero.x) }), bared)).toBeDefined();
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('el caballero de bronce: la guardia quieta no lo abre; levantada en el momento, sí', () => {
    const held = facing('knight', 'lanza');
    expect(until(held.w, held.f, () => ({ block: true, x: 0.01 }), bared, 240)).toBeUndefined();
    const just = facing('knight', 'lanza');
    expect(until(just.w, just.f, (w, f) => ({ block: left(w, f) <= 8, x: left(w, f) < 20 ? 1 : 0 }), bared, 240)).toBeDefined();
    expect(just.w.hero.hp).toBe(just.w.hero.maxHp);
  });

  it('Murtagh: el hacha va, vuelve a su mano, y mientras tanto está vendido', () => {
    const { w, f } = facing('warlord', 'vuelve', 320);
    const aside: Act = () => ({ z: 1 });
    expect(until(w, f, aside, bared)).toBeDefined();
    expect(until(w, f, aside, (e) => e.type === 'wheel')).toBeDefined();
    expect(f.bare).toBeGreaterThan(0);
    expect(until(w, f, aside, (e) => e.type === 'caught')).toBeDefined();
    for (let i = 0; i < 4; i++) step(w, input());
    expect(f.bare).toBe(0);
    expect(w.shots).toHaveLength(0);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('Murtagh: quien se queda en la calle del hacha se la lleva dos veces', () => {
    const { w, f } = facing('warlord', 'vuelve', 320);
    let hits = 0;
    until(w, f, (o) => { hits += o.events.filter((e) => e.type === 'hit' && e.id === 0).length; return {}; }, (e) => e.type === 'caught');
    expect(hits).toBe(2);
  });

  it('el simio: si te apartas se estrella y se hace daño; si no, no', () => {
    const missed = facing('ape', 'embiste', 300);
    expect(until(missed.w, missed.f, (w, f) => ({ z: left(w, f) < RULES.beatLock + 4 ? 1 : 0 }), bared)).toBeDefined();
    expect(missed.f.hp).toBeLessThan(missed.f.maxHp);
    const caught = facing('ape', 'embiste', 300);
    expect(until(caught.w, caught.f, still, bared, 200)).toBeUndefined();
    expect(caught.w.hero.hp).toBeLessThan(caught.w.hero.maxHp);
  });

  it('Ulmar: si retrocedes, sus flechas le caen a él', () => {
    const { w, f } = facing('general', 'andanada', 160);
    expect(until(w, f, () => ({ x: -1 }), bared)).toBeDefined();
    expect(f.hp).toBeLessThan(f.maxHp);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });

  it('Ascalante: picar cuesta un tajo; esperar y rodar lo deja vendido', () => {
    const bitten = facing('outlaw', 'reto', 80);
    until(bitten.w, bitten.f, (w) => ({ light: w.frame % 12 === 0 }), (e) => e.type === 'hit' && e.id === 0, 160);
    expect(bitten.w.hero.hp).toBeLessThan(bitten.w.hero.maxHp);
    expect(bitten.f.hp).toBe(bitten.f.maxHp);
    const calm = facing('outlaw', 'reto', 80);
    expect(until(calm.w, calm.f, (w, f) => ({ dodge: f.beat === 1 && left(w, f) === 6, x: -1, z: 1 }), bared)).toBeDefined();
    expect(calm.w.hero.hp).toBe(calm.w.hero.maxHp);
  });

  it('Ascalante: aunque no provoque, a un golpe en su guardia contesta; por la espalda, no', () => {
    const { w, f } = facing('outlaw', 'esgrima', 80);
    const calm = (): void => { f.combo = null; f.attack = null; f.state = 'idle'; f.t = 0; f.beat = 0; };
    calm();
    hurt(w, f, { id: 'light', fromX: w.hero.x, attacker: w.hero });
    expect(f.hp).toBe(f.maxHp);
    expect(f.combo!.id).toBe('respuesta');
    expect(w.hero.state).toBe('stagger');
    // Esquivarle la respuesta no lo abre: picar nunca sale a cuenta.
    w.hero.z = f.z > 30 ? 0 : 70;
    expect(until(w, f, still, bared, 70)).toBeUndefined();
    calm();
    hurt(w, f, { id: 'light', fromX: f.x - f.facing * 60, attacker: w.hero });
    expect(f.hp).toBeLessThan(f.maxHp);
  });

  it('Strabonus: de frente es un muro; por la espalda se abre, porque no se vuelve', () => {
    const { w, f } = facing('overlord', 'muro', 90);
    hurt(w, f, { id: 'light', fromX: w.hero.x, attacker: w.hero });
    expect(f.bare).toBe(0);
    w.hero.x = f.x - f.facing * 80;
    const { facing: was } = f;
    for (let i = 0; i < 30; i++) step(w, input());
    expect(f.facing).toBe(was);
    hurt(w, f, { id: 'light', fromX: w.hero.x, attacker: w.hero });
    expect(f.bare).toBeGreaterThan(90);
  });

  it('Tsotha-lanti: su orbe vuelve de un tajo; herido, te lo devuelve una vez', () => {
    const swat: Act = (w) => {
      const s = w.shots.find((o) => o.owner !== undefined && !o.mine);
      return { light: s !== undefined && Math.abs(s.x - w.hero.x) < 115, x: 0.01 };
    };
    const returns = (id: string): { mine: number; his: number; f: Fighter } => {
      const { w, f } = facing('warlock', id, 420);
      const seen = { mine: 0, his: 0, f };
      until(w, f, (o, b) => { for (const e of o.events) if (e.type === 'returned') { if (e.id === 0) seen.mine++; else seen.his++; } return swat(o, b); }, bared, 500);
      return seen;
    };
    const first = returns('orbe');
    expect(first.mine).toBeGreaterThan(0);
    expect(first.his).toBe(0);
    expect(first.f.bare).toBeGreaterThan(90);
    expect(returns('pulso')).toMatchObject({ mine: 2, his: 1 });
  });

  it('a los magos el acero les entra; a los de armas, de frente y en guardia, apenas', () => {
    const w = arena([{ kind: 'priest', dx: 100 }, { kind: 'chief', dx: 100 }, { kind: 'sorcerer', dx: 100 }]);
    expect(w.foes.map(isTaught)).toEqual([true, true, true]);
    expect(w.foes.map(isWary)).toEqual([false, true, false]);
    expect(RULES.waryHurt).toBeLessThan(0.5);
  });
});

const FIGHTS: readonly [LevelId, () => ReturnType<typeof newCampaign>, Partial<ReturnType<typeof setupRaid>>][] = [
  ['caravana', newCampaign, {}], ['mazmorras', newCampaign, {}], ['torre', newCampaign, {}],
  ['aldea', veteranCampaign, {}], ['puente', veteranCampaign, { against: 'corona' }], ['puente', veteranCampaign, { against: 'clanes' }],
  ['foso', veteranCampaign, {}], ['fortaleza', veteranCampaign, {}],
  ['alcoba', kingCampaign, {}], ['shamar', kingCampaign, {}], ['shamu', kingCampaign, {}],
];
describe('contra los jefes, golpear y rodar no basta; saber el truco sí', () => {
  it.each(FIGHTS)('%s', (id, make, more) => {
    const level = bossOnly(LEVELS[id]);
    const seeds = Array.from({ length: 10 }, (_, i) => (i + 1) * 61);
    const wins = (bot: Bot, n = seeds.length): number =>
      seeds.slice(0, n).filter((s) => play(createWorld(s, { ...DEFAULT_TUNING }, level, { ...setupRaid(make(), id), ...more }, level.encounters.length - 1), bot, 0, 60 * 60 * 6).finished).length;
    for (const bot of [dodger, masher, roller('heavy'), roller('light')]) expect(wins(bot, 5)).toBeLessThanOrEqual(1);
    expect(wins(reader)).toBeGreaterThanOrEqual(6);
  }, 60_000);
});
