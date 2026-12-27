import type { Campaign, Fate, StageId } from './campaign';
import type { LevelId } from '../sim/levels';

/** La crónica: lo que se recuerda de tu vida, etapa a etapa. No decide nada; solo lo cuenta. */

export type Kind = 'victoria' | 'derrota' | 'decision' | 'aliado' | 'enemigo' | 'consecuencia';
export const KINDS_OF_ENTRY: readonly Kind[] = ['victoria', 'derrota', 'decision', 'aliado', 'enemigo', 'consecuencia'];
export interface Entry {
  stage: StageId;
  kind: Kind;
  text: string;
  /** Las veces que ha pasado, si son más de una. */
  times?: number;
}
export const MOST_ENTRIES = 60;

/** Lo mismo dos veces en la misma etapa se cuenta una, con su número. */
export function note(c: Campaign, kind: Kind, text: string): void {
  const old = c.chronicle.find((e) => e.stage === c.stage && e.text === text);
  if (old) old.times = Math.min(99, (old.times ?? 1) + 1);
  else c.chronicle = [...c.chronicle, { stage: c.stage, kind, text }].slice(-MOST_ENTRIES);
}

const DEEDS: Readonly<Record<LevelId, Record<Fate, string>>> = {
  callejon: { killed: 'Mataste al capitán de la guardia de Zamora.', spared: 'Perdonaste al capitán de la guardia de Zamora.' },
  caravana: { killed: 'Mataste al Tuerto, el jefe de los Cuervos.', spared: 'Perdonaste al Tuerto, el jefe de los Cuervos.' },
  mazmorras: { killed: 'Saliste de las mazmorras de Set por encima de su sacerdote.', spared: 'Saliste de las mazmorras de Set y dejaste vivo a su sacerdote.' },
  torre: { killed: 'Acabaste con Yara en la Torre del Elefante.', spared: 'Acabaste con Yara en la Torre del Elefante.' },
  aldea: { killed: 'Salvaste el granero de la aldea y mataste a Brenna la Loba.', spared: 'Salvaste el granero de la aldea y perdonaste a Brenna la Loba.' },
  puente: { killed: 'Tomaste el puente y su campeón murió en él.', spared: 'Tomaste el puente y dejaste cruzar a su campeón.' },
  foso: { killed: 'Mataste al simio gris en la arena.', spared: 'Venciste al simio gris y lo dejaste libre.' },
  fortaleza: { killed: 'Tomaste la fortaleza y mataste al general Ulmar.', spared: 'Tomaste la fortaleza, y el general Ulmar te dio su ejército.' },
  alcoba: { killed: 'Sobreviviste a la conjura. Ascalante, no.', spared: 'Sobreviviste a la conjura y perdonaste a Ascalante.' },
  shamar: { killed: 'Defendiste Shamar y mataste a Strabonus, rey de Koth.', spared: 'Defendiste Shamar y cobraste el rescate de Strabonus.' },
  shamu: { killed: 'Venciste a Tsotha-lanti en la llanura de Shamu.', spared: 'Venciste a Tsotha-lanti en la llanura de Shamu.' },
  trono: { killed: 'Recuperaste el trono de Aquilonia. Arpello murió en los escalones.', spared: 'Recuperaste el trono de Aquilonia. Arpello vive, encerrado.' },
};
export const deedOf = (id: LevelId, fate: Fate): string => DEEDS[id][fate];

const ORDER: readonly (readonly [StageId, readonly LevelId[]])[] = [
  ['ladron', ['callejon', 'caravana', 'mazmorras', 'torre']],
  ['mercenario', ['aldea', 'puente', 'foso', 'fortaleza']],
  ['rey', ['alcoba', 'shamar', 'shamu', 'trono']],
];
/** Lo que se sabe de una partida que no llevaba crónica: qué terminaste y cómo. Nada más se inventa. */
export const pastOf = (done: Campaign['done']): Entry[] =>
  ORDER.flatMap(([stage, ids]) => ids.flatMap((id) => (done[id] ? [{ stage, kind: 'victoria' as const, text: DEEDS[id][done[id]!] }] : [])));

export function sanitizeChronicle(raw: unknown, done: Campaign['done']): Entry[] {
  if (!Array.isArray(raw)) return pastOf(done);
  return raw.filter((e): e is Entry => !!e && typeof e === 'object' && typeof e.text === 'string' && ['ladron', 'mercenario', 'rey'].includes(e.stage) && KINDS_OF_ENTRY.includes(e.kind))
    .map(({ stage, kind, text, times }) => ({ stage, kind, text: text.slice(0, 200), ...(Number.isInteger(times) && times! > 1 && { times: Math.min(99, times!) }) })).slice(-MOST_ENTRIES);
}
