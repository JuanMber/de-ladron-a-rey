import type { Level } from '../sim/levels';
import { goalsOf, holdsLine, isPlanted, isStashed, marked, type GoalNow } from '../sim/goals';
import type { GoalId, GoalState, World } from '../sim/types';

/** Los objetivos, en palabras: en el mapa, al entrar, en el marcador, cuando cambian y al repartir el botín. */

type Way = readonly [keys: string, touch: string];
const same = (t: string): Way => [t, t];

interface Words {
  /** En el mapa: qué se pide y, si es secundario, qué se saca. */
  plan: string;
  /** En el marcador. `late`, cuando se ha complicado. */
  now: string;
  late?: string;
  /** Al cumplirse, al perderse y al complicarse, en plena partida. */
  done?: string;
  lost?: Way;
  slips?: string;
  /** Al hacer cuentas. */
  won: string;
  failed: string;
}

const WORDS: Record<GoalId, Words> = {
  paga: {
    plan: 'Robar la paga: está en un cofre, en el último carro del campamento', now: 'Roba la paga del último carro', late: 'El Tuerto tiene la paga: quítasela',
    done: 'La paga es tuya, y el cofre estaba sin abrir. Queda El Tuerto', slips: 'Te han oído y se llevan el cofre. Ahora la paga la guarda El Tuerto', won: 'La paga es tuya', failed: 'La paga se queda allí',
  },
  sacos: { plan: 'Registrar lo que brilla por el camino: oro suelto', now: 'Registra lo que brilla', done: 'No queda nada por registrar', won: 'No dejaste nada por registrar', failed: 'Quedó botín por registrar' },
  sigilo: {
    plan: 'Que nadie dé la voz: si no te oyen, los siguientes seguirán durmiendo', now: 'Que nadie dé la voz', done: 'Nadie te ha oído. El Tuerto ni se imagina que estás aquí',
    lost: same('Han dado la voz: los siguientes te esperan de pie'), won: 'Nadie dio la voz', failed: 'Dieron la voz',
  },
  granero: { plan: 'Que el granero no arda: si llega a cero, se acabó', now: 'Granero', won: 'El granero sigue en pie', failed: 'El granero ha ardido' },
  antorchas: {
    plan: 'Parar en el camino a los de las antorchas, antes de que lleguen al granero', now: 'Que no pase ninguna antorcha', done: 'Ninguna antorcha ha pasado: el granero está entero',
    lost: ['Se te ha escapado una antorcha. El granero ya arde: corre y apágalo con I', 'Se te ha escapado una antorcha. El granero ya arde: corre y apágalo con Agarrar'], won: 'Ninguna antorcha pasó', failed: 'Una antorcha llegó al granero',
  },
  puerta: { plan: 'Que la puerta no arda: si cae, cae la ciudad', now: 'Puerta', won: 'La puerta aguanta', failed: 'La puerta ha ardido' },
  estandarte: {
    plan: 'Llevar entero al portaestandarte hasta la puerta: con el estandarte clavado, la muralla tira contigo', now: 'Lleva el estandarte a la puerta',
    done: 'El estandarte está clavado. Manda aguantar a su lado y la muralla tirará contigo', lost: same('Ha caído el estandarte. La muralla no sabrá a quién seguir: la puerta es cosa vuestra'), won: 'El estandarte ondea en la puerta', failed: 'El estandarte se quedó en el camino',
  },
  bolsa: {
    plan: 'Robar la bolsa del capitán, al final del callejón', now: 'Roba la bolsa del capitán, por la espalda', late: 'El capitán lleva la bolsa: quítasela',
    done: 'La bolsa es tuya, y él aún busca la espada. Pega ahora', slips: 'El capitán ya sabe que vienes: te espera con la bolsa al cinto', won: 'La bolsa es tuya', failed: 'La bolsa se queda allí',
  },
  aviso: {
    plan: 'Que nadie avise al capitán: si no te espera, estará de espaldas', now: 'Que nadie avise al capitán', done: 'Nadie ha avisado. El capitán está de espaldas, contando la bolsa',
    lost: same('Se te ha escapado. El capitán te espera con los suyos'), won: 'Nadie avisó al capitán', failed: 'El capitán estaba avisado',
  },
  orilla: { plan: 'Cruzar el puente y tomar la otra orilla', now: 'Toma la otra orilla', won: 'El puente es tuyo', failed: 'No llegaste a cruzar' },
  cuerno: {
    plan: 'Callar el cuerno: mientras suene, caerán flechas', now: 'Calla al del cuerno. Toques', done: 'Se acabó el cuerno, y con él las flechas',
    lost: same('Tercer toque: les llega ayuda por tu espalda'), won: 'El cuerno, callado a tiempo', failed: 'El cuerno sonó tres veces',
  },
  rio: { plan: 'Tirar a tres al río por los boquetes del pretil. Quien cae se lleva sus monedas', now: 'Tira enemigos al río', done: 'Tres al río. Los demás se lo piensan', won: 'Al río con ellos', failed: 'Pocos cayeron al río' },
  hombres: {
    plan: 'Que no caigan más de dos de los que luchan contigo', now: 'Caídos de los tuyos', lost: same('Demasiados caídos. Los que te pagan lo descontarán'), won: 'Tu gente vuelve casi entera', failed: 'Cayeron demasiados de los tuyos',
  },
  rondas: { plan: 'Aguantar cuatro rondas en la arena', now: 'Ronda', done: 'Última ronda. Se abre la reja grande', won: 'Aguantaste todas las rondas', failed: 'No aguantaste las rondas' },
  publico: {
    plan: 'Ganarte al público: le gusta la variedad y tira regalos. Si se aburre, suelta otro lobo', now: 'Público', done: 'La grada en pie. La bolsa de las apuestas es tuya',
    won: 'La grada, en pie', failed: 'La grada no llegó a ponerse en pie',
  },
  cautivo: {
    plan: 'Decidir qué haces con el cautivo que pelea a la fuerza', now: 'El cautivo se ha rendido: déjalo ir o remátalo',
    lost: same('Has matado al cautivo, y la grada ruge. Para lo que venga, estás solo'), won: 'El cautivo vive', failed: 'El cautivo murió para divertir a la grada',
  },
  jefe: { plan: '', now: 'Vence al jefe', won: '', failed: '' },
};

const BOSS: Partial<Record<Level['id'], string>> = { caravana: 'Vence a El Tuerto', aldea: 'Vence a La Loba', shamar: 'Vence a Strabonus', callejon: 'Vence al capitán', puente: 'Vence a su campeón', foso: 'Vence al simio gris' };

/** Lo que se dice nada más entrar. */
const START: Partial<Record<Level['id'], Way>> = {
  caravana: ['Al final del campamento, en un carro, está la paga. Lo que brilla se registra con I', 'Al final del campamento, en un carro, está la paga. Lo que brilla se registra con Agarrar'],
  callejon: ['El capitán de la Guardia lleva encima una bolsa que no es suya. Lo que brilla se registra con I', 'El capitán de la Guardia lleva encima una bolsa que no es suya. Lo que brilla se registra con Agarrar'],
  puente: same('Al otro lado espera su campeón. Fíjate en el pretil: por donde está roto se cae al río'),
  foso: same('Cuatro rondas. La grada paga por ver cosas distintas: no repitas siempre el mismo golpe'),
  aldea: same('Te pagan por el granero, al otro lado de la aldea. La flecha dice dónde queda'),
  shamar: same('Ese hombre lleva tu estandarte. Que llegue vivo a la puerta: la muralla lo está esperando'),
};
/** Lo que se dice al retomar o repetir una pelea, si el tramo lo pide. */
export function startNotice(w: World, touch: boolean): string {
  return w.encounter === 0 && w.setup.marks.length === 0 ? START[w.level.id]?.[touch ? 1 : 0] ?? '' : '';
}

const steps = (w: World, x: number): string => { const n = Math.round(Math.abs(x - w.hero.x) / 40); return n > 8 ? `, a ${n} pasos ${x > w.hero.x ? '→' : '←'}` : ''; };

/** Cómo está la grada, en una palabra. */
const crowdMood = (k: number): string => `: ${k < 0.12 ? 'se aburre' : k < 0.3 ? 'mira' : k < 0.65 ? 'jalea' : k < 1 ? 'ruge' : 'en pie'}`;

export interface Line { id: GoalId; main: boolean; state: GoalState; text: string; bar?: number; hot?: boolean }

function lineOf(w: World, g: GoalNow): Line {
  const t = WORDS[g.id];
  let text = g.id === 'jefe' ? BOSS[w.level.id] ?? t.now : g.late && t.late ? t.late : t.now;
  const hot = (g.id === 'granero' || g.id === 'puerta') && (w.ward?.fire ?? 0) > 0.5;
  if (g.state === 'lost') text = t.failed;
  else if (g.state === 'done') text = t.won || text;
  else if (g.id === 'rondas') text += ` ${g.count![0]} de ${g.count![1]}`;
  else if (g.id === 'publico') text += crowdMood(g.bar!);
  else if (g.count) text += `: ${g.count[0]} de ${g.count[1]}`;
  else if (g.id === 'granero' || g.id === 'puerta') text += `${hot ? ' ardiendo' : ''}: ${Math.ceil(g.bar! * 100)} %${g.at ? steps(w, g.at.x) : ''}`;
  else if (g.at) text += steps(w, g.at.x);
  return { id: g.id, main: g.main, state: g.state, text, ...(g.bar !== undefined && g.state === 'open' && { bar: g.bar }), ...(hot && { hot }) };
}
export const linesOf = (w: World): Line[] => goalsOf(w).map((g) => lineOf(w, g));

/** Y lo que más pide ahora el objetivo en marcha, para el marcador del rey. */
export function wallWord(w: World): string {
  if (!isPlanted(w) || w.phase !== 'fight') return '';
  return holdsLine(w) ? 'La muralla tira contigo' : w.allies.some((f) => !f.bearer && f.hp > 0) ? 'Muralla: manda aguantar junto al estandarte' : 'Muralla: aguanta tú junto al estandarte';
}

/** Lo que se dice cuando un objetivo cambia. Los principales de la última pelea los cuenta el botín. */
export function goalNews(w: World, id: GoalId, state: GoalState | 'late', touch: boolean): string {
  if (w.phase === 'choice' || w.phase === 'end') return '';
  const t = WORDS[id];
  return (state === 'done' ? t.done : state === 'late' ? ((id === 'paga' ? w.encounter > 0 && isStashed(w) : marked(w, 'paso')) ? t.slips : '') : t.lost?.[touch ? 1 : 0]) ?? '';
}

/** Lista para el mapa. */
export const planOf = (level: Level): { main: boolean; text: string }[] => (level.goals ?? []).map((g) => ({ main: g.main === true, text: g.id === 'jefe' ? BOSS[level.id] ?? '' : WORDS[g.id].plan })).filter((g) => g.text);

/** Cómo quedó cada cosa, para la pantalla del botín. */
export const resultsOf = (w: World): { state: GoalState; text: string }[] => goalsOf(w).filter((g) => g.id !== 'jefe').map((g) => ({
  state: g.state === 'done' ? 'done' : 'lost',
  text: (g.state === 'done' ? WORDS[g.id].won : WORDS[g.id].failed) + (g.count && g.id !== 'rondas' && g.id !== 'cuerno' ? ` (${g.count[0]} de ${g.count[1]})` : g.bar !== undefined && (g.id === 'granero' || g.id === 'puerta') ? `, al ${Math.ceil(g.bar * 100)} %` : g.id === 'paga' && !marked(w, 'paga') ? '. Se la quitaste a El Tuerto' : ''),
}));
