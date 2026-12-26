import { HUE_RGB, hold, type Hue, type Lamp } from './blaze';
import { LIGHT, rgba, type Mood, type Rgb, SHADE } from './look';
import { makeCanvas } from './paint';
import { GROUND } from './scene';

type Ctx = CanvasRenderingContext2D;

/** Lo que le llega a un cuerpo: de qué lado, de qué color y con cuánta fuerza. */
export interface Lit { side: number; k: number; color: Rgb }

const DARK: Lit = { side: 0, k: 0, color: [255, 160, 80] };

/** Suma lo que echan los fuegos cercanos. Se apaga con la distancia y con lo lejos que quede de la pared. */
export function litBy(lights: readonly Lamp[], x: number, y: number): Lit {
  let k = 0;
  let side = 0;
  let color = DARK.color;
  let best = 0;
  for (const l of lights) {
    const dx = l.x - x;
    if (Math.abs(dx) > l.r) continue;
    const d = Math.hypot(dx, (l.y - y) * LIGHT.tall);
    const reach = Math.max(0, 1 - d / l.r);
    const here = reach * reach * (3 - 2 * reach) * l.power;
    if (here <= 0.01) continue;
    k += here;
    side += here * Math.max(-1, Math.min(1, dx / 70));
    if (here > best) { best = here; color = HUE_RGB[l.hue]; }
  }
  return k <= 0 ? DARK : { side: side / k, k: Math.min(1, k), color };
}

let blot: HTMLCanvasElement | null = null;
/** Mancha redonda y blanda: todas las sombras salen de aquí. */
function smudge(): HTMLCanvasElement {
  if (blot) return blot;
  const [c, ctx] = makeCanvas(96, 96);
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, 'rgba(5,3,6,1)'); g.addColorStop(0.45, 'rgba(5,3,6,.78)'); g.addColorStop(0.78, 'rgba(5,3,6,.24)'); g.addColorStop(1, 'rgba(5,3,6,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return blot = c;
}
export function smear(ctx: Ctx, x: number, y: number, rx: number, ry: number, alpha: number): void {
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.max(0, Math.min(1, alpha));
  ctx.drawImage(smudge(), x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = was;
}

/** Sombra de un cuerpo: ancha y blanda, apartada del fuego que tenga al lado. */
export function castShade(ctx: Ctx, x: number, y: number, rx: number, ry: number, lit: Lit, alpha = 1): void {
  const pull = -lit.side * lit.k * SHADE.cast;
  smear(ctx, x + pull, y, rx * 1.3 + Math.abs(pull) * 0.7, ry * 1.55, SHADE.wide * alpha);
  smear(ctx, x + pull * 0.25, y, rx * 0.86, ry * 1.02, SHADE.wide * 0.75 * alpha);
}

/** Una figura ya iluminada, lista para ponerla en la escena. */
export interface Cutout { canvas: HTMLCanvasElement; ctx: Ctx; x: number; y: number; w: number; h: number; px: number; py: number; sparks: ReturnType<typeof hold> }

/** Tamaño de las capas de luz frente a la figura. Son manchas y un filo blando: a la mitad no se nota. */
const HALF = 0.5;

/**
 * Taller donde se monta cada figura aparte antes de llevarla a la escena: así se le puede dar luz sin tocar el fondo.
 * Los lienzos se reaprovechan de un fotograma a otro.
 */
export class Bench {
  private readonly pool: { canvas: HTMLCanvasElement; ctx: Ctx }[] = [];
  private readonly spare: ({ canvas: HTMLCanvasElement; ctx: Ctx } | null)[] = [null, null];
  private used = 0;

  begin(): void { this.used = 0; }

  private grow(slot: { canvas: HTMLCanvasElement; ctx: Ctx } | null | undefined, pw: number, ph: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
    if (!slot) { const [canvas, ctx] = makeCanvas(pw, ph); return { canvas, ctx }; }
    slot.ctx.setTransform(1, 0, 0, 1, 0, 0);
    slot.ctx.globalCompositeOperation = 'source-over';
    slot.ctx.globalAlpha = 1;
    if (slot.canvas.width < pw || slot.canvas.height < ph) { slot.canvas.width = Math.max(pw, slot.canvas.width); slot.canvas.height = Math.max(ph, slot.canvas.height); } else slot.ctx.clearRect(0, 0, pw, ph);
    return slot;
  }

  /** `box`: sitio que ocupa en pantalla. `k`: puntos reales por punto de pantalla. `paint` pinta como si fuera la escena. */
  cut(box: readonly [x: number, y: number, w: number, h: number], k: number, paint: (ctx: Ctx) => void): Cutout {
    const [x, y, w, h] = box;
    const [pw, ph] = [Math.ceil(w * k), Math.ceil(h * k)];
    const slot = this.grow(this.pool[this.used], pw, ph);
    this.pool[this.used++] = slot;
    slot.ctx.save();
    slot.ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
    const sparks = hold(slot.ctx, paint);
    slot.ctx.restore();
    return { ...slot, x, y, w: pw / k, h: ph / k, px: pw, py: ph, sparks };
  }

  /** Una copia de la figura a la mitad, para teñirla aparte. */
  private tracing(i: 0 | 1, c: Cutout): { canvas: HTMLCanvasElement; ctx: Ctx } {
    const e = this.spare[i] = this.grow(this.spare[i], Math.ceil(c.px * HALF), Math.ceil(c.py * HALF));
    e.ctx.setTransform(HALF, 0, 0, HALF, 0, 0);
    e.ctx.drawImage(c.canvas, 0, 0, c.px, c.py, 0, 0, c.px, c.py);
    return e;
  }

  /**
   * Aire del sitio, baño del fuego y filo de luz por el lado del que viene.
   * Las capas se sacan todas antes de tocar la figura: ir y venir entre lienzos es lo que más cuesta.
   */
  shine(c: Cutout, mood: Mood, lit: Lit, k: number, x: number, feet: number, strength = 1): void {
    const { ctx, px, py } = c;
    const ground = (feet - c.y) * k;
    const lay = (e: { canvas: HTMLCanvasElement }): void => ctx.drawImage(e.canvas, 0, 0, px * HALF, py * HALF, 0, 0, px, py);
    let bath: { canvas: HTMLCanvasElement; ctx: Ctx } | null = null;
    if (lit.k > 0.03) {
      // De un lado a otro del cuerpo, no del lienzo: si no, la luz se queda en el aire.
      const mid = (x - c.x) * k;
      const half = 58 * k * (Math.abs(lit.side) < 0.15 ? 0.15 : lit.side);
      bath = this.tracing(0, c);
      const wash = bath.ctx.createLinearGradient(mid + half, 0, mid - half, 0);
      wash.addColorStop(0, rgba(lit.color, 1)); wash.addColorStop(0.5, rgba(lit.color, 0.5)); wash.addColorStop(1, rgba(lit.color, 0.12));
      bath.ctx.globalCompositeOperation = 'source-in';
      bath.ctx.fillStyle = wash;
      bath.ctx.fillRect(0, 0, px, py);
    }
    // El filo: la figura menos ella misma corrida hacia el otro lado. Conserva algo de su pintura, para que no parezca un contorno.
    const fire = Math.min(1, lit.k * 1.5);
    const from = mood.from * (1 - fire) + lit.side * fire;
    const thick = LIGHT.thick * k;
    const edge = this.tracing(1, c);
    edge.ctx.globalCompositeOperation = 'destination-out';
    edge.ctx.drawImage(c.canvas, 0, 0, px, py, -from * thick, thick * 0.6, px, py);
    edge.ctx.globalCompositeOperation = 'source-atop';
    const mix = (i: 0 | 1 | 2): number => Math.round(mood.rim[i] * (1 - fire) + lit.color[i] * fire);
    // Arriba da más que a los pies.
    const rim = edge.ctx.createLinearGradient(0, ground - 180 * k, 0, ground);
    rim.addColorStop(0, rgba([mix(0), mix(1), mix(2)], 0.8)); rim.addColorStop(1, rgba([mix(0) >> 1, mix(1) >> 1, mix(2) >> 1], 0.8));
    edge.ctx.fillStyle = rim;
    edge.ctx.fillRect(0, 0, px, py);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    // Junto al fuego, el aire frío pesa menos.
    const veil = mood.veil * (1 - lit.k * 0.7);
    const air = ctx.createLinearGradient(0, ground - 190 * k, 0, ground);
    air.addColorStop(0, rgba(mood.air, veil * 0.3)); air.addColorStop(0.6, rgba(mood.air, veil * 0.75)); air.addColorStop(1, rgba([mood.air[0] >> 1, mood.air[1] >> 1, mood.air[2] >> 1], Math.min(0.8, veil * 2.1)));
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, px, py);
    if (bath) {
      // Superpuesta, respeta la pincelada.
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = LIGHT.wash * lit.k;
      lay(bath);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = LIGHT.glow * lit.k;
      lay(bath);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, (mood.edge * (1 - fire) + LIGHT.edge * fire) * strength);
    lay(edge);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** La lleva a la escena, con lo que brilla por encima. */
  place(ctx: Ctx, c: Cutout, alpha: number, k: number): void {
    ctx.globalAlpha = alpha;
    ctx.drawImage(c.canvas, 0, 0, c.px, c.py, c.x, c.y, c.w, c.h);
    ctx.globalAlpha = 1;
    if (!c.sparks.length || alpha < 0.5) return;
    ctx.save();
    ctx.transform(1 / k, 0, 0, 1 / k, c.x, c.y);
    for (const { at, paint } of c.sparks) { ctx.save(); ctx.transform(at.a, at.b, at.c, at.d, at.e, at.f); paint(ctx); ctx.restore(); }
    ctx.restore();
  }

  /** En el suelo mojado: del revés, aplastada y deshecha en franjas que se mecen. */
  mirror(ctx: Ctx, c: Cutout, feet: number, wet: number, time: number, k: number): void {
    const bands = 5;
    const deep = Math.min(c.py, (feet - c.y) * k);
    const step = (deep * 0.62) / bands;
    const squash = 0.5;
    for (let i = 0; i < bands; i++) {
      ctx.globalAlpha = wet * 0.46 * (1 - i / bands) ** 1.5;
      const top = deep - (i + 1) * step;
      const y = feet + 3 + (i * step * squash) / k;
      ctx.save();
      ctx.translate(Math.sin(time * 2.1 + i * 1.6 + c.x * 0.02) * (0.8 + i * 0.7), y + (step * squash) / k);
      ctx.scale(1, -1);
      ctx.drawImage(c.canvas, 0, top, c.px, step, c.x, 0, c.w, (step * squash) / k + 0.4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

/** Reguero de luz que deja un fuego en un suelo que brilla. */
export function streak(ctx: Ctx, x: number, hue: Hue, wet: number, k: number, time: number): void {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const w = 46 - i * 5 + Math.sin(time * 3 + i * 2) * 5;
    ctx.fillStyle = rgba(HUE_RGB[hue], wet * k * 0.1 * (1 - i / 6));
    ctx.beginPath(); ctx.ellipse(x + Math.sin(time * 1.7 + i * 1.3) * 3, GROUND + 14 + i * 21, w * 0.6, 8, 0, 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
