import type { Action, Input } from './sim/types';

export type Button = Action | 'block' | 'order';
/** Lo que cambia de sentido si se está bloqueando. */
const WITH_BLOCK = ['light', 'heavy', 'item'] as const;

const MOVE: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
const BUTTONS: Record<string, Button> = {
  KeyJ: 'light', KeyK: 'heavy', KeyL: 'block', Space: 'dodge', KeyI: 'grab', KeyQ: 'drink', KeyO: 'order', KeyE: 'item', KeyF: 'cry',
};

/** Con un solo pulgar no se llega a los dos botones a la vez: Ligero, Pesado o la bolsa justo después de Bloquear cuentan como juntos. */
const THUMB_GRACE = 22;

/** Junta teclado y pantalla táctil. Cada pulsación se entrega una sola vez. */
export class Controls {
  private readonly keys = new Set<string>();
  private readonly pressed = new Set<Action | 'order'>();
  private touchBlock = false;
  private sinceBlock = Infinity;
  private stick = { x: 0, z: 0 };
  private pad = { x: 0, z: 0, block: false };

  /** Devuelve si la tecla es del juego, para no dejar que mueva la página. */
  keyDown(code: string, repeat = false): boolean {
    const known = code in MOVE || code in BUTTONS;
    if (!known) return false;
    if (!repeat && !this.keys.has(code)) {
      const b = BUTTONS[code];
      if (b && b !== 'block') this.pressed.add(b);
    }
    this.keys.add(code);
    return true;
  }

  keyUp(code: string): void { this.keys.delete(code); }

  touchDown(b: Button): void {
    if (b === 'block') this.touchBlock = true;
    else this.pressed.add(b);
  }

  touchUp(b: Button): void {
    if (b !== 'block') return;
    this.touchBlock = false;
    this.sinceBlock = 0;
  }

  setStick(x: number, z: number): void { this.stick = { x, z }; }

  /** Lo que dice el mando en este fotograma. */
  setPad(x: number, z: number, block: boolean, pressed: readonly Button[]): void {
    this.pad = { x, z, block };
    for (const b of pressed) if (b !== 'block') this.pressed.add(b);
  }

  /** Al perder el foco no llega el aviso de soltar: se suelta todo. */
  releaseAll(): void {
    this.keys.clear();
    this.pressed.clear();
    this.touchBlock = false;
    this.sinceBlock = Infinity;
    this.stick = { x: 0, z: 0 };
    this.pad = { x: 0, z: 0, block: false };
  }

  sample(): Input {
    let x = this.stick.x + this.pad.x;
    let z = this.stick.z + this.pad.z;
    for (const k of this.keys) {
      const m = MOVE[k];
      if (m) { x += m[0]; z += m[1]; }
    }
    const paired = ++this.sinceBlock <= THUMB_GRACE && WITH_BLOCK.some((b) => this.pressed.has(b));
    const input: Input = {
      x: Math.max(-1, Math.min(1, x)),
      z: Math.max(-1, Math.min(1, z)),
      block: this.touchBlock || this.pad.block || paired || this.keys.has('KeyL'),
      light: this.pressed.has('light'),
      heavy: this.pressed.has('heavy'),
      dodge: this.pressed.has('dodge'),
      grab: this.pressed.has('grab'),
      drink: this.pressed.has('drink'),
      order: this.pressed.has('order'),
      item: this.pressed.has('item'),
      cry: this.pressed.has('cry'),
    };
    this.pressed.clear();
    return input;
  }
}
