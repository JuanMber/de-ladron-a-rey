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

  /** Un mando recién enchufado, o soltado: lo que estuviera pulsado no cuenta. */
  reset(): void { this.held.clear(); this.way = null; }

  read(p: PadLike): PadState {
    const down = new Set<number>();
    p.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) down.add(i); });
    const fresh = [...down].filter((i) => !this.held.has(i));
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
    if (way !== this.way) { this.way = way; this.wayT = 0; if (way) nav.push(way); } else if (way && ++this.wayT > 24 && this.wayT % 8 === 0) nav.push(way);
    for (const i of fresh) { const n = ({ [ACCEPT]: 'accept', [BACK]: 'back', [PREV]: 'prev', [NEXT]: 'next', [START]: 'start' } as Record<number, Nav>)[i]; if (n) nav.push(n); }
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
