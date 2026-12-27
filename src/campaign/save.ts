import { keyOf } from '../beta/profile';
import { sanitizeCampaign, type Campaign } from './campaign';

const KEY = keyOf('partida');

/** La versión para probar jefes no toca la partida de nadie. */
const TRIAL = Boolean(import.meta.env.VITE_PRUEBA);

export function loadCampaign(): Campaign | null {
  if (TRIAL) return null;
  try { return sanitizeCampaign(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return null; }
}

/** Devuelve si se pudo guardar: en privado, algunos navegadores no dejan. */
export function saveCampaign(c: Campaign): boolean {
  if (TRIAL) return true;
  try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch { return false; }
}
