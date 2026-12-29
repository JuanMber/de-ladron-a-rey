import { RIGOR_IDS, RIGORS, type RigorId } from '../campaign/rigor';

/** El selector de dificultad. Hay uno en el título y otro en los ajustes, y dicen lo mismo. */
export function buildRigor(roots: readonly HTMLElement[], now: () => RigorId, pick: (id: RigorId) => void): () => void {
  const paint = (): void => {
    for (const root of roots) {
      root.innerHTML = `<div class="option"><p><b>Dificultad</b><small>${RIGORS[now()].hint}</small></p><div class="choices" role="group" aria-label="Dificultad">${
        RIGOR_IDS.map((id) => `<button type="button" data-rigor="${id}" aria-pressed="${id === now()}">${RIGORS[id].name}</button>`).join('')}</div></div>`;
    }
  };
  for (const root of roots) {
    root.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-rigor]')?.dataset.rigor as RigorId | undefined;
      if (!id) return;
      pick(id);
      paint();
      root.querySelector<HTMLElement>(`[data-rigor="${id}"]`)?.focus({ preventScroll: true });
    });
  }
  paint();
  return paint;
}
