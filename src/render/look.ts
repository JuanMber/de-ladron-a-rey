import type { LevelId } from '../sim/levels';

/** Todo lo que se puede tocar del aspecto, en un solo sitio: el aire de cada escenario, la luz sobre las figuras, la cámara y lo que elige quien juega. */

export type Rgb = readonly [number, number, number];
export const rgba = ([r, g, b]: Rgb, a: number): string => `rgba(${r},${g},${b},${a})`;

/** Colores de lo que se escribe o se señala sobre la escena. Los de la página están en `style.css`, con los mismos nombres. */
export const INK = {
  bone: '#f2dfbf', brass: '#d9b25a', gold: '#ffd79a', blood: '#b3281e', ember: '#e0702c', iron: '#b9c0cc', night: '#0c080a',
} as const;
export const FONT = 'Grenze, Georgia, serif';

/** El aire de un escenario: cómo tiñe a quien está dentro y por dónde le entra la luz. */
export interface Mood {
  /** Color del aire y cuánto cubre a las figuras: arriba, la mitad que a los pies. */
  air: Rgb; veil: number;
  /** Contraluz del cielo o de las ventanas: color, fuerza y de qué lado viene (-1 a 1). */
  rim: Rgb; edge: number; from: number;
  /** Suelo mojado o pulido, de 0 a 1: cuánto refleja. */
  wet: number;
}

export const MOODS: Record<LevelId, Mood> = {
  // Zamora: noche de tormenta, piedra mojada, luz fría.
  callejon: { air: [18, 30, 52], veil: 0.24, rim: [150, 184, 222], edge: 0.62, from: 0.7, wet: 0.85 },
  caravana: { air: [66, 32, 30], veil: 0.16, rim: [255, 170, 98], edge: 0.55, from: 0.8, wet: 0 },
  mazmorras: { air: [16, 30, 26], veil: 0.2, rim: [150, 190, 150], edge: 0.42, from: -0.4, wet: 0.25 },
  torre: { air: [28, 26, 46], veil: 0.18, rim: [172, 208, 168], edge: 0.45, from: 0.4, wet: 0.35 },
  // La etapa mercenaria: tarde dorada en la aldea, alba fría en el puente, teas en el foso y lluvia en la fortaleza.
  aldea: { air: [98, 58, 22], veil: 0.15, rim: [255, 206, 120], edge: 0.78, from: 0.9, wet: 0 },
  puente: { air: [66, 84, 112], veil: 0.18, rim: [216, 230, 250], edge: 0.58, from: 0.6, wet: 0.2 },
  foso: { air: [70, 34, 20], veil: 0.14, rim: [255, 190, 112], edge: 0.55, from: -0.6, wet: 0 },
  fortaleza: { air: [24, 32, 48], veil: 0.2, rim: [168, 184, 212], edge: 0.55, from: 0.6, wet: 0.6 },
  // Aquilonia: piedra noble, oro y azul de noche.
  alcoba: { air: [18, 32, 88], veil: 0.25, rim: [160, 192, 255], edge: 0.76, from: -0.7, wet: 0.45 },
  shamar: { air: [80, 32, 26], veil: 0.16, rim: [255, 160, 96], edge: 0.62, from: 0.8, wet: 0 },
  shamu: { air: [50, 56, 24], veil: 0.2, rim: [214, 224, 126], edge: 0.6, from: 0.7, wet: 0 },
  trono: { air: [54, 30, 20], veil: 0.12, rim: [255, 214, 142], edge: 0.6, from: 0.5, wet: 0.5 },
};

/** Luz de los fuegos sobre los cuerpos. */
export const LIGHT = {
  /** Cuánto baña la pintura, cuánto la aclara y cuánto enciende el borde. */
  wash: 0.3, glow: 0.045, edge: 0.6,
  /** Lo que cuenta la altura del fuego frente a la distancia por el suelo. */
  tall: 0.55,
  /** Grosor del filo de luz, en puntos de pantalla de 960. */
  thick: 1.7,
  /** El héroe y quien arma el golpe se recortan algo más que el resto. */
  hero: 1.25, threat: 1.35,
} as const;

/** Sombra de contacto: la mancha ancha, la del pie que pisa y lo que se estira al apartarse de un fuego. */
export const SHADE = { wide: 0.62, foot: 0.6, cast: 34 } as const;

/** La cámara mira un poco por delante. En puntos de pantalla y fotogramas. */
export const LENS = {
  /** Al andar, cuánto se adelanta hacia donde vas; al volver, menos. */
  ahead: 46, behind: 26,
  /** En la pelea, lo más que se aparta para que entren los que cuentan. */
  sway: 64,
  /** Lo que tarda en llegar: más alto, más tranquila. */
  calm: 26,
  /** Nadie que cuente queda a menos de esto del borde. */
  margin: 78,
  /** Acercamientos: al rematar y mientras decides qué hacer con un jefe. */
  finish: 0.05, finishFor: 34, kneel: 0.055,
} as const;

/** Lo que elige quien juega. */
export interface Screen {
  shake: 0 | 0.5 | 1;
  intense: boolean;
  quality: 'auto' | 'alta' | 'baja';
  /** En pantallas más anchas que la escena, llenarlas de lado a lado recortando cielo. Los mandos táctiles van encima. */
  fill: boolean;
}
export const screenDefaults = (calm: boolean): Screen => ({ shake: calm ? 0 : 1, intense: !calm, quality: 'auto', fill: true });
export function sanitizeScreen(raw: unknown, calm: boolean): Screen {
  const base = screenDefaults(calm);
  if (typeof raw !== 'object' || raw === null) return base;
  const { shake, intense, quality, fill } = raw as Partial<Record<keyof Screen, unknown>>;
  return {
    shake: shake === 0 || shake === 0.5 || shake === 1 ? shake : base.shake,
    intense: typeof intense === 'boolean' ? intense : base.intense,
    quality: quality === 'auto' || quality === 'alta' || quality === 'baja' ? quality : base.quality,
    fill: typeof fill === 'boolean' ? fill : base.fill,
  };
}

/** Si ahora se pinta con todo. Lo pone la vista al empezar cada fotograma. */
export const detail = { fine: true };

/** Cuándo se rinde la calidad automática: `slow` ms de media entre fotogramas, durante `frames` seguidos; con más de `crawl`, bastan `early`. */
export const PACE = { slow: 24, frames: 90, crawl: 60, early: 24 } as const;

/** Decide si toca pintar con todo o en sencillo. En automática baja una vez y ya no sube: ir y venir se notaría más que quedarse. */
export class Pace {
  private sum = 0;
  private n = 0;
  private tired = false;
  /** `ms`: lo que ha pasado desde el fotograma anterior. Los parones largos no cuentan: son cargas o pestañas ocultas. */
  tick(ms: number): void {
    if (this.tired || ms <= 0 || ms > 250) return;
    this.sum += ms;
    const mean = this.sum / ++this.n;
    if (this.n >= PACE.early && mean > PACE.crawl) { this.tired = true; return; }
    if (this.n < PACE.frames) return;
    this.tired = mean > PACE.slow;
    this.sum = this.n = 0;
  }
  fine(s: Screen): boolean { return s.quality === 'alta' || (s.quality === 'auto' && !this.tired); }
}
