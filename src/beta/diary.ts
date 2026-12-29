/**
 * El diario de una prueba: cuánto se tarda, dónde se cae y dónde se deja. Se escribe solo si quien prueba lo enciende, se queda en su navegador
 * y no guarda fechas, nombres ni nada del aparato. Aquí no hay pantalla ni almacenamiento: solo lo anotado y cómo se cuenta.
 */
export type NoteKind = 'abre' | 'deja' | 'mira' | 'intro' | 'manos' | 'entra' | 'clase' | 'pelea' | 'gana' | 'cae' | 'sigue' | 'huye' | 'pausa' | 'objetivo' | 'acaba' | 'elige' | 'compra' | 'dificultad';
/** Segundos con el juego a la vista desde que empezó la prueba, qué pasó y el detalle. */
export type Note = readonly [at: number, kind: NoteKind, detail: string];
export interface Diary {
  on: boolean;
  /** Segundos con el juego a la vista. */
  time: number;
  /** Lo último que tenía delante. Si no vuelve, ahí lo dejó. */
  last: string;
  notes: Note[];
}

/** De sobra para una tarde; con más, se dejaría de anotar antes que perder el principio. */
export const MOST_NOTES = 3000;
const KINDS = new Set<string>(['abre', 'deja', 'mira', 'intro', 'manos', 'entra', 'clase', 'pelea', 'gana', 'cae', 'sigue', 'huye', 'pausa', 'objetivo', 'acaba', 'elige', 'compra', 'dificultad'] satisfies NoteKind[]);

export const newDiary = (): Diary => ({ on: false, time: 0, last: '', notes: [] });

export function note(d: Diary, kind: NoteKind, detail = ''): void {
  if (d.on && d.notes.length < MOST_NOTES) d.notes.push([Math.round(d.time), kind, detail]);
}

/** Se abre la página. Si ya se había jugado, primero queda escrito dónde se dejó: si no, al volver para leerlo se perdería. */
export function reopen(d: Diary, how: string): void {
  if (d.last) note(d, 'deja', d.last);
  note(d, 'abre', how);
}

/** Pasa el tiempo. Un parón largo (otra pestaña, el portátil cerrado) no es tiempo de juego. */
export function pass(d: Diary, ms: number, where: string): void {
  if (!d.on) return;
  d.time += Math.min(ms, 1000) / 1000;
  d.last = where;
}

export function sanitizeDiary(raw: unknown): Diary {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Diary, unknown>>;
  const time = typeof r.time === 'number' && Number.isFinite(r.time) && r.time >= 0 ? r.time : 0;
  const fine = (n: unknown): n is Note => Array.isArray(n) && n.length === 3 && Number.isFinite(n[0]) && KINDS.has(n[1]) && typeof n[2] === 'string';
  return { on: r.on === true, time, last: typeof r.last === 'string' ? r.last : '', notes: Array.isArray(r.notes) ? r.notes.filter(fine).slice(0, MOST_NOTES) : [] };
}

export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

interface Raid { name: string; from: number; to: number; fights: Map<string, { time: number; falls: number }>; falls: string[]; end: string }
/** Lo anotado, incursión a incursión. */
export function raidsOf(d: Diary): Raid[] {
  const raids: Raid[] = [];
  let at: { name: string; since: number } | null = null;
  let open = false;
  const close = (t: number): void => { const f = at && raids.at(-1)!.fights.get(at.name); if (f && at) f.time += t - at.since; at = null; };
  for (const [t, kind, detail] of d.notes) {
    const r = raids.at(-1);
    if (kind === 'entra') { raids.push({ name: detail, from: t, to: t, fights: new Map(), falls: [], end: '' }); open = true; at = null; continue; }
    if (!r || !open) continue;
    r.to = t;
    if (kind === 'pelea' || kind === 'sigue') {
      close(t);
      if (!r.fights.has(detail)) r.fights.set(detail, { time: 0, falls: 0 });
      at = { name: detail, since: t };
    } else if (kind === 'gana') close(t);
    else if (kind === 'cae') {
      const f = at && r.fights.get(at.name);
      if (f) f.falls++;
      r.falls.push(`${at?.name ?? '?'}: ${detail}`);
      close(t);
    } else if (kind === 'huye' || kind === 'acaba') { close(t); r.end = kind === 'huye' ? 'huyó' : detail; open = false; }
    // Se cerró la página a media incursión: lo siguiente es de otra sesión.
    else if (kind === 'abre') { at = null; r.end = 'cerró a medias'; open = false; }
  }
  if (open) { const r = raids.at(-1)!; close(d.time); r.to = d.time; r.end = 'a medias'; }
  return raids;
}

/** El informe que se lee y se copia. Lo de arriba, resumido; debajo, todo lo anotado, tal cual. */
export function reportOf(d: Diary, title: string): string {
  const raids = raidsOf(d);
  const falls = raids.reduce((n, r) => n + r.falls.length, 0);
  const left = d.notes.filter((n) => n[1] === 'deja').map((n) => `${n[2]} (${clock(n[0])})`);
  const lesson = d.notes.filter((n) => n[1] === 'clase');
  return [
    title,
    `Tiempo con el juego a la vista: ${clock(d.time)}. Veces que se abrió: ${d.notes.filter((n) => n[1] === 'abre').length}. Caídas: ${falls}.`,
    `Cómo se abrió: ${[...new Set(d.notes.filter((n) => n[1] === 'abre').map((n) => n[2]))].join(' | ') || 'sin anotar'}.`,
    `Dónde lo dejó: ${left.join('; ') || 'aún no lo ha dejado'}.`,
    lesson.length ? `Primera lección: ${lesson.map((n) => `${n[2]} (${clock(n[0])})`).join(', ')}.` : 'No pasó por la primera lección.',
    '',
    ...raids.flatMap((r) => [
      `${r.name}: ${clock(r.to - r.from)}, ${r.falls.length} ${r.falls.length === 1 ? 'caída' : 'caídas'}, ${r.end}.`,
      ...[...r.fights].map(([name, f]) => `  ${name}: ${clock(f.time)}${f.falls ? `, ${f.falls} ${f.falls === 1 ? 'caída' : 'caídas'}` : ''}`),
      ...r.falls.map((f) => `  Cayó en ${f}`),
    ]),
    '',
    'Todo lo anotado',
    ...d.notes.map(([t, kind, detail]) => `${clock(t)} ${kind}${detail ? `: ${detail}` : ''}`),
  ].join('\n');
}
