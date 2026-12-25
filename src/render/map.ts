import { VIEW_W } from '../sim/world';
import { art } from './art';
import { blaze, flicker, glow } from './blaze';
import { VIEW_H, vignette } from './scene';

type Ctx = CanvasRenderingContext2D;

/** La ciudad de los ladrones y su comarca de noche, en un solo cuadro. */
export function paintMap(): (ctx: Ctx, time: number) => void {
  const img = art('mapa-ladron');
  return (out, time) => {
    out.drawImage(img, 0, 0, VIEW_W, VIEW_H);
    const beat = flicker(time);
    glow(out, 112, 262, 150, 90, 0.35 * beat);
    blaze(out, 112, 270, time, 0.34, 'fire', 16);
    glow(out, 230, 462, 150, 170, 0.26 + 0.12 * Math.sin(time * 1.7), 'witch');
    vignette(out);
  };
}

/** Ventanas encendidas de la fortaleza. */
const WINDOWS = [[466, 127], [477, 144], [446, 167], [476, 179], [377, 192]] as const;
/** Las hogueras de los dos ejércitos, una a cada lado del río. */
const CAMPFIRES = [[298, 361], [592, 367]] as const;

/** La frontera al atardecer: colinas en guerra, un río y una fortaleza que manda sobre todo. */
export function paintFrontier(): (ctx: Ctx, time: number) => void {
  const img = art('mapa-frontera');
  return (out, time) => {
    out.drawImage(img, 0, 0, VIEW_W, VIEW_H);
    for (const [i, [x, y]] of WINDOWS.entries()) glow(out, x, y, 26, 30, 0.42 * flicker(time * 0.5 + i * 5));
    for (const [i, [x, y]] of CAMPFIRES.entries()) {
      glow(out, x, y - 2, 74, 40, 0.42 * flicker(time + i * 3));
      blaze(out, x, y, time + i * 3, 0.17, 'fire', 12);
    }
    vignette(out);
  };
}
