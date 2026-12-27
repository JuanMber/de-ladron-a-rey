import { keyOf } from '../beta/profile';
/** Lo que elige quien juega: silencio y cuánto suena cada cosa, de 0 a 1. */
export type Channel = 'fx' | 'music' | 'bed';
export interface Volume { muted: boolean; fx: number; music: number; bed: number }
export const CHANNELS: readonly { id: Channel; name: string; hint: string }[] = [
  { id: 'music', name: 'Música', hint: '' }, { id: 'fx', name: 'Efectos', hint: 'Golpes, voces y magia.' }, { id: 'bed', name: 'Ambiente', hint: 'Viento, público y truenos.' },
];
const KEY = keyOf('sonido');

export function sanitizeVolume(raw: unknown): Volume {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Volume, unknown>>;
  const level = (v: unknown): number => (typeof v === 'number' && v >= 0 && v <= 1 ? v : 1);
  return { muted: r.muted === true, fx: level(r.fx), music: level(r.music), bed: level(r.bed) };
}
export function loadVolume(): Volume {
  try { return sanitizeVolume(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return sanitizeVolume(null); }
}
export function saveVolume(v: Volume): void {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin almacenamiento se juega igual */ }
}
/** El oído no es lineal: a mitad de barra debe sonar a la mitad. */
export const gainOf = (level: number): number => level ** 1.7;
