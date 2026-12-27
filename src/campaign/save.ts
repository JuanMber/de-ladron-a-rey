import { keyOf } from '../beta/profile';
import { sanitizeCampaign, type Campaign } from './campaign';

const KEY = keyOf('partida');

export function loadCampaign(): Campaign | null {
  try { return sanitizeCampaign(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return null; }
}

/** Devuelve si se pudo guardar: en privado, algunos navegadores no dejan. */
export function saveCampaign(c: Campaign): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch { return false; }
}
