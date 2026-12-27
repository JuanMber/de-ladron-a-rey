import type { Slide } from '../campaign/saga';

/** Las estampas: una imagen del juego y dos frases. Se pasan de una en una y se pueden saltar siempre. */
export interface Story { next(): void; skip(): void }

/** `show` pone la imagen; `done` se llama una sola vez, se vean enteras o no. */
export function tellStory(root: HTMLElement, slides: readonly Slide[], close: string, show: (s: Slide) => void, done: () => void, other?: { label: string; act: () => void }): Story {
  let at = -1;
  let over = false;
  const end = (then = done): void => {
    if (over) return;
    over = true;
    root.hidden = true;
    root.onclick = null;
    then();
  };
  const next = (): void => {
    if (over) return;
    if (++at >= slides.length) { end(); return; }
    const s = slides[at]!;
    const last = at === slides.length - 1;
    root.innerHTML = `<div class="plate"><div class="words" role="status">${s.title ? `<h2>${s.title}</h2>` : ''}${s.lines.map((t) => `<p>${t}</p>`).join('')}</div>
      <div class="row"><button type="button" class="go" data-go>${last ? close : 'Seguir'}</button>${last ? (other ? `<button type="button" data-other>${other.label}</button>` : '') : '<button type="button" data-skip>Saltar</button>'}
      ${slides.length > 1 ? `<span class="count" aria-label="${at + 1} de ${slides.length}">${slides.map((_, i) => `<i class="${i === at ? 'is-on' : ''}"></i>`).join('')}</span>` : ''}</div></div>`;
    root.hidden = false;
    root.scrollTop = 0;
    show(s);
    root.querySelector<HTMLElement>('[data-go]')!.focus({ preventScroll: true });
  };
  root.onclick = (e) => {
    const on = e.target as HTMLElement;
    if (on.closest('[data-other]')) end(other!.act); else if (on.closest('[data-skip]')) end(); else if (at < slides.length - 1 || on.closest('[data-go]')) next();
  };
  next();
  return { next, skip: () => end() };
}
