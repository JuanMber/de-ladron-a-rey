import type { LevelId } from '../sim/levels';
import type { Guest, Setup } from '../sim/types';
import type { Campaign, StageId } from './campaign';

/**
 * Los ecos: lo que hiciste en una etapa y vuelve en otra. Cada uno se lee en el mapa antes de entrar,
 * se ve en la incursión y queda en la crónica. Los lazos dentro de una misma etapa están en `campaign`.
 */
export interface Echo {
  id: string;
  /** Dónde vuelve, y cuándo te toca. */
  at: LevelId;
  when: (c: Campaign) => boolean;
  good: boolean;
  /** Lo que se dice en Memoria desde que pasa, sin contarlo todo. */
  owed: string;
  /** Lo que se lee en el mapa. */
  text: string;
  /** Lo que queda en la crónica. */
  after: string;
  /** Quien se presenta en una pelea. */
  guest?: Guest;
  /** Lo que cambia sin que nadie llegue. */
  twist?: (s: Setup) => Partial<Setup>;
}

/** Cimmeria manda a otro tipo de campeón que Aquilonia. */
const champion = (c: Campaign): 'knight' | 'warlord' => (c.crossed === 'corona' ? 'knight' : 'warlord');

export const ECHOES: readonly Echo[] = [
  // De ladrón a mercenario.
  { id: 'preso', at: 'aldea', when: (c) => c.deeds.includes('presos'), good: true,
    owed: 'La gente que sacaste de las celdas de Set anda por el mundo.',
    text: 'Uno de los que sacaste de las celdas vive aquí. Saldrá a ayudarte en la segunda pelea.',
    after: 'Un preso de las mazmorras peleó a tu lado en la aldea.',
    guest: { at: 1, kind: 'bandit', ally: true, line: '«Tú me abriste la celda. Hoy abro paso yo.»' } },
  { id: 'fama', at: 'aldea', when: (c) => c.done.callejon === 'killed', good: true,
    owed: 'En los caminos se cuenta lo que le hiciste al capitán de Zamora.',
    text: 'Los lobos han oído lo del capitán de Zamora: se quiebran antes.',
    after: 'Los lobos de la Loba sabían lo del capitán. Pelearon con miedo.',
    twist: (s) => ({ morale: { ...s.morale, lobo: (s.morale.lobo ?? 1) * 0.8 } }) },
  // De ladrón a rey.
  { id: 'aviso', at: 'alcoba', when: (c) => c.done.caravana === 'spared', good: true,
    owed: 'El Tuerto sigue vivo, y los Cuervos pagan sus deudas.',
    text: 'Una nota de los Cuervos: «Esta noche, no duermas». Menos hombres en el pasillo.',
    after: 'Los Cuervos te avisaron de la conjura. El Tuerto ya no te debe nada.',
    twist: () => ({ fewerFoes: true }) },
  { id: 'cuervo', at: 'alcoba', when: (c) => c.done.caravana === 'killed', good: false,
    owed: 'Los Cuervos no han olvidado al Tuerto.',
    text: 'Los Cuervos no han olvidado al Tuerto. Uno de los suyos vendrá en la segunda pelea.',
    after: 'Un Cuervo entró en tu alcoba a cobrarse lo del Tuerto.',
    guest: { at: 1, kind: 'bandit', ally: false, line: '«Esto es por el Tuerto.»' } },
  { id: 'carta', at: 'shamu', when: (c) => c.done.mazmorras === 'spared', good: true,
    owed: 'Un sacerdote de Set te debe la vida, y sabe de hechiceros.',
    text: 'El sacerdote de Set al que dejaste vivir te ha escrito dónde sangra Tsotha-lanti: aguantará menos.',
    after: 'El sacerdote al que dejaste vivir te contó cómo herir a Tsotha-lanti.',
    twist: (s) => ({ bossHp: s.bossHp * 0.8 }) },
  { id: 'culto', at: 'shamu', when: (c) => c.done.mazmorras === 'killed', good: false,
    owed: 'El culto de Set busca a quien mató a su sacerdote.',
    text: 'El culto recuerda a su sacerdote. Uno más se pondrá del lado de Tsotha-lanti en la segunda pelea.',
    after: 'El culto de Set fue a buscarte a Shamu por lo de su sacerdote.',
    guest: { at: 1, kind: 'cultist', ally: false, line: '«Set no olvida las mazmorras, ladrón.»' } },
  { id: 'capitan', at: 'trono', when: (c) => c.done.callejon === 'spared', good: true,
    owed: 'El capitán de Zamora te debe la vida.',
    text: 'Un capitán viejo de Zamora ha llegado a Tarantia. Peleará a tu lado en la tercera pelea.',
    after: 'El capitán de Zamora pagó su deuda en la sala del trono.',
    guest: { at: 2, kind: 'captain', ally: true, line: '«Te debía una vida, ladrón. Cuenta esta.»' } },
  { id: 'hijo', at: 'trono', when: (c) => c.done.callejon === 'killed', good: false,
    owed: 'El capitán de Zamora tenía un hijo.',
    text: 'Entre los de Arpello hay un zamorano. Su padre mandaba una patrulla en un callejón. Irá a por ti en la segunda pelea.',
    after: 'El hijo del capitán de Zamora te encontró en Tarantia.',
    guest: { at: 1, kind: 'hunter', ally: false, line: '«¿Te acuerdas del callejón? Mi padre se quedó en él.»' } },
  // De mercenario a rey.
  { id: 'lobos', at: 'shamar', when: (c) => c.done.aldea === 'killed', good: false,
    owed: 'Los lobos de Brenna se han quedado sin quien les pague.',
    text: 'Lo que queda de los lobos de Brenna cobra ahora de Koth. Uno más en la segunda pelea.',
    after: 'Los lobos de Brenna pelearon por Koth en Shamar.',
    guest: { at: 1, kind: 'merc', ally: false, line: '«La Loba pagaba mejor. Esto lo hago gratis.»' } },
  { id: 'campeon', at: 'shamar', when: (c) => c.done.puente === 'spared', good: true,
    owed: 'El campeón del puente cruzó vivo gracias a ti.',
    text: 'El campeón al que dejaste cruzar el puente ha venido a Shamar. Peleará a tu lado en la tercera pelea.',
    after: 'El campeón del puente defendió contigo la puerta de Shamar.',
    guest: { at: 2, kind: 'warlord', ally: true, line: '«Me dejaste cruzar un puente. Aquí no cruza nadie.»' } },
  { id: 'rio', at: 'shamar', when: (c) => c.done.puente === 'killed', good: true,
    owed: 'Todos los soldados saben cómo acabó el campeón del puente.',
    text: 'Koth sabe quién tiró al río al campeón del puente: los suyos se quiebran antes.',
    after: 'En Shamar, Koth sabía lo del puente y peleó con miedo.',
    twist: (s) => ({ morale: { ...s.morale, lobo: (s.morale.lobo ?? 1) * 0.85 } }) },
];

/** Los que tocan en un sitio, con las decisiones que llevas. Solo la primera vez: una deuda se paga una vez. */
export const echoesAt = (c: Campaign, id: LevelId): readonly Echo[] => (c.done[id] ? [] : ECHOES.filter((e) => e.at === id && e.when(c)));

export function withEchoes(c: Campaign, id: LevelId, s: Setup): Setup {
  let out = s;
  const guests: Guest[] = [];
  for (const e of echoesAt(c, id)) {
    if (e.twist) out = { ...out, ...e.twist(out) };
    if (e.guest) guests.push(e.id === 'campeon' ? { ...e.guest, kind: champion(c) } : e.guest);
  }
  return guests.length ? { ...out, guests } : out;
}

const STAGE_OF: Partial<Record<LevelId, StageId>> = { aldea: 'mercenario', alcoba: 'rey', shamar: 'rey', shamu: 'rey', trono: 'rey' };
const RANK: Record<StageId, number> = { ladron: 0, mercenario: 1, rey: 2 };
/** Deudas y cuentas que siguen abiertas: volverán, y se dice. */
export const pendingEchoes = (c: Campaign): readonly Echo[] => ECHOES.filter((e) => !c.done[e.at] && RANK[STAGE_OF[e.at]!] >= RANK[c.stage] && e.when(c));
