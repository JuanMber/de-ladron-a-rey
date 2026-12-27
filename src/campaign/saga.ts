import type { LevelId } from '../sim/levels';
import { attitudes, canPardon, legend, lower, NODES, type Campaign, type Fate, type StageId } from './campaign';

/** Tu historia, contada: qué has vivido tú y qué te viene dado, cómo acaba y qué habría pasado de otra manera. Solo lee la partida. */

const STAGES: readonly StageId[] = ['ladron', 'mercenario', 'rey'];
/** Las etapas que se han jugado de verdad. Las otras son el pasado con el que se empieza. */
export const isLived = (c: Campaign, s: StageId): boolean => STAGES.indexOf(s) >= STAGES.indexOf(c.start);

export interface Chapter { stage: StageId; title: string; lived: boolean; lines: string[] }

const YEARS: Record<StageId, string> = { ladron: 'Zamora', mercenario: 'La frontera', rey: 'Aquilonia' };

/** Qué quedó de cada sitio, muchos años después. */
const AFTER: Readonly<Record<LevelId, Record<Fate, string>>> = {
  callejon: { killed: 'En Zamora aún hay una patrulla que jura encontrarte. Ya no recuerdan por qué.', spared: 'En una taberna de Zamora, un capitán viejo cuenta que un rey le perdonó la vida. Nadie le cree.' },
  caravana: { killed: 'En el camino del sur ya no asaltan a nadie. Tampoco hay quien avise.', spared: 'El Tuerto se retiró. Dice que nunca le debió nada a nadie, y miente.' },
  mazmorras: { killed: 'En el templo de Set guardan una lista de nombres. El tuyo va el primero.', spared: 'Un sacerdote de Set sabe tu nombre y no lo dice.' },
  torre: { killed: 'Donde estuvo la Torre del Elefante no construye nadie.', spared: 'Donde estuvo la Torre del Elefante no construye nadie.' },
  aldea: { killed: 'La aldea conserva su granero, y la tumba de una loba a la entrada.', spared: 'La aldea conserva su granero. Brenna la Loba no ha vuelto a acercarse.' },
  puente: { killed: 'Nadie cruza aquel puente sin mirar al río.', spared: 'El campeón del puente cuenta tu historia mejor que tú.' },
  foso: { killed: 'En la arena no han vuelto a encontrar un simio como aquel.', spared: 'En los montes, algo gris y enorme deja en paz a los viajeros.' },
  fortaleza: { killed: 'De la Compañía del Lobo queda una bandera en tu salón.', spared: 'Ulmar guarda tu frontera norte con los que fueron sus lobos.' },
  alcoba: { killed: 'La alfombra de tu alcoba es nueva. Nadie pregunta por la otra.', spared: 'Ascalante escribe cartas que tú lees primero.' },
  shamar: { killed: 'Koth sigue buscando rey.', spared: 'Strabonus no ha vuelto a cruzar el río.' },
  shamu: { killed: 'En la llanura de Shamu ha vuelto a crecer la hierba.', spared: 'En la llanura de Shamu ha vuelto a crecer la hierba.' },
  trono: { killed: 'Nadie más ha vuelto a sentarse en tu sitio.', spared: 'Lo que fue Arpello vive en una torre sin ventanas al camino. Todavía firma como rey.' },
};

/** Tu vida por capítulos. De lo que no has jugado se dice que no lo has jugado, y nada más. */
export function saga(c: Campaign): Chapter[] {
  return STAGES.filter((s) => NODES.some((n) => n.stage === s && c.done[n.id])).map((stage) => {
    const lived = isLived(c, stage);
    const lines = !lived ? ['De estos años solo sabes lo que cuentan otros. No los has vivido tú.']
      : NODES.filter((n) => n.stage === stage && c.done[n.id]).map((n) => AFTER[n.id][c.done[n.id]!]);
    if (stage === 'rey') {
      const people = attitudes(c, 'pueblo');
      lines.push(people.includes('precio') ? 'En Tarantia, el pueblo cierra las puertas cuando pasas.' : people.includes('contratan') ? 'En Tarantia, el pueblo te saluda por tu nombre, sin títulos.'
        : people.includes('temen') ? 'En Tarantia se callan cuando pasas.' : 'En Tarantia discuten si eres mejor que el anterior. Casi siempre ganas.');
    }
    return { stage, title: YEARS[stage], lived, lines };
  });
}

export const LAST_WORD = 'Hay noches en que cambiarías la corona por una espada vieja y un muro que trepar.';
/** El final entero, línea a línea. */
export const epilogue = (c: Campaign): string[] => [`Te llaman «${legend(c)}».`, ...saga(c).flatMap((s) => s.lines), LAST_WORD];

const OTHERWISE: Partial<Record<LevelId, Record<Fate, string>>> = {
  callejon: { killed: 'Perdonar al capitán de Zamora. Hay deudas que tardan años en cobrarse.', spared: 'No perdonar al capitán de Zamora. Tenía un hijo.' },
  caravana: { killed: 'Perdonar al Tuerto. Los Cuervos oyen cosas que a un rey le conviene saber.', spared: 'Acabar con el Tuerto. Los Cuervos saben esperar.' },
  mazmorras: { killed: 'Dejar vivo al sacerdote de Set. Conocía a otros como él.', spared: 'Acabar con el sacerdote de Set. El culto iría a buscarte.' },
  aldea: { killed: 'Perdonar a la Loba. Quizá peleara a tu lado.', spared: 'Matar a la Loba. Sus lobos buscarían otro amo.' },
  puente: { killed: 'Dejar cruzar al campeón del puente. Volvería.', spared: 'Tirar al río al campeón del puente. Correría la voz.' },
  fortaleza: { killed: 'Perdonar al general Ulmar. Un ejército no se encuentra todos los días.', spared: 'Matar al general Ulmar, y reinar sin sus lobos.' },
};
/** Lo que esta vida no llegó a ver: hasta tres cosas, sacadas de lo que hizo o dejó de hacer quien juega. */
export function otherwise(c: Campaign): string[] {
  const out: string[] = [];
  if (c.start !== 'ladron') out.push('Empezar de ladrón, en Zamora. Lo que esta vez te vino dado lo decidirías tú.');
  const missed = NODES.find((n) => isLived(c, n.stage) && !c.done[n.id]);
  if (missed) out.push(`Pasar por ${lower(missed.name)}, que esta vez no llegaste a pisar.`);
  for (const n of NODES) {
    const fate = c.done[n.id];
    if (fate && isLived(c, n.stage) && canPardon(n.id) && OTHERWISE[n.id]) out.push(OTHERWISE[n.id]![fate]);
  }
  return out.slice(0, 3);
}

/** Los cuadros pintados para la historia. */
export type Painting = 'cuadro-llegada' | 'cuadro-mercenario' | 'cuadro-corona' | 'cuadro-final';
/** De dónde sale la imagen: un decorado del juego, el mapa de una etapa o un cuadro. */
export interface Slide {
  at: LevelId | `mapa-${StageId}` | Painting;
  /** Dónde está el héroe en ese decorado. */
  x?: number;
  title?: string;
  lines: string[];
}

/** La estampa de quien empieza por en medio: dice claro qué es pasado y qué no. */
const given = (at: Slide['at'], x: number, text: string): Slide => ({ at, x, title: 'Lo que se cuenta de ti', lines: [text, 'Es el pasado con el que empiezas: no lo has jugado. Lo que venga ahora, sí.'] });

/** Las estampas con las que empieza cada etapa. `c` ya está en ella. */
export function opening(c: Campaign): Slide[] {
  const { done } = c;
  if (c.stage === 'ladron') return [
    { at: 'cuadro-llegada', title: 'Zamora, la ciudad de los ladrones', lines: ['Vienes del norte con una espada vieja y casi sin monedas. Aquí se roba de noche y se cobra de día.'] },
    { at: 'mapa-ladron', lines: ['Dicen que en la Torre del Elefante duerme una joya de la que sale toda la magia de Yara. También dicen que nadie ha vuelto.', 'Empieza por algo más pequeño.'] },
  ];
  if (c.stage === 'mercenario') return [
    isLived(c, 'ladron')
      ? { at: 'torre', x: 560, title: 'Zamora queda atrás', lines: [['La Torre del Elefante se deshace a tu espalda.',
        done.callejon ? (done.callejon === 'killed' ? 'Hay una patrulla sin capitán que te busca.' : 'Hay un capitán que te debe la vida.') : '',
        done.caravana ? (done.caravana === 'killed' ? 'Los Cuervos entierran al suyo y afilan los cuchillos.' : 'El Tuerto brinda por ti cuando cree que nadie mira.') : ''].filter(Boolean).join(' ')] }
      : given('torre', 560, 'En Zamora robaste a un capitán y a los Cuervos, y los dejaste vivos. En la Torre del Elefante mataste a un hechicero.'),
    { at: 'cuadro-mercenario', title: 'Diez años después', lines: ['Has servido en ejércitos que ya no existen y a reyes que no pagaban. Ahora llevas escudo, y cobras por adelantado.'] },
    { at: 'mapa-mercenario', lines: ['Aquilonia y Cimmeria se disputan la frontera, y los dos reinos buscan espadas. La tuya todavía no es de nadie.'] },
  ];
  return [
    isLived(c, 'mercenario')
      ? { at: 'fortaleza', x: 620, title: 'La fortaleza es tuya', lines: [[
        done.fortaleza === 'spared' ? 'El general Ulmar y la Compañía del Lobo esperan tus órdenes.' : 'El general Ulmar murió en su propio patio, y de la Compañía del Lobo no queda nadie a quien mandar.',
        done.aldea ? (done.aldea === 'spared' ? 'La Loba cobra lejos de aquí, y viva.' : 'En las aldeas se cuenta quién acabó con la Loba.') : '',
        done.puente ? (done.puente === 'spared' ? 'El campeón al que dejaste cruzar no lo ha olvidado.' : 'Al campeón del puente lo encontraron río abajo.') : ''].filter(Boolean).join(' ')] }
      : given('fortaleza', 620, 'Dicen que en la frontera salvaste una aldea, tomaste un puente sin matar a su campeón y te quedaste con la fortaleza y con el general que la guardaba.'),
    { at: 'mapa-rey', title: 'Años después', lines: ['En Tarantia reinaba Numedides, y no lo quería nadie. Murió en su trono, con tus manos en el cuello.'] },
    { at: 'cuadro-corona', title: 'La corona', lines: ['Pesa más que un escudo y no para ningún golpe. Koth junta tropas en el sur, y en palacio se habla bajo.'] },
  ];
}

/** El final: un capítulo por etapa y la última palabra. */
export function ending(c: Campaign): Slide[] {
  const at: Record<StageId, Pick<Slide, 'at' | 'x'>> = { ladron: { at: 'mapa-ladron' }, mercenario: { at: 'mapa-mercenario' }, rey: { at: 'mapa-rey' } };
  return [
    ...saga(c).map((s) => ({ ...at[s.stage], title: s.lived ? s.title : `${s.title}, según dicen`, lines: s.lines })),
    { at: 'cuadro-final', title: `Te llaman «${legend(c)}»`, lines: [LAST_WORD] },
    { at: 'callejon', x: 420, title: 'En otra vida', lines: otherwise(c) },
  ].filter((s) => s.lines.length) as Slide[];
}
