import { describe, expect, it } from 'vitest';
import { isZoomed, stopsWheel, viewportFor } from '../src/ui/zoom';

const wheel = (deltaY: number, ctrlKey = true, deltaMode = 0) => ({ deltaY, ctrlKey, deltaMode });

describe('la ampliación de la página', () => {
  it('un pellizco en el panel táctil no la amplía', () => {
    expect(stopsWheel(wheel(-6.5), 1)).toBe(true);
    expect(stopsWheel(wheel(6.5), 1)).toBe(true);
  });
  it('ya ampliada, cerrar el pellizco la devuelve y abrirlo no la amplía más', () => {
    expect(stopsWheel(wheel(6.5), 2)).toBe(false);
    expect(stopsWheel(wheel(-6.5), 2)).toBe(true);
  });
  it('desplazarse y el tamaño de letra del navegador siguen como siempre', () => {
    expect(stopsWheel(wheel(6.5, false), 1)).toBe(false);
    expect(stopsWheel(wheel(-100), 1)).toBe(false);
    expect(stopsWheel(wheel(-3, true, 1), 1)).toBe(false);
  });
  it('los redondeos no cuentan como ampliación', () => {
    expect(isZoomed(1)).toBe(false);
    expect(isZoomed(1.01)).toBe(false);
    expect(isZoomed(1.2)).toBe(true);
  });
  it('al móvil se le pide que no amplíe, con muesca o sin ella', () => {
    for (const fill of [true, false]) expect(viewportFor(fill)).toMatch(/maximum-scale=1\b.*user-scalable=no/);
    expect(viewportFor(true)).toContain('viewport-fit=cover');
  });
});
