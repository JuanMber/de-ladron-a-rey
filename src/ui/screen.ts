import { sanitizeScreen, type Screen } from '../render/look';

const KEY = 'ladron-rey:pantalla';

/** Lo que eligió quien juega. Con el sistema en «reducir movimiento», empieza en calma. */
export function loadScreen(calm: boolean): Screen {
  try { return sanitizeScreen(JSON.parse(localStorage.getItem(KEY) ?? 'null'), calm); } catch { return sanitizeScreen(null, calm); }
}
export function saveScreen(s: Screen): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin almacenamiento se juega igual */ }
}
