import { describe, expect, it } from 'vitest';
import { Controls } from '../src/input';
import { FixedStep } from '../src/loop';

describe('controles', () => {
  it('cada pulsación cuenta una vez aunque la tecla siga abajo', () => {
    const c = new Controls();
    c.keyDown('KeyJ');
    c.keyDown('KeyJ', true);
    expect(c.sample().light).toBe(true);
    expect(c.sample().light).toBe(false);
  });
  it('direcciones opuestas se anulan', () => {
    const c = new Controls();
    c.keyDown('KeyA');
    c.keyDown('ArrowRight');
    expect(c.sample().x).toBe(0);
  });
  it('al perder el foco suelta lo que estuviera pulsado', () => {
    const c = new Controls();
    c.keyDown('KeyD');
    c.keyDown('KeyL');
    c.setStick(1, 1);
    c.releaseAll();
    expect(c.sample()).toMatchObject({ x: 0, z: 0, block: false });
  });
  it('con el pulgar, Ligero justo después de Bloquear cuenta como los dos a la vez; más tarde, no', () => {
    const after = (samples: number): boolean => {
      const c = new Controls();
      c.touchDown('block');
      c.sample();
      c.touchUp('block');
      for (let i = 0; i < samples; i++) c.sample();
      c.touchDown('light');
      return c.sample().block;
    };
    expect(after(12)).toBe(true);
    expect(after(40)).toBe(false);
  });
  it('no captura teclas ajenas al juego', () => {
    expect(new Controls().keyDown('Tab')).toBe(false);
  });
});

describe('paso fijo', () => {
  const stepsIn = (hz: number) => {
    const s = new FixedStep();
    let n = 0;
    for (let i = 0; i < hz * 10; i++) n += s.advance(1000 / hz);
    return n;
  };
  it('va igual de rápido a 30, 60, 120 y 144 Hz', () => {
    for (const hz of [30, 60, 120, 144]) expect(Math.abs(stepsIn(hz) - 600)).toBeLessThanOrEqual(1);
  });
  it('tras un parón largo no salta', () => {
    expect(new FixedStep().advance(60000)).toBeLessThanOrEqual(6);
  });
});
