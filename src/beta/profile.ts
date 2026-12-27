/**
 * La partida de prueba. Con `?beta` en la dirección, todo lo que el juego guarda va a un cajón aparte, uno por persona que prueba:
 * ni lee ni toca la partida normal de ese navegador.
 */
const HOME = 'ladron-rey';
const SLOT = `${HOME}:beta`;
const MOST = 99;

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);

/** Qué cajón toca: el de la dirección (`?beta=3`), el último que se usó o el primero. Sin `beta`, ninguno. */
export function slotFrom(q: URLSearchParams, last: string | null): number | null {
  if (!q.has('beta')) return null;
  const n = Number(q.get('beta') || last || 1);
  return Number.isInteger(n) && n >= 1 && n <= MOST ? n : 1;
}

const lastSlot = (): string | null => { try { return localStorage.getItem(SLOT); } catch { return null; } };

/** El número de la prueba en marcha, o `null` si se juega normal. */
export const TRIAL: number | null = slotFrom(query, query.has('beta') ? lastSlot() : null);

/** Dónde guarda cada cosa: `partida`, `pantalla`, `sonido`, `ajustes`, `diario`. */
export const keyFor = (name: string, trial: number | null): string => (trial === null ? `${HOME}:${name}` : `${SLOT}:${trial}:${name}`);
export const keyOf = (name: string): string => keyFor(name, TRIAL);

/** El siguiente cajón sin estrenar: no se borra ni se pisa el de nadie. */
export function freshSlot(keys: readonly string[]): number {
  const used = keys.map((k) => (k.startsWith(`${SLOT}:`) ? Number(k.slice(SLOT.length + 1).split(':')[0]) : 0)).filter(Number.isInteger);
  return Math.min(MOST, Math.max(0, ...used) + 1);
}

/** Abre la página en otro cajón. */
export function openSlot(n: number): void {
  try { localStorage.setItem(SLOT, String(n)); } catch { /* sin almacenamiento, el número va en la dirección */ }
  const q = new URLSearchParams(location.search);
  q.set('beta', String(n));
  location.search = q.toString();
}
