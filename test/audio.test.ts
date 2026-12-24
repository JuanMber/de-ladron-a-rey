import { describe, expect, it } from 'vitest';
import { moodOf } from '../src/audio';
import { TAKES } from '../src/audio/mixer';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';

const FILES = Object.keys(import.meta.glob('../src/audio/sounds/*.mp3'));
const CODE = Object.values(import.meta.glob<string>('../src/audio/*.ts', { query: '?raw', import: 'default', eager: true }))
  .filter((s) => !s.includes('export const TAKES')).join('');

describe('sonido', () => {
  it('cada grabación de la lista existe, y no sobra ninguna', () => {
    const files = new Set(FILES.map((f) => f.replace(/^.*\/(.+)-\d+\.mp3$/, '$1')));
    expect([...files].sort()).toEqual([...TAKES].sort());
  });

  it('se usan todas las grabaciones que se cargan', () => {
    expect(TAKES.filter((t) => !CODE.includes(`'${t}'`))).toEqual([]);
  });

  it('la música sigue a la pelea y se calla antes del jefe', () => {
    const w = createWorld(1, DEFAULT_TUNING);
    const last = w.level.encounters.length - 1;
    expect(moodOf(w)).toBe('camino');
    w.phase = 'fight';
    expect(moodOf(w)).toBe('pelea');
    w.phase = 'prowl';
    expect(moodOf(w)).toBe('acecho');
    w.encounter = last;
    w.phase = 'walk';
    expect(moodOf(w)).toBe('silencio');
    w.phase = 'fight';
    expect(moodOf(w)).toBe('jefe');
  });
});
