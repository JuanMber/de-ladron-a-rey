import { describe, expect, it } from 'vitest';
import { CUES, midi, pieceFor, read, type Mood, type Piece } from '../src/audio/score';
import { LEVELS, type LevelId } from '../src/sim/levels';

const STAGES = ['ladron', 'mercenario', 'rey'] as const;
const MOODS: readonly Mood[] = ['mapa', 'camino', 'acecho', 'pelea', 'silencio'];
const PLACES = Object.keys(LEVELS) as LevelId[];
const PIECES: [string, Piece][] = [
  ...STAGES.flatMap((s) => MOODS.map((m): [string, Piece] => [`${m} de ${s}`, pieceFor(m, s, null)])),
  ...PLACES.map((p): [string, Piece] => [`jefe de ${p}`, pieceFor('jefe', 'ladron', p)]),
  ...STAGES.flatMap((s) => (['victoria', 'ascenso', 'caida'] as const).map((c): [string, Piece] => [`${c} de ${s}`, CUES[s][c]])),
];
const FILES = Object.keys(import.meta.glob('../src/audio/orquesta/*.mp3')).map((f) => f.replace(/^.*\/(.+)\.mp3$/, '$1'));
const zones = (who: string): number[] => FILES.filter((f) => f.startsWith(`${who}-`)).map((f) => Number(f.split('-')[1]));

describe('partitura', () => {
  it.each(PIECES)('%s: los compases cuadran y todo se puede tocar', (_, p) => {
    expect(p.loop).toBeLessThan(p.form.length);
    for (const s of p.form) {
      const len = s.bars * p.bar;
      for (const { who, line } of s.parts) {
        const r = read(line, p.bar);
        expect(len % r.len, `${who}: ${line}`).toBe(0);
        for (const key of r.notes.flatMap((n) => n.keys)) {
          // Estirar una grabación más de una sexta ya no suena al instrumento.
          if (who !== 'coro') expect(Math.min(...zones(who).map((z) => Math.abs(z - key))), `${who} ${key}: ${line}`).toBeLessThanOrEqual(9);
        }
      }
      for (const { drum, line } of s.beats) {
        expect(FILES).toContain(drum);
        expect(line, drum).toMatch(/^[Xxo.]+$/);
        expect(len % line.length, `${drum}: ${line}`).toBe(0);
      }
    }
  });

  it('cada jefe tiene su música', () => {
    expect(new Set(PLACES.map((p) => pieceFor('jefe', 'rey', p))).size).toBe(PLACES.length);
  });

  it('lee las notas', () => {
    expect([midi('A4'), midi('C4'), midi('Bb3'), midi('C#5')]).toEqual([69, 60, 58, 73]);
    expect(read('D4:4 -:4 | F4+A4:8', 8)).toEqual({ notes: [{ at: 0, len: 4, keys: [62] }, { at: 8, len: 8, keys: [65, 69] }], len: 16 });
    expect(() => read('D4:3 | E4:4', 8)).toThrow();
  });
});
