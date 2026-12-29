import type { Tuning } from '../sim/tuning';
import { keyOf } from '../beta/profile';

/**
 * La dificultad. Cambia cómo pelean, no cuánta vida tienen: lo que avisan, lo que descansan, cuántos vienen a la vez,
 * cuántos trucos usan y, en fácil, cuánto quedan vendidos. En difícil ese hueco no se acorta: castigaría justo a quien
 * lee bien. «Normal» es el juego tal como está afinado.
 */
export type RigorId = 'facil' | 'normal' | 'dificil';

export interface Rigor { name: string; hint: string; changes: Partial<Tuning> }

export const RIGORS: Readonly<Record<RigorId, Rigor>> = {
  facil: {
    name: 'Fácil', hint: 'Para seguir la historia. Avisan con más tiempo, vienen menos a la vez y pegan menos.',
    changes: { foeWindup: 1.25, foeRest: 1.5, foeSpeed: 0.92, maxAttackers: 1, foeDamage: 0.7, tricks: 0.34, opening: 1.25, mercyAt: 1, bossMercy: 1 },
  },
  normal: { name: 'Normal', hint: 'Como está pensado. Hay que leer cada golpe.', changes: {} },
  dificil: {
    name: 'Difícil', hint: 'Avisan menos, descansan menos, corren más y pegan más fuerte.',
    changes: { foeWindup: 0.86, foeRest: 0.6, foeSpeed: 1.12, maxAttackers: 3, foeDamage: 1.15, tricks: 0.75, mercyAt: 99 },
  },
};
export const RIGOR_IDS = Object.keys(RIGORS) as RigorId[];

export const sanitizeRigor = (raw: unknown): RigorId => (RIGOR_IDS.includes(raw as RigorId) ? raw as RigorId : 'normal');

const KEY = keyOf('dificultad');
/** Va con el navegador, no con la partida: cambiarla no toca nada de lo guardado. */
export function loadRigor(): RigorId {
  try { return sanitizeRigor(localStorage.getItem(KEY)); } catch { return 'normal'; }
}
export function saveRigor(id: RigorId): void {
  try { localStorage.setItem(KEY, id); } catch { /* sin almacenamiento se juega igual */ }
}

/** Los números de esta partida: los de base, con la dificultad encima. `tuning` es siempre el mismo objeto, y el mundo lo lee en vivo. */
export function applyRigor(tuning: Tuning, base: Readonly<Tuning>, id: RigorId): void {
  Object.assign(tuning, base, RIGORS[id].changes);
}
