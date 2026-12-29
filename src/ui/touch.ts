import type { Button, Controls } from '../input';

/** Palanca a la izquierda y botones a la derecha. */
export function bindTouch(root: HTMLElement, controls: Controls): void {
  const stick = root.querySelector<HTMLElement>('#stick, [data-stick]')!;
  const knob = stick.querySelector<HTMLElement>('i')!;
  let finger: number | null = null;
  const move = (e: PointerEvent): void => {
    if (e.pointerId !== finger) return;
    const r = stick.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    controls.setStick(len < 0.22 ? 0 : x, len < 0.22 ? 0 : y);
  };
  const end = (e: PointerEvent): void => {
    if (e.pointerId !== finger) return;
    finger = null;
    knob.style.transform = '';
    controls.setStick(0, 0);
  };
  stick.addEventListener('pointerdown', (e) => { finger = e.pointerId; stick.setPointerCapture(e.pointerId); move(e); });
  stick.addEventListener('pointermove', move);
  stick.addEventListener('pointerup', end);
  stick.addEventListener('pointercancel', end);

  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-b]')) {
    const name = b.dataset.b as Button;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); controls.touchDown(name); });
    const up = (): void => { b.classList.remove('on'); controls.touchUp(name); };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
