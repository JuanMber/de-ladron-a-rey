import type { SheetName } from './art';
import type { Pt } from './figure';
import { shaded } from './puppet';
import type { Bone, Box, Dot, Plate } from './rigs';
import type { Life } from './wild';

type Ctx = CanvasRenderingContext2D;
type Shade = 'plain' | 'far';

/** Lo que recibe quien pinta una criatura. */
export interface Look { flash: number; tell: number; danger: boolean; time: number; /** Lo que tarda de verdad en soltar el golpe. */ windup?: number; /** Cómo se mueve de la forma nueva; sin ella, como siempre. */ life?: Life }

export interface Kit {
  /** Pieza que gira por `at` y se planta en un punto. */
  plate(p: Plate, at: Pt, angle: number, shade?: Shade, o?: { flip?: boolean; alpha?: number }): void;
  /** Como `plate`, pero el lomo se dobla: `bend` dice cuánto baja cada punto a lo largo. */
  bowed(p: Plate, at: Pt, angle: number, long: number, bend: (x: number) => number): void;
  /** Hueso entre dos puntos. Con `stretch` llega justo; sin él, conserva su largo. */
  bone(b: Bone, from: Pt, to: Pt, shade?: Shade, stretch?: boolean): void;
  /** Dos huesos que doblan hacia `bend` para poner la punta en su sitio. Devuelve la articulación y la punta. */
  limb(upper: Bone, lower: Bone, top: Pt, tip: Pt, bend: 1 | -1, shade?: Shade): { joint: Pt; end: Pt };
}

/** Herramientas para montar una criatura con las piezas de su lámina, en coordenadas de 1024. */
export function kit(ctx: Ctx, sheet: SheetName, unit: number, flash: number): Kit {
  const base = ctx.globalAlpha;
  const stamp = ([x, y, w, h]: Box, at: Dot, shade: Shade, alpha = 1): void => {
    const img = shaded(sheet, shade);
    const k = img.width / 1024;
    ctx.globalAlpha = base * alpha;
    ctx.drawImage(img, x * k, y * k, w * k, h * k, x - at[0], y - at[1], w, h);
    if (flash > 0) {
      ctx.globalAlpha = base * alpha * flash * 0.55;
      ctx.drawImage(shaded(sheet, 'flash'), x * k, y * k, w * k, h * k, x - at[0], y - at[1], w, h);
    }
    ctx.globalAlpha = base;
  };
  const kitted: Kit = {
    plate(p, at, angle, shade = 'plain', { flip = false, alpha = 1 } = {}) {
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(angle);
      ctx.scale(flip ? -unit : unit, unit);
      stamp(p.box, p.at, shade, alpha);
      ctx.restore();
    },
    bowed(p, at, angle, long, bend) {
      const [x, y, w, h] = p.box;
      const each = w / BOWS;
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(angle);
      ctx.scale(unit * long, unit);
      for (let i = 0; i < BOWS; i++) {
        const from = x + each * i - p.at[0];
        const [a, b] = [bend(from * unit) / unit, bend((from + each) * unit) / unit];
        const slope = (b - a) / each;
        ctx.save();
        ctx.transform(1, slope, 0, 1, 0, a - slope * from);
        stamp([x + each * i, y, each + (i < BOWS - 1 ? 1.5 : 0), h], p.at, 'plain');
        ctx.restore();
      }
      ctx.restore();
    },
    bone(b, from, to, shade = 'plain', stretch = false) {
      const [bx, by] = [b.b[0] - b.a[0], b.b[1] - b.a[1]];
      ctx.save();
      ctx.translate(from.x, from.y);
      ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
      ctx.scale(stretch ? Math.hypot(to.x - from.x, to.y - from.y) / Math.hypot(bx, by) : unit, unit);
      ctx.rotate(-Math.atan2(by, bx));
      stamp(b.box, b.a, shade);
      ctx.restore();
    },
    limb(upper, lower, top, tip, bend, shade = 'plain') {
      const u = span(upper, unit);
      const v = span(lower, unit);
      const [dx, dy] = [tip.x - top.x, tip.y - top.y];
      const d = Math.max(Math.abs(u - v) + 1, Math.min(u + v - 0.4, Math.hypot(dx, dy)));
      const toward = Math.atan2(dy, dx);
      const open = Math.acos((u * u + d * d - v * v) / (2 * u * d));
      const joint = { x: top.x + Math.cos(toward - bend * open) * u, y: top.y + Math.sin(toward - bend * open) * u };
      const end = { x: top.x + Math.cos(toward) * d, y: top.y + Math.sin(toward) * d };
      kitted.bone(lower, joint, end, shade);
      kitted.bone(upper, top, joint, shade);
      return { joint, end };
    },
  };
  return kitted;
}

/** En cuántas tiras se dobla un lomo. */
const BOWS = 9;
const span = ({ a, b }: Bone, unit: number): number => Math.hypot(b[0] - a[0], b[1] - a[1]) * unit;

/** De una postura a otra, número a número. */
export function between<T extends Record<string, number>>(a: T, b: T, k: number): T {
  const out: Record<string, number> = { ...a };
  for (const key of Object.keys(a)) out[key] = a[key]! + (b[key]! - a[key]!) * k;
  return out as T;
}

export const ease = (k: number): number => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
/** Un punto de la lámina, llevado a donde queda al girar la pieza por `at`. */
export const carried = (dot: Dot, at: Dot, from: Pt, angle: number, unit: number): Pt => {
  const [x, y] = [(dot[0] - at[0]) * unit, (dot[1] - at[1]) * unit];
  return { x: from.x + x * Math.cos(angle) - y * Math.sin(angle), y: from.y + x * Math.sin(angle) + y * Math.cos(angle) };
};
/** Ha caído para no levantarse, o de momento. */
export const isFlat = (state: string): boolean => ['dead', 'down', 'finished', 'out'].includes(state);
/** Color del aviso: rojo si no se puede parar. */
export const tellColor = (danger: boolean): string => (danger ? '255,74,40' : '255,232,190');
