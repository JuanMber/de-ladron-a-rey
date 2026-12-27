import type { Nav } from '../pad';

/** Moverse por los menús con el mando: el foco salta al botón más cercano hacia donde se empuja. */

const OPTIONS = 'button:not(:disabled), summary, input, [tabindex="0"]';

export const seen = (el: HTMLElement): boolean => {
  if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('#touch');
};

/** Elige a dónde ir desde `from`: lo que quede en esa dirección, primero lo que esté alineado. */
export function nearest(from: DOMRect, all: readonly DOMRect[], way: Nav): number {
  const [cx, cy] = [from.left + from.width / 2, from.top + from.height / 2];
  let best = -1;
  let least = Infinity;
  all.forEach((r, i) => {
    const flat = way === 'left' || way === 'right';
    const ahead = way === 'right' ? r.left - from.right : way === 'left' ? from.left - r.right : way === 'down' ? r.top - from.bottom : from.top - r.bottom;
    if (ahead < -6) return;
    // Lo que se separa de lado: nada si se solapan.
    const aside = flat ? Math.max(0, r.top - from.bottom, from.top - r.bottom) + Math.abs(r.top + r.height / 2 - cy) * 0.12 : Math.max(0, r.left - from.right, from.left - r.right) + Math.abs(r.left + r.width / 2 - cx) * 0.12;
    const d = Math.max(0, ahead) + aside * 2.4;
    if (d < least) { least = d; best = i; }
  });
  return best;
}

export function moveFocus(layer: HTMLElement, way: Nav): void {
  const all = [...layer.querySelectorAll<HTMLElement>(OPTIONS)].filter(seen);
  const at = document.activeElement as HTMLElement | null;
  if (!all.length) return;
  if (!at || !all.includes(at)) { (all.find((b) => b.classList.contains('go')) ?? all[0]!).focus({ preventScroll: true }); return; }
  if (at instanceof HTMLInputElement && at.type === 'range' && (way === 'left' || way === 'right')) {
    if (way === 'left') at.stepDown(); else at.stepUp();
    at.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const others = all.filter((b) => b !== at);
  const i = nearest(at.getBoundingClientRect(), others.map((b) => b.getBoundingClientRect()), way);
  if (i < 0) return;
  others[i]!.focus({ preventScroll: true });
  others[i]!.scrollIntoView({ block: 'nearest' });
}
