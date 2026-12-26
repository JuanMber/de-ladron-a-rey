import { describe, expect, it } from 'vitest';
import { moodOf } from '../src/audio';
import { LAYERS } from '../src/audio/bed';
import { TAKES } from '../src/audio/mixer';
import { cueFor, trackFor, TRACKS, type Cue, type Mood } from '../src/audio/music';
import { LEVELS } from '../src/sim/levels';
import { DEFAULT_TUNING } from '../src/sim/tuning';
import { createWorld } from '../src/sim/world';

const FILES = Object.keys(import.meta.glob('../src/audio/sounds/*.mp3'));
const BEDS = Object.keys(import.meta.glob('../src/audio/ambiente/*.mp3'));
const MUSIC = Object.keys(import.meta.glob('../public/pistas/*.mp3'));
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

  it('cada ambiente y cada pista tienen su archivo, y no sobra ninguno', () => {
    const names = (files: string[]): string[] => files.map((f) => f.replace(/^.*\/(.+)\.mp3$/, '$1')).sort();
    expect(names(BEDS)).toEqual([...LAYERS].sort());
    expect(names(MUSIC)).toEqual(Object.keys(TRACKS).sort());
  });

  it('cada momento de cada nivel tiene música, y suenan todas', () => {
    const used = new Set<string>(['tema']);
    for (const stage of ['ladron', 'mercenario', 'rey'] as const) {
      for (const mood of ['mapa', 'camino', 'acecho', 'pelea', 'silencio'] satisfies Mood[]) used.add(trackFor(mood, stage, null));
      for (const cue of ['victoria', 'ascenso', 'caida'] satisfies Cue[]) used.add(cueFor(cue, stage));
    }
    for (const l of Object.values(LEVELS)) used.add(trackFor('jefe', 'rey', l.id));
    expect([...used].sort()).toEqual(Object.keys(TRACKS).sort());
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
