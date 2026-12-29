import { describe, expect, it } from 'vitest';
import { clock, MOST_NOTES, newDiary, note, pass, raidsOf, reopen, reportOf, sanitizeDiary } from '../src/beta/diary';
import { freshSlot, keyFor, slotFrom, TRIAL } from '../src/beta/profile';
import { changesOf, VARIANTS, variantsFrom } from '../src/beta/variants';
import { DEFAULT_TUNING, RULES, TUNING_FIELDS } from '../src/sim/tuning';
import { mercyOf } from '../src/sim/fighter';
import { LEVELS } from '../src/sim/levels';
import { createWorld } from '../src/sim/world';

const q = (s: string): URLSearchParams => new URLSearchParams(s);

describe('la partida de prueba', () => {
  it('sin `?beta` no existe, y se guarda donde siempre', () => {
    expect(TRIAL).toBeNull();
    expect(slotFrom(q(''), '4')).toBeNull();
    for (const name of ['partida', 'pantalla', 'sonido', 'ajustes']) expect(keyFor(name, null)).toBe(`ladron-rey:${name}`);
  });

  it('cada persona tiene su cajón, y ninguno es el de la partida normal', () => {
    expect([slotFrom(q('beta'), null), slotFrom(q('beta'), '3'), slotFrom(q('beta=5'), '3')]).toEqual([1, 3, 5]);
    for (const bad of ['beta=0', 'beta=-2', 'beta=hola', 'beta=1.5', 'beta=1000']) expect(slotFrom(q(bad), null)).toBe(1);
    const keys = [keyFor('partida', null), keyFor('partida', 1), keyFor('partida', 2), keyFor('partida', 12)];
    expect(new Set(keys).size).toBe(4);
  });

  it('«Otra persona» abre siempre uno sin estrenar', () => {
    expect(freshSlot(['ladron-rey:partida', 'otra-cosa'])).toBe(1);
    expect(freshSlot([keyFor('partida', 1), keyFor('diario', 7), 'ladron-rey:beta', 'ladron-rey:partida'])).toBe(8);
  });
});

describe('el diario de la prueba', () => {
  it('apagado no apunta nada', () => {
    const d = newDiary();
    note(d, 'entra', 'x'); pass(d, 900, 'el mapa');
    expect(d).toEqual(newDiary());
  });

  it('cuenta el tiempo de cada pelea, las caídas y dónde se dejó', () => {
    const d = { ...newDiary(), on: true };
    const wait = (s: number, where = 'la pelea'): void => { for (let i = 0; i < s * 2; i++) pass(d, 500, where); };
    reopen(d, 'teclado');
    note(d, 'entra', 'El callejón'); wait(10); note(d, 'pelea', 'Pelea 1 de 2'); wait(20); note(d, 'cae', 'capitán, por la espalda');
    wait(5); note(d, 'sigue', 'Pelea 1 de 2'); wait(15); note(d, 'gana'); wait(5); note(d, 'pelea', 'Pelea 2 de 2'); wait(8, 'El callejón, pelea 2 de 2');
    expect(raidsOf(d)[0]).toMatchObject({ name: 'El callejón', from: 0, to: 63, end: 'a medias', falls: ['Pelea 1 de 2: capitán, por la espalda'] });
    expect([...raidsOf(d)[0]!.fights]).toEqual([['Pelea 1 de 2', { time: 35, falls: 1 }], ['Pelea 2 de 2', { time: 8, falls: 0 }]]);
    // Quien vuelve a abrirlo para leerlo no borra dónde se quedó.
    reopen(d, 'teclado'); pass(d, 500, 'el título');
    expect(raidsOf(d)[0]!.end).toBe('cerró a medias');
    expect(reportOf(d, 'Prueba 1')).toContain('Dónde lo dejó: El callejón, pelea 2 de 2 (1:03).');
  });

  it('un parón largo no cuenta como juego', () => {
    const d = { ...newDiary(), on: true };
    pass(d, 3_600_000, 'el mapa');
    expect(d.time).toBe(1);
    expect(clock(125.4)).toBe('2:05');
  });

  it('lo guardado a medias o estropeado no rompe nada', () => {
    for (const bad of [null, 4, 'x', [], { notes: 'x' }, { time: -3, notes: [[1, 'inventado', ''], [1, 'gana'], null] }]) expect(sanitizeDiary(bad)).toEqual(newDiary());
    const long = { on: true, time: 9, last: 'x', notes: Array.from({ length: MOST_NOTES + 50 }, () => [1, 'gana', '']) };
    expect(sanitizeDiary(long).notes).toHaveLength(MOST_NOTES);
    const d = { ...newDiary(), on: true }; note(d, 'entra', 'a');
    expect(sanitizeDiary(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});

describe('lo que está por decidir', () => {
  it('el juego normal no lleva nada puesto', () => {
    expect(variantsFrom(q('prueba=respiro'))).toEqual([]);
    expect(changesOf([])).toEqual({});
    expect(DEFAULT_TUNING).toMatchObject({ firstBoss: 1, bossMercy: 0, heavyCost: 1, lastBoss: 1 });
  });

  it('se piden por la dirección, y caben en el panel de ajustes', () => {
    expect(variantsFrom(q('beta&prueba=pesado, Respiro,nada,pesado'))).toEqual(['respiro', 'pesado']);
    for (const [key, v] of Object.entries(changesOf(Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]))) {
      const f = TUNING_FIELDS.find((x) => x.key === key)!;
      expect(v, key).toBeGreaterThan(f.min);
      expect(v, key).toBeLessThanOrEqual(f.max);
    }
  });

  it('un jefe solo afloja con la prueba puesta, tras varias caídas y con tope', () => {
    const at = (falls: number, bossMercy: number): number => {
      const w = createWorld(3, { ...DEFAULT_TUNING, bossMercy }, LEVELS.torre);
      w.foes = [{ ...w.hero, id: 90, kind: 'sorcerer' }];
      w.falls = falls;
      return mercyOf(w);
    };
    expect([at(9, 0), at(DEFAULT_TUNING.mercyAt - 1, 1), at(DEFAULT_TUNING.mercyAt, 1), at(30, 1)]).toEqual([0, 0, 1, RULES.mercy.most]);
    expect(1 - RULES.mercy.soft * RULES.mercy.most * VARIANTS.respiro.bossMercy).toBeGreaterThan(0.5);
  });
});
