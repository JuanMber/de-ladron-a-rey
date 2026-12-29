import { TWIST } from './figure';
import type { Plate } from './rigs';

type Ctx = CanvasRenderingContext2D;
type Stamp = (box: readonly [number, number, number, number]) => void;

/** Lo que cuelga: dónde va y a qué velocidad, respecto a quien lo lleva. */
export interface Hang { x: number; v: number }

/** Un muelle flojo: `pull` lo deja atrás, y al parar se mece un poco y vuelve. */
export function swayed(h: Hang, pull: number): Hang {
  const v = (h.v - h.x * 0.075 - pull * 0.13) * 0.8;
  const x = Math.max(-1.4, Math.min(1.4, h.x + v));
  return Math.abs(x) + Math.abs(v) < 0.004 ? { x: 0, v: 0 } : { x, v };
}

const TORSO = 8;
const SKIRT = 5;

/** El tronco: se inclina entero, sin escalones, y a tiras se estrecha hacia los hombros. `size`: lo que mide un punto de lámina. */
export function twisted(ctx: Ctx, plate: Plate, tw: number, size: number, stamp: Stamp): void {
  const [x, y, w, h] = plate.box;
  const lean = (-tw * TWIST) / size / h;
  const foot = y + h;
  for (let i = 0; i < TORSO; i++) {
    const wide = 1 - Math.abs(tw) * 0.1 * (1 - (i + 0.5) / TORSO);
    ctx.save();
    ctx.transform(wide, 0, lean, 1, plate.at[0] * (1 - wide) - lean * foot, 0);
    stamp([x, y + (h * i) / TORSO, w, h / TORSO + (i < TORSO - 1 ? 1.5 : 0)]);
    ctx.restore();
  }
}

/** El faldón: el cinturón no se mueve; de ahí abajo, cada tira se queda más atrás que la de encima. */
export function skirt(ctx: Ctx, plate: Plate, hang: number, time: number, stamp: Stamp): void {
  const [x, y, w, h] = plate.box;
  const top = h * 0.36;
  stamp([x, y, w, top + 1.5]);
  let off = 0;
  const each = (h - top) / SKIRT;
  for (let i = 0; i < SKIRT; i++) {
    const from = y + top + each * i;
    const shear = hang * 0.42 * ((i + 1) / SKIRT) + Math.sin(time * 2.1 - i * 0.8) * 0.015 * i;
    ctx.save();
    ctx.transform(1, 0, shear, 1, off - shear * from, 0);
    stamp([x, from, w, each + (i < SKIRT - 1 ? 1.5 : 0)]);
    ctx.restore();
    off += shear * each;
  }
}
