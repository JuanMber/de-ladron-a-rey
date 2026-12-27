import { describe, expect, it } from 'vitest';
import { hatWay, namesFor, PadLearner, PadPicker, PadReader, sanitizeMaps, sourcesOf, translate, type PadMap, type RawPad } from '../src/pad';

const make = (over: Partial<RawPad> & { down?: number[]; count?: number } = {}): RawPad => {
  const { down = [], count = 12, ...rest } = over;
  return { id: 'USB Joystick (Vendor: 0079 Product: 0006)', mapping: '', index: 0, axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.2857], buttons: Array.from({ length: count }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })), ...rest };
};
const axes = (over: Record<number, number>): number[] => make().axes.map((v, i) => over[i] ?? v);
const read = (p: RawPad, map: PadMap | null = null) => new PadReader().read(translate(p, map));

describe('un joystick cualquiera', () => {
  it('uno estándar sin configurar pasa tal cual', () => {
    const p = make({ mapping: 'standard' });
    expect(translate(p, null)).toBe(p);
  });

  it('sin configurar ya anda y pega: palanca, cruceta de un eje y los botones de siempre', () => {
    expect(read(make({ axes: axes({ 0: 1 }) }))).toMatchObject({ x: 1, z: 0 });
    expect(read(make({ axes: axes({ 9: -1 }) }))).toMatchObject({ x: 0, z: -1 });
    expect(read(make({ axes: axes({ 9: 0.4286 }) }))).toMatchObject({ x: -1, z: 1 });
    expect(read(make({ down: [0] })).pressed).toEqual(['light']);
    expect(read(make({ down: [1] })).nav).toEqual(['accept']);
    expect(read(make())).toMatchObject({ x: 0, z: 0, busy: false });
  });

  it('la cruceta de un eje no manda nada en reposo ni antes de tocarla', () => {
    for (const v of [0, 1.2857, 3.2857, -1.5]) expect(hatWay(v), String(v)).toBeNull();
    expect([-1, -0.4286, 0.1429, 0.7143].map(hatWay)).toEqual([[0, -1], [1, 0], [0, 1], [-1, 0]]);
  });

  it('un acelerador quieto en un extremo no cuenta como tocarlo', () => { expect(read(make({ axes: axes({ 2: -1, 3: -1 }) }))).toMatchObject({ busy: false, scroll: 0 }); });

  it('manda lo configurado, y un botón no hace dos cosas', () => {
    const map: PadMap = { light: 'b1', up: 'a1+', down: 'a1-', block: 'a5+' };
    expect(read(make({ down: [1] }), map).pressed).toEqual(['light']);
    // Esquivar tenía el 2, que ahora pega: se queda con el que pegaba.
    expect(sourcesOf(false, map).dodge).toBe('b0');
    const all = Object.values(sourcesOf(false, { light: 'b3', dodge: 'b0', block: 'b7', start: 'b2', heavy: 'b1' }));
    expect(all).not.toContain(null);
    expect(new Set(all).size).toBe(all.length);
    expect(read(make({ axes: axes({ 1: 1 }) }), map).z).toBe(-1);
    expect(read(make({ axes: axes({ 5: 1 }) }), map).block).toBe(true);
    expect(read(make({ axes: axes({ 5: -1 }) }), map).block).toBe(false);
  });

  it('en uno estándar configurado, la cruceta y la palanca siguen', () => {
    const p = make({ mapping: 'standard', count: 17, axes: [0, 0, 0, 0], down: [0, 14] });
    expect(read(p, { light: 'b0', dodge: 'b2' })).toMatchObject({ x: -1, pressed: ['light'] });
  });

  it('los rótulos dicen el botón que hay que tocar', () => {
    expect(namesFor(make(), null)).toMatchObject({ light: 'Botón 1', dodge: 'Botón 2', accept: 'Botón 2' });
    expect(namesFor(make(), { light: 'b6' }).light).toBe('Botón 7');
    expect(namesFor(make({ mapping: 'standard', id: 'Xbox 360 Controller' }), { light: 'b0' })).toMatchObject({ light: 'A', heavy: 'Y' });
  });

  it('manda el último que se toca, no el primero enchufado', () => {
    const k = new PadPicker();
    const dull = make({ id: 'teclado', index: 0 });
    const stick = (o = {}) => make({ index: 1, ...o });
    expect(k.pick([dull, stick()])).toBeNull();
    expect(k.pick([dull, stick({ down: [3] })])?.index).toBe(1);
    expect(k.pick([dull, stick()])?.index).toBe(1);
    expect(k.pick([make({ index: 0, axes: axes({ 0: 1 }) }), stick()])?.index).toBe(0);
    expect(k.pick([stick()])).toBeNull();
  });

  it('una configuración guardada a medias no rompe nada', () => {
    expect(sanitizeMaps(null)).toEqual({});
    expect(sanitizeMaps({ a: { light: 'b3', heavy: 'x9', grab: 4, nada: 'b1' }, b: 7, c: { light: '' } })).toEqual({ a: { light: 'b3' } });
  });
});

describe('aprender los botones', () => {
  const hear = (ear: PadLearner, p: RawPad, wants: 'way' | 'button', frames = 1) => { let got: string | null = null; for (let i = 0; i < frames; i++) got = ear.read(p, wants) ?? got; return got; };

  it('oye la palanca, la cruceta, un botón y un gatillo, soltando entre medias', () => {
    const ear = new PadLearner();
    const rest = make({ axes: axes({ 5: -1 }) });
    expect(hear(ear, rest, 'way', 12)).toBeNull();
    expect(hear(ear, make({ axes: axes({ 1: -1, 5: -1 }) }), 'way', 30)).toBe('a1-');
    expect(hear(ear, rest, 'way', 12)).toBeNull();
    expect(hear(ear, make({ axes: axes({ 9: -0.4286, 5: -1 }) }), 'way')).toBe('h9r');
    expect(hear(ear, rest, 'button', 12)).toBeNull();
    expect(hear(ear, make({ down: [7], axes: rest.axes }), 'button', 60)).toBe('b7');
    expect(hear(ear, rest, 'button', 12)).toBeNull();
    expect(hear(ear, make({ axes: axes({ 5: 1 }) }), 'button')).toBe('a5+');
  });

  it('el botón con el que se abrió no cuenta', () => {
    const ear = new PadLearner();
    expect(hear(ear, make({ down: [1] }), 'button', 40)).toBeNull();
    expect(hear(ear, make(), 'button', 12)).toBeNull();
    expect(hear(ear, make({ down: [1] }), 'button')).toBe('b1');
  });

  it('un gatillo que dice 0 hasta que se toca no confunde', () => {
    const ear = new PadLearner();
    hear(ear, make(), 'button', 12);
    expect(hear(ear, make({ axes: axes({ 5: -1 }) }), 'button', 60)).toBeNull();
    expect(hear(ear, make({ axes: axes({ 5: 1 }) }), 'button')).toBe('a5+');
  });
});
