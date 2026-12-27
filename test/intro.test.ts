import { describe, expect, it } from 'vitest';
import { TAKES } from '../src/audio/mixer';
import { BAND, camAt, ENDS, FLASHES, lineAt, LINES, reach, SHOTS, shotsAt, skips, SOUNDS, TITLE_AT } from '../src/campaign/intro';

const FILES = Object.keys(import.meta.glob('../public/intro/*')).map((f) => f.replace(/^.*\//, ''));
const DEPTHS = Object.keys(import.meta.glob('../src/render/intro/*')).map((f) => f.replace(/^.*\/(.+)\.webp$/, '$1'));

describe('la intro', () => {
  it('están todos los cuadros, sus fondos, sus clips, la música y la voz, y no sobra ninguno', () => {
    const names = SHOTS.map((s) => s.picture);
    // La portada ya va dentro del juego.
    expect(FILES.sort()).toEqual([...names.filter((n) => n !== 'portada').map((n) => `${n}.webp`), ...names.map((n) => `${n}.mp4`), 'musica.mp3', 'voz.mp3'].sort());
    expect(DEPTHS.sort()).toEqual([...names].sort());
  });

  it('siempre hay un cuadro delante, y cada fundido acaba antes del siguiente', () => {
    for (let t = 0; t < ENDS; t += 0.05) expect(shotsAt(t).length).toBeGreaterThan(0);
    SHOTS.forEach((s, i) => expect(s.from + s.fade).toBeLessThan(SHOTS[i + 1]?.from ?? TITLE_AT));
    expect(shotsAt(SHOTS[3]!.from + 0.1).map((x) => x.shot.picture)).toEqual(['batalla', 'montes']);
  });

  it('las frases no se pisan, da tiempo a leerlas y acaban antes de que salga el nombre', () => {
    LINES.forEach((l, i) => {
      expect(l.until).toBeLessThanOrEqual(LINES[i + 1]?.from ?? TITLE_AT);
      expect(l.text.length / (l.until - l.from), l.text).toBeLessThan(17);
      expect(lineAt((l.from + l.until) / 2)).toBe(l);
    });
    expect(ENDS - TITLE_AT).toBeGreaterThan(3);
  });

  it('la cámara no enseña nunca el borde del cuadro', () => {
    for (const shot of SHOTS) for (const still of [false, true]) for (let k = 0; k <= 1; k += 0.05) {
      const c = camAt(shot, shot.from + k * 14, still);
      const r = reach(c);
      expect(r, shot.picture).toBeLessThanOrEqual(0.5);
      for (const v of [c.x, c.y]) { expect(v - r, shot.picture).toBeGreaterThanOrEqual(-1e-9); expect(v + r, shot.picture).toBeLessThanOrEqual(1 + 1e-9); }
      if (still) expect([c.side, c.push]).toEqual([0, 0]);
    }
  });

  it('ningún clip baja más de lo que tapa la banda, y el del final no baja', () => {
    for (const s of SHOTS) expect(s.low ?? 0, s.picture).toBeLessThan(BAND);
    expect(SHOTS.at(-1)!.low).toBeUndefined();
  });

  it('los golpes y los relámpagos caen dentro, y el trueno llega después de la luz', () => {
    for (const s of SOUNDS) { expect(TAKES).toContain(s.take); expect(s.at).toBeLessThan(ENDS); }
    for (const f of FLASHES) expect(SOUNDS.some((s) => s.take === 'trueno' && s.at > f && s.at < f + 1), String(f)).toBe(true);
  });

  it('la salta cualquier tecla menos las que se pulsan para otra cosa', () => {
    for (const code of ['Space', 'Enter', 'Escape', 'KeyJ', 'KeyF', 'ArrowLeft', 'Digit1', 'Numpad0', 'Backspace']) expect(skips(code), code).toBe(true);
    for (const code of ['ShiftLeft', 'ControlRight', 'AltLeft', 'MetaLeft', 'Tab', 'CapsLock', 'NumLock', 'F5', 'F12', 'AudioVolumeUp', 'MediaPlayPause', 'PrintScreen', '']) expect(skips(code), code).toBe(false);
  });
});
