import { keyOf } from '../beta/profile';
import { CHANNELS, type Channel, type Volume } from '../audio/volume';
import { sanitizeScreen, type Screen } from '../render/look';

const KEY = keyOf('pantalla');

/** Lo que eligió quien juega. Con el sistema en «reducir movimiento», empieza en calma. */
export function loadScreen(calm: boolean): Screen {
  try { return sanitizeScreen(JSON.parse(localStorage.getItem(KEY) ?? 'null'), calm); } catch { return sanitizeScreen(null, calm); }
}
export function saveScreen(s: Screen): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin almacenamiento se juega igual */ }
}

/** En el iPhone solo se quitan las barras del navegador abriendo el juego desde la pantalla de inicio. */
const IPHONE = /iPhone|iPod/.test(navigator.userAgent);

const OPTIONS: readonly { key: keyof Screen; name: string; hint: string; choices: readonly (readonly [value: Screen[keyof Screen], label: string])[] }[] = [
  { key: 'shake', name: 'Sacudidas de cámara', hint: 'Al dar o recibir golpes fuertes.', choices: [[0, 'Ninguna'], [0.5, 'Suaves'], [1, 'Normales']] },
  { key: 'intense', name: 'Destellos y acercamientos', hint: 'Relámpagos, mareo del vino y cámara al rematar.', choices: [[false, 'No'], [true, 'Sí']] },
  { key: 'quality', name: 'Calidad gráfica', hint: 'Automática la baja si el juego va a tirones.', choices: [['auto', 'Automática'], ['alta', 'Alta'], ['baja', 'Sencilla']] },
  { key: 'fill', name: 'Llenar la pantalla', hint: `Con el móvil tumbado, el juego ocupa todo el ancho y los mandos van encima. Se recorta algo de cielo.${IPHONE ? ' Para quitar también las barras de Safari: Compartir, Añadir a pantalla de inicio. Allí la partida empieza de cero.' : ''}`, choices: [[false, 'No'], [true, 'Sí']] },
];

/** Los ajustes de pantalla de quien juega. Cambian al momento y se guardan. */
export function buildScreen(root: HTMLElement, s: Screen, changed: () => void): () => void {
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
    changed();
    paint();
    root.querySelector<HTMLElement>(`[data-pick="${pick}"]`)?.focus({ preventScroll: true });
  });
  paint();
  return paint;
}

/** Cuánto suena cada cosa, por separado, y el silencio de todo. */
export function buildVolume(root: HTMLElement, v: Volume, on: { mute: (m: boolean) => void; level: (c: Channel, k: number) => void; done: (c: Channel) => void }): () => void {
  root.innerHTML = `<div class="option"><p><b>Sonido</b></p><div class="choices" role="group" aria-label="Sonido"><button type="button" data-mute="0">Con sonido</button><button type="button" data-mute="1">En silencio</button></div></div>${
    CHANNELS.map((c) => `<label class="option slide"><p><b>${c.name}</b>${c.hint ? `<small>${c.hint}</small>` : ''}</p><span><input type="range" min="0" max="100" step="5" data-level="${c.id}"><output></output></span></label>`).join('')}`;
  const paint = (): void => {
    for (const b of root.querySelectorAll<HTMLElement>('[data-mute]')) b.setAttribute('aria-pressed', String((b.dataset.mute === '1') === v.muted));
    root.classList.toggle('muted', v.muted);
    for (const el of root.querySelectorAll<HTMLInputElement>('[data-level]')) {
      const k = Math.round(v[el.dataset.level as Channel] * 100);
      el.value = String(k);
      el.setAttribute('aria-valuetext', `${k} %`);
      (el.nextElementSibling as HTMLOutputElement).value = `${k} %`;
    }
  };
  root.addEventListener('click', (e) => { const m = (e.target as HTMLElement).closest<HTMLElement>('[data-mute]')?.dataset.mute; if (m) { on.mute(m === '1'); paint(); } });
  root.addEventListener('input', (e) => { const el = e.target as HTMLInputElement; on.level(el.dataset.level as Channel, Number(el.value) / 100); if (v.muted) on.mute(false); paint(); });
  root.addEventListener('change', (e) => on.done((e.target as HTMLInputElement).dataset.level as Channel));
  paint();
  return paint;
}
