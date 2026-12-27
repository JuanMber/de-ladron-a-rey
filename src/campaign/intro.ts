import type { Take } from '../audio/mixer';
import type { LevelId } from '../sim/levels';

/**
 * La intro: qué se ve, qué se dice y qué suena en cada segundo. Los tiempos van con la música, que marca frase cada 6,67 s, y con la voz,
 * que es una sola grabación con los silencios ya puestos. Aquí no hay pantalla ni sonido, solo la partitura.
 */
export type ShotName = 'mar' | 'reinos' | 'batalla' | 'montes' | 'ladron' | 'guerra' | 'trono' | 'portada';
/** Qué cae o qué flota por delante. */
export type Air = 'nieve' | 'ascuas' | 'polvo' | 'lluvia';
/** Dónde mira la cámara, de 0 a 1, y cuánto se acerca. `side`: cuánto se ha corrido de lado. `push`: cuánto se ha metido en el cuadro. */
export interface Cam { x: number; y: number; zoom: number; side: number; push: number }
/** Un fuego o un sol del cuadro que late. `depth`: lo cerca que está, para que se mueva con lo suyo. */
export interface Light { x: number; y: number; size: number; depth: number; alpha: number }
export interface Shot {
  /** El cuadro, que cobra vida con un clip que se llama igual, empieza con el plano y dura lo que él. Si el clip no llega a tiempo, se mueve el cuadro. */
  picture: ShotName;
  from: number;
  /** Lo que tarda en entrar sobre el anterior. */
  fade: number;
  cam: readonly [Cam, Cam];
  air?: Air;
  lights?: readonly Light[];
  /** Cuánto se baja el clip, en partes del alto: lo que asoma arriba queda tras la banda negra, que tapa `BAND`. Nunca baja más de lo que no se ve. */
  low?: number;
  /** El ambiente se toma prestado de un sitio del juego. */
  bed: LevelId | 'mapa';
}
export const BAND = 0.13;
export interface Line { from: number; until: number; text: string }

const cam = (x: number, y: number, zoom: number, side = 0, push = 0): Cam => ({ x, y, zoom, side, push });

export const SHOTS: readonly Shot[] = [
  { picture: 'mar', from: 0, fade: 1.6, cam: [cam(0.44, 0.56, 1.3, -0.016), cam(0.54, 0.47, 1.12, 0.016, 0.06)], bed: 'puente' },
  { picture: 'reinos', from: 10.14, fade: 0.9, cam: [cam(0.6, 0.4, 1.24, 0.018), cam(0.44, 0.5, 1.1, -0.018, 0.05)], air: 'ascuas', lights: [{ x: 0.6, y: 0.17, size: 0.5, depth: 0, alpha: 0.22 }], low: 0.06, bed: 'mapa' },
  { picture: 'batalla', from: 23.53, fade: 0.9, cam: [cam(0.47, 0.56, 1.26, -0.014), cam(0.57, 0.41, 1.2, 0.014, 0.1)], air: 'nieve', lights: [{ x: 0.5, y: 0.72, size: 0.42, depth: 0.45, alpha: 0.4 }], low: 0.11, bed: 'mapa' },
  { picture: 'montes', from: 30.18, fade: 0.9, cam: [cam(0.52, 0.48, 1.08, 0.016), cam(0.37, 0.44, 1.42, -0.012, 0.16)], air: 'nieve', low: 0.08, bed: 'mapa' },
  { picture: 'ladron', from: 38.5, fade: 0.6, cam: [cam(0.44, 0.56, 1.24, -0.018), cam(0.6, 0.42, 1.34, 0.014, 0.08)], bed: 'caravana' },
  { picture: 'guerra', from: 43.52, fade: 0.35, cam: [cam(0.52, 0.5, 1.12, 0.018), cam(0.42, 0.43, 1.42, -0.014, 0.2)], air: 'ascuas', lights: [{ x: 0.65, y: 0.24, size: 0.55, depth: 0.05, alpha: 0.4 }], low: 0.05, bed: 'shamar' },
  { picture: 'trono', from: 50.25, fade: 0.8, cam: [cam(0.5, 0.54, 1.06, -0.014), cam(0.57, 0.41, 1.34, 0.01, 0.2)], air: 'polvo', lights: [{ x: 0.388, y: 0.45, size: 0.2, depth: 0.3, alpha: 0.42 }, { x: 0.722, y: 0.435, size: 0.24, depth: 0.42, alpha: 0.42 }], bed: 'trono' },
  { picture: 'portada', from: 57.6, fade: 1.1, cam: [cam(0.7, 0.4, 1.5, 0.016, 0.06), cam(0.5, 0.5, 1.05)], air: 'lluvia', bed: 'callejon' },
];

export const LINES: readonly Line[] = [
  { from: 0.6, until: 5.1, text: 'Antes de los reyes que recuerdas, hubo otros.' },
  { from: 5.35, until: 10.7, text: 'El mar se tragó sus ciudades… y nadie lloró por ellos.' },
  { from: 11.5, until: 18.45, text: 'Sobre sus huesos crecieron reinos nuevos: Koth, Zamora, Aquilonia.' },
  { from: 18.6, until: 21.8, text: 'Todos juran que durarán para siempre.' },
  { from: 23, until: 27.9, text: 'Al norte, donde el cielo es de hierro y los dioses no escuchan,' },
  { from: 28, until: 30.85, text: 'nació un niño en mitad de una batalla.' },
  { from: 30.95, until: 32.6, text: 'Creció sin amo.' },
  { from: 32.7, until: 38.2, text: 'Y un día bajó de las montañas, con una espada vieja y sin una moneda.' },
  { from: 39.3, until: 41.6, text: 'Iba a ser ladrón.' },
  { from: 44.6, until: 47.2, text: 'Iba a ser mercenario.' },
  { from: 51.1, until: 57.6, text: 'Y en un salón de piedra, muy lejos, le esperaba un trono que nadie le había prometido.' },
  { from: 58.8, until: 63.8, text: 'Pero esta noche, en Zamora… todavía no es nadie.' },
];

/** Relámpagos. Quien no quiere destellos no los ve, pero el trueno suena igual. */
export const FLASHES: readonly number[] = [4.4, 8.9, 64.1];
export const SOUNDS: readonly { at: number; take: Take; vol: number }[] = [
  { at: 4.9, take: 'trueno', vol: 0.45 }, { at: 9.7, take: 'trueno', vol: 0.8 },
  { at: 43.6, take: 'tropa', vol: 0.4 }, { at: 44.05, take: 'acero', vol: 0.35 }, { at: 47.5, take: 'acero', vol: 0.4 }, { at: 48.3, take: 'escudo', vol: 0.4 }, { at: 49.1, take: 'acero', vol: 0.45 },
  { at: 64.25, take: 'trueno', vol: 1 },
];
/** Sale el nombre del juego, y cuándo se acaba todo. */
export const TITLE_AT = 64;
export const ENDS = 69.5;
/** El último segundo se va a negro. */
export const DARKENS = 0.9;

/** Lo que se ve en un momento, de atrás adelante: durante un fundido, dos cuadros. */
export function shotsAt(t: number): { shot: Shot; alpha: number }[] {
  const at = Math.max(0, SHOTS.filter((s) => s.from <= t).length - 1);
  const shot = SHOTS[at]!;
  const alpha = Math.min(1, Math.max(0, (t - shot.from) / shot.fade));
  return at > 0 && alpha < 1 ? [{ shot: SHOTS[at - 1]!, alpha: 1 }, { shot, alpha }] : [{ shot, alpha }];
}

/** La cámara no se para nunca: si acaso, llega más despacio. Sin movimiento, se queda donde acaba. */
export function camAt(shot: Shot, t: number, still = false): Cam {
  const [a, b] = shot.cam;
  if (still) return inside({ ...b, side: 0, push: 0, zoom: Math.min(b.zoom, 1.2) });
  const next = SHOTS[SHOTS.indexOf(shot) + 1];
  const until = next ? next.from + next.fade : ENDS;
  const u = Math.min(1, Math.max(0, (t - shot.from) / (until - shot.from)));
  const k = next ? u * (1.35 - 0.35 * u) : 1 - (1 - u) ** 2.4;
  const mix = (p: number, q: number): number => p + (q - p) * k;
  return inside({ x: mix(a.x, b.x), y: mix(a.y, b.y), zoom: mix(a.zoom, b.zoom), side: mix(a.side, b.side), push: mix(a.push, b.push) });
}

/** Lo que alcanza a ver la cámara a cada lado de su centro, contando lo que se corre lo más cercano. */
export const reach = (c: Cam): number => (0.5 / c.zoom) * (1 + 0.25 * c.push) + Math.abs(c.side) * 0.75;
/** Que no asome el borde del cuadro. */
function inside(c: Cam): Cam {
  const r = reach(c);
  const hold = (v: number): number => Math.min(1 - r, Math.max(r, v));
  return { ...c, x: hold(c.x), y: hold(c.y) };
}

export const lineAt = (t: number): Line | null => LINES.find((l) => t >= l.from && t < l.until) ?? null;

/** Vale cualquier tecla, menos las que se pulsan para otra cosa: mayúsculas, tabulador, volumen, captura de pantalla. */
export const skips = (code: string): boolean => !/^(Shift|Control|Alt|Meta|OS|CapsLock|NumLock|ScrollLock|Fn|Tab|Print|Audio|Media|Volume|Browser|Launch|Power|Sleep|Wake|Context|Unidentified|F\d)/.test(code) && code !== '';
