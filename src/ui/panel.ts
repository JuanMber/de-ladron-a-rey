import { keyOf } from '../beta/profile';
import { DEFAULT_TUNING, sanitizeTuning, TUNING_FIELDS, type Tuning } from '../sim/tuning';

const KEY = keyOf('ajustes');

/** Lo guardado solo cuenta con el panel a la vista: si no, un ajuste olvidado cambiaría el juego sin que se supiera. */
export function loadTuning(on: boolean): Tuning {
  if (!on) return { ...DEFAULT_TUNING };
  try { return sanitizeTuning(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return { ...DEFAULT_TUNING }; }
}

function save(t: Tuning): void {
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* sin almacenamiento se juega igual */ }
}

const show = (v: number): string => String(Math.round(v * 100) / 100).replace('.', ',');

/** Panel que cambia `tuning` en vivo, sin parar el juego. */
export function buildPanel(root: HTMLElement, tuning: Tuning, onClose: () => void): void {
  const groups = [...new Set(TUNING_FIELDS.map((f) => f.group))];
  root.innerHTML = `
    <header><h2>Ajustes</h2><button type="button" id="tune-close">Cerrar</button></header>
    <p>Los cambios se notan al momento.</p>
    ${groups.map((g) => `<h3>${g}</h3>${TUNING_FIELDS.filter((f) => f.group === g).map((f) => `
      <label data-k="${f.key}">${f.label}<output></output>
        <input type="range" id="tune-${f.key}" min="${f.min}" max="${f.max}" step="${f.step}"></label>`).join('')}`).join('')}
    <footer><button type="button" id="tune-reset">Originales</button><button type="button" id="tune-copy">Copiar</button></footer>`;

  const refresh = (): void => {
    for (const f of TUNING_FIELDS) {
      const label = root.querySelector<HTMLElement>(`[data-k=${f.key}]`)!;
      label.querySelector('input')!.value = String(tuning[f.key]);
      label.querySelector('output')!.textContent = show(tuning[f.key]);
      label.classList.toggle('changed', tuning[f.key] !== DEFAULT_TUNING[f.key]);
    }
  };
  root.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    const key = el.closest<HTMLElement>('[data-k]')?.dataset.k as keyof Tuning | undefined;
    if (!key) return;
    tuning[key] = Number(el.value);
    save(tuning);
    refresh();
  });
  root.querySelector('#tune-reset')!.addEventListener('click', () => {
    Object.assign(tuning, DEFAULT_TUNING);
    save(tuning);
    refresh();
  });
  const copy = root.querySelector<HTMLButtonElement>('#tune-copy')!;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(tuning, null, 2));
      copy.textContent = 'Copiado';
    } catch { copy.textContent = 'No se pudo'; }
    setTimeout(() => { copy.textContent = 'Copiar'; }, 1600);
  });
  root.querySelector('#tune-close')!.addEventListener('click', onClose);
  refresh();
}
