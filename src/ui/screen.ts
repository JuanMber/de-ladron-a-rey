import { sanitizeScreen, type Screen } from '../render/look';

const KEY = 'ladron-rey:pantalla';

/** Lo que eligió quien juega. Con el sistema en «reducir movimiento», empieza en calma. */
export function loadScreen(calm: boolean): Screen {
  try { return sanitizeScreen(JSON.parse(localStorage.getItem(KEY) ?? 'null'), calm); } catch { return sanitizeScreen(null, calm); }
}
export function saveScreen(s: Screen): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin almacenamiento se juega igual */ }
}

const OPTIONS: readonly { key: keyof Screen; name: string; hint: string; choices: readonly (readonly [value: Screen[keyof Screen], label: string])[] }[] = [
  { key: 'shake', name: 'Sacudidas de cámara', hint: 'Al dar o recibir golpes fuertes.', choices: [[0, 'Ninguna'], [0.5, 'Suaves'], [1, 'Normales']] },
  { key: 'intense', name: 'Destellos y acercamientos', hint: 'Relámpagos, mareo del vino y cámara al rematar.', choices: [[false, 'No'], [true, 'Sí']] },
  { key: 'quality', name: 'Calidad gráfica', hint: 'Automática la baja si el juego va a tirones.', choices: [['auto', 'Automática'], ['alta', 'Alta'], ['baja', 'Sencilla']] },
];

/** Los ajustes de pantalla de quien juega. Cambian al momento y se guardan. */
export function buildScreen(root: HTMLElement, s: Screen): void {
  const paint = (): void => {
    root.innerHTML = OPTIONS.map((o, i) => `<div class="option"><p><b>${o.name}</b><small>${o.hint}</small></p><div class="choices" role="group" aria-label="${o.name}">${
      o.choices.map(([v, label], j) => `<button type="button" data-pick="${i}/${j}" aria-pressed="${s[o.key] === v}">${label}</button>`).join('')}</div></div>`).join('');
  };
  root.addEventListener('click', (e) => {
    const pick = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]')?.dataset.pick;
    if (!pick) return;
    const [i, j] = pick.split('/').map(Number) as [number, number];
    Object.assign(s, { [OPTIONS[i]!.key]: OPTIONS[i]!.choices[j]![0] });
    saveScreen(s);
    paint();
    root.querySelector<HTMLElement>(`[data-pick="${pick}"]`)?.focus({ preventScroll: true });
  });
  paint();
}
