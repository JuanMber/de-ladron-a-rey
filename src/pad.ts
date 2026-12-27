import type { Button } from './input';

/** El mando físico: qué hace cada botón, cómo se llama y cómo se lee. No toca la página. */

/** Botones según la colocación estándar del navegador. */
export const PAD: Readonly<Record<number, Button>> = { 0: 'dodge', 1: 'grab', 2: 'light', 3: 'heavy', 4: 'block', 5: 'order', 6: 'drink', 7: 'item', 8: 'cry', 11: 'cry' };
export const START = 9;
const [ACCEPT, BACK, PREV, NEXT] = [0, 1, 4, 5];
const CROSS = { up: 12, down: 13, left: 14, right: 15 } as const;
const DEAD = 0.28;

type Names = Readonly<Record<Button | 'start' | 'accept', string>>;
const XBOX: Names = { dodge: 'A', grab: 'B', light: 'X', heavy: 'Y', block: 'LB', order: 'RB', drink: 'LT', item: 'RT', cry: 'R3', start: 'Start', accept: 'A' };
const SONY: Names = { dodge: '✕', grab: '○', light: '□', heavy: '△', block: 'L1', order: 'R1', drink: 'L2', item: 'R2', cry: 'R3', start: 'Options', accept: '✕' };
/** Con qué nombre los conoce quien lo tiene en las manos. */
export const namesOf = (id: string): Names => (/054c|dualsense|dualshock|playstation|sony/i.test(id) || /^wireless controller/i.test(id) ? SONY : XBOX);

const KEYS: Readonly<Record<string, Button>> = { Espacio: 'dodge', I: 'grab', J: 'light', K: 'heavy', L: 'block', O: 'order', Q: 'drink', E: 'item', F: 'cry' };
/** Un consejo escrito para el teclado, dicho para el mando. */
export const forPad = (text: string, names: Names): string =>
  text.replace(/W A S D/g, 'Palanca o cruceta').replace(/(?<![\p{L}\d])(Espacio|[IJKLOQEF])(?![\p{L}\d])/gu, (key, _k, at: number) =>
    // «O a golpes» es una frase, no una tecla.
    (key === 'O' && /(^|\. )$/.test(text.slice(0, at)) && text.length > 1 ? key : names[KEYS[key]!]));

export interface PadLike { readonly id: string; readonly axes: readonly number[]; readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[] }
/** Lo que se manda en un menú. */
export type Nav = 'up' | 'down' | 'left' | 'right' | 'accept' | 'back' | 'prev' | 'next' | 'start';
export interface PadState {
  x: number;
  z: number;
  block: boolean;
  /** Recién pulsados. */
  pressed: Button[];
  nav: Nav[];
  /** Palanca derecha, para bajar por una lista. */
  scroll: number;
  /** Se está tocando algo. */
  busy: boolean;
}

/** Recuerda qué estaba pulsado para avisar una sola vez de cada pulsación. */
export class PadReader {
  private held = new Set<number>();
  private way: Nav | null = null;
  private wayT = 0;

  private deaf = false;

  /** Un mando recién enchufado, o soltado: lo que estuviera pulsado no cuenta. */
  reset(): void { this.held.clear(); this.way = null; }
  /** Lo que esté apretado ahora mismo era para otra cosa: no cuenta hasta soltarlo. */
  hush(): void { this.deaf = true; }

  read(p: PadLike): PadState {
    const down = new Set<number>();
    p.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) down.add(i); });
    const fresh = this.deaf ? [] : [...down].filter((i) => !this.held.has(i));
    this.held = down;
    const on = (i: number): number => (down.has(i) ? 1 : 0);
    let x = p.axes[0] ?? 0;
    let z = p.axes[1] ?? 0;
    const len = Math.hypot(x, z);
    if (len < DEAD) { x = 0; z = 0; } else if (len > 1) { x /= len; z /= len; }
    x = Math.max(-1, Math.min(1, x + on(CROSS.right) - on(CROSS.left)));
    z = Math.max(-1, Math.min(1, z + on(CROSS.down) - on(CROSS.up)));
    // En los menús, la dirección salta de una en una y, si se mantiene, sigue.
    const way: Nav | null = Math.max(Math.abs(x), Math.abs(z)) < 0.55 ? null : Math.abs(x) > Math.abs(z) ? (x > 0 ? 'right' : 'left') : z > 0 ? 'down' : 'up';
    const nav: Nav[] = [];
    if (way !== this.way) { this.way = way; this.wayT = 0; if (way && !this.deaf) nav.push(way); } else if (way && ++this.wayT > 24 && this.wayT % 8 === 0) nav.push(way);
    for (const i of fresh) { const n = ({ [ACCEPT]: 'accept', [BACK]: 'back', [PREV]: 'prev', [NEXT]: 'next', [START]: 'start' } as Record<number, Nav>)[i]; if (n) nav.push(n); }
    this.deaf = false;
    const pull = p.axes[3] ?? 0;
    return {
      x, z, nav,
      block: Object.entries(PAD).some(([i, b]) => b === 'block' && down.has(Number(i))),
      pressed: fresh.flatMap((i) => (PAD[i] && PAD[i] !== 'block' ? [PAD[i]!] : [])),
      scroll: Math.abs(pull) < DEAD ? 0 : pull,
      busy: down.size > 0 || len >= DEAD || Math.abs(pull) >= DEAD,
    };
  }
}

/* Cualquier mando o joystick: lo que manda se traduce a la colocación estándar, y de ahí en adelante es uno más. */

export type Way = 'up' | 'down' | 'left' | 'right';
export type Slot = Button | 'start' | Way;
/** De dónde sale cada cosa: «b3», un botón; «a1-», una palanca hacia un lado; «h9u», una cruceta de las que mandan ocho rumbos por un solo eje. */
export type PadMap = Partial<Record<Slot, string>>;
export interface RawPad extends PadLike { readonly mapping?: string; readonly index?: number }

const WAYS = { up: 'a1-', down: 'a1+', left: 'a0-', right: 'a0+' } as const;
const STANDARD: Readonly<Record<Slot, string>> = { ...WAYS, dodge: 'b0', grab: 'b1', light: 'b2', heavy: 'b3', block: 'b4', order: 'b5', drink: 'b6', item: 'b7', cry: 'b8', start: 'b9' };
/** Sin colocación conocida, la de casi todos los USB: 1 a la izquierda, 2 abajo, 3 a la derecha y 4 arriba. */
const GENERIC: Readonly<Record<Slot, string>> = { ...STANDARD, light: 'b0', dodge: 'b1', grab: 'b2' };
const SLOTS = Object.keys(STANDARD) as Slot[];
/** El eje en el que los navegadores ponen esa cruceta. */
const HAT = 9;

export const isStandard = (p: RawPad): boolean => p.mapping === 'standard';

/** Hacia dónde apunta una cruceta de un solo eje: de -1 (arriba) a 1, en el sentido del reloj. En reposo se sale de ahí. */
export function hatWay(v: number): readonly [x: number, z: number] | null {
  const i = Math.round((v + 1) * 3.5);
  if (i < 0 || i > 7 || Math.abs(v - (i / 3.5 - 1)) > 0.06) return null;
  return ([[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const)[i]!;
}

/** Cuánto se está pidiendo de `source`, de 0 a 1. */
function pull(p: PadLike, source: string): number {
  const at = parseInt(source.slice(1), 10);
  if (source[0] === 'b') { const b = p.buttons[at]; return b ? (b.pressed ? 1 : b.value) : 0; }
  const v = p.axes[at] ?? 0;
  if (source[0] === 'a') return Math.min(1, Math.max(0, source.endsWith('+') ? v : -v));
  const way = hatWay(v);
  return way && ({ u: way[1] < 0, d: way[1] > 0, l: way[0] < 0, r: way[0] > 0 } as Record<string, boolean>)[source.at(-1)!] ? 1 : 0;
}

/** Lo aprendido y, donde no se aprendió nada, lo de fábrica. A quien le quitan su botón le toca uno de los que han quedado libres. */
export function sourcesOf(standard: boolean, map: PadMap | null): Record<Slot, string | null> {
  const base = standard ? STANDARD : GENERIC;
  const taken = new Set(Object.values(map ?? {}));
  const free = SLOTS.filter((s) => map?.[s] && base[s][0] === 'b' && !taken.has(base[s])).map((s) => base[s]);
  return Object.fromEntries(SLOTS.map((s) => [s, map?.[s] ?? (!taken.has(base[s]) ? base[s] : base[s][0] === 'b' ? free.shift() ?? null : null)])) as Record<Slot, string | null>;
}

const INDEX = Object.fromEntries([...Object.entries(PAD).reverse().map(([i, b]) => [b, Number(i)]), ['start', START]]) as Record<Button | 'start', number>;

/** El mismo mando, colocado como los estándar. */
export function translate(p: RawPad, map: PadMap | null): PadLike {
  if (isStandard(p) && !map) return p;
  const from = sourcesOf(isStandard(p), map);
  const of = (s: Slot): number => (from[s] ? pull(p, from[s]) : 0);
  const taken = new Set(Object.values(map ?? {}));
  const levels = Array.from({ length: 16 }, () => 0);
  for (const s of Object.keys(INDEX) as (Button | 'start')[]) levels[INDEX[s]] = of(s);
  if (isStandard(p)) for (const i of [11, ...Object.values(CROSS)]) { if (!taken.has(`b${i}`) && !(i === 11 && map?.cry)) levels[i] = pull(p, `b${i}`); }
  else (['u', 'd', 'l', 'r'] as const).forEach((w, i) => { if (!taken.has(`h${HAT}${w}`)) levels[CROSS.up + i] = pull(p, `h${HAT}${w}`); });
  return {
    id: p.id,
    axes: [of('right') - of('left'), of('down') - of('up'), 0, isStandard(p) ? p.axes[3] ?? 0 : 0],
    buttons: levels.map((value) => ({ value, pressed: value > 0.5 })),
  };
}

const LABELS = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Ver', 'Menú', 'L3', 'R3', '↑', '↓', '←', '→'], sony: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'] };
/** Cómo se llama lo que hay que tocar. En los joysticks, el número suele venir escrito al lado del botón. */
export function sourceName(source: string | null, p: RawPad): string {
  if (!source) return 'ninguno';
  const at = parseInt(source.slice(1), 10);
  if (source[0] !== 'b') return source[0] === 'h' ? 'Cruceta' : `Eje ${at + 1}`;
  return (isStandard(p) && LABELS[namesOf(p.id) === SONY ? 'sony' : 'xbox'][at]) || `Botón ${at + 1}`;
}
export function namesFor(p: RawPad, map: PadMap | null): Names {
  if (isStandard(p) && !map) return namesOf(p.id);
  const from = sourcesOf(isStandard(p), map);
  const names = Object.fromEntries((Object.keys(INDEX) as (Button | 'start')[]).map((s) => [s, sourceName(from[s], p)])) as Record<Button | 'start', string>;
  return { ...names, accept: names.dodge };
}

export function sanitizeMaps(raw: unknown): Record<string, PadMap> {
  const out: Record<string, PadMap> = {};
  if (typeof raw !== 'object' || raw === null) return out;
  for (const [id, map] of Object.entries(raw)) {
    if (typeof map !== 'object' || map === null) continue;
    const good = SLOTS.flatMap((s) => { const v: unknown = (map as Record<string, unknown>)[s]; return typeof v === 'string' && /^(b\d{1,2}|a\d{1,2}[+-]|h\d{1,2}[udlr])$/.test(v) ? [[s, v] as const] : []; });
    if (good.length) out[id] = Object.fromEntries(good);
  }
  return out;
}

/** Con varios aparatos enchufados, manda el último que se toca: hay teclados y cascos que se anuncian como mandos. */
export class PadPicker {
  private at = -1;
  private was = new Map<number, { down: Set<number>; axes: readonly number[] }>();
  pick<T extends RawPad>(all: readonly T[]): T | null {
    for (const p of all) {
      const i = p.index ?? 0;
      const old = this.was.get(i);
      const down = new Set(p.buttons.flatMap((b, k) => (b.pressed ? [k] : [])));
      const moved = old ? p.axes.some((v, k) => Math.abs(v - (old.axes[k] ?? 0)) > 0.4) : false;
      if ([...down].some((k) => !old?.down.has(k)) || moved) this.at = i;
      this.was.set(i, { down, axes: moved || !old ? [...p.axes] : old.axes });
    }
    return all.find((p) => (p.index ?? 0) === this.at) ?? null;
  }
}

/** Si la página deja leer mandos: metida en un marco ajeno, puede que no. */
export function padsAllowed(): boolean {
  const rules = (document as { featurePolicy?: { features(): string[]; allowsFeature(f: string): boolean } }).featurePolicy;
  try {
    if (rules?.features().includes('gamepad') && !rules.allowsFeature('gamepad')) return false;
    navigator.getGamepads();
    return true;
  } catch { return false; }
}

/** Escucha qué se toca al configurar. Entre una cosa y la siguiente hay que soltarlo todo. */
export class PadLearner {
  private rest: number[] | null = null;
  private last: readonly number[] = [];
  private calm = 0;
  private armed = false;

  read(p: RawPad, wants: 'way' | 'button'): string | null {
    const down = p.buttons.findIndex((b) => b.pressed);
    const still = down < 0 && p.axes.every((v, i) => Math.abs(v - (this.last[i] ?? 9)) < 0.08);
    this.last = [...p.axes];
    this.calm = still ? this.calm + 1 : 0;
    if (!this.armed) {
      if (this.calm < 8) return null;
      this.rest ??= [...p.axes];
      // Hay gatillos que dicen 0 hasta que se tocan por primera vez, y desde entonces descansan en -1.
      if (this.calm > 40) for (let i = 2; i < p.axes.length; i++) this.rest[i] = p.axes[i]!;
      const rest = this.rest;
      this.armed = p.axes.every((v, i) => Math.abs(v - rest[i]!) < 0.25);
      return null;
    }
    const heard = down >= 0 ? `b${down}` : this.axis(p, wants);
    if (heard) { this.armed = false; this.calm = 0; }
    return heard;
  }

  private axis(p: RawPad, wants: 'way' | 'button'): string | null {
    const rest = this.rest!;
    let best: string | null = null;
    let most = 0.6;
    for (const [i, v] of p.axes.entries()) {
      const from = rest[i] ?? 0;
      if (Math.abs(from) > 1.01 || (i === HAT && !isStandard(p))) {
        const way = hatWay(v);
        if (way && Math.abs(v - from) > 0.06 && (way[0] === 0) !== (way[1] === 0)) return `h${i}${way[1] < 0 ? 'u' : way[1] > 0 ? 'd' : way[0] < 0 ? 'l' : 'r'}`;
        continue;
      }
      // Para un botón, de los ejes solo vale un gatillo, que al apretarlo sube.
      if (wants === 'button' && (i < 2 || v < from)) continue;
      const far = Math.abs(v - from);
      if (Math.abs(v) > 0.6 && far > most) { most = far; best = `a${i}${v > 0 ? '+' : '-'}`; }
    }
    return best;
  }
}
