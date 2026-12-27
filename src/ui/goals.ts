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
  salida: { plan: 'Salir de las mazmorras. El sacerdote de Set guarda la puerta', now: 'Sal de las mazmorras', late: 'Vence al sacerdote: guarda la salida', won: 'Estás fuera', failed: 'Sigues dentro' },
  llaves: {
    plan: 'Quitarle las llaves al carcelero, por la espalda o por las malas. Si lo dejas atrás, te vas sin ellas', now: 'Quítale las llaves al carcelero',
    done: 'Tienes las llaves. Abren las rejas y la puerta de madera donde guardan tus cosas', lost: same('Las llaves se quedan atrás. Saldrás con una daga y sin ayuda'), won: 'Las llaves, en tu cinto', failed: 'Te fuiste sin las llaves',
  },
  cosas: {
    plan: 'Con las llaves: recuperar tus armas, tu vino y tu bolsa, tras la puerta de madera', now: 'Recupera tus cosas: la puerta de madera', done: 'Vuelves a llevar lo tuyo. Ahora, a salir',
    lost: same('Tus cosas se quedan atrás. No las verás hasta que salgas'), won: 'Recuperaste tus cosas', failed: 'Saliste con lo puesto',
  },
  presos: {
    plan: 'Con las llaves: abrir las celdas. Cada preso peleará contigo cuando estalle el motín', now: 'Abre las celdas', done: 'No queda nadie encerrado. Cuando se oiga jaleo, vendrán',
    won: 'Las celdas, vacías', failed: 'Quedaron presos dentro',
  },
  corazon: {
    plan: 'Robar el Corazón del Elefante de la mesa de Yara: sin él, no puede hacer copias', now: 'Roba el Corazón del Elefante', late: 'El Corazón está en su mesa: arráncaselo',
    done: 'El Corazón es tuyo. Yara ya no tiene de dónde sacar sus copias', slips: 'Yara está despierto. El Corazón late en la mesa: aguanta ahí con I y se quedará sin copias', won: 'El Corazón es tuyo', failed: 'El Corazón sigue en la torre',
  },
  fuegos: {
    plan: 'Apagar los tres fuegos verdes: levantan a los muertos, y por ellos ve Yara', now: 'Apaga los fuegos verdes', done: 'La torre está a oscuras. Yara no ha visto nada: aún sueña',
    lost: same('Un fuego verde queda encendido. Yara te ha visto venir'), won: 'Los fuegos verdes, apagados', failed: 'Quedaron fuegos encendidos',
  },
  porton: { plan: 'Echar abajo la puerta de la fortaleza', now: 'Tira la puerta', done: 'La puerta ha cedido. ¡Adentro!', won: 'La puerta, en astillas', failed: 'La puerta sigue en pie' },
  catapultas: {
    plan: 'Disparar sus dos catapultas: una deja a la mitad de los arqueros de la muralla y la otra revienta la puerta', now: 'Dispara sus catapultas', done: 'Las dos catapultas han hablado',
    lost: same('Queda una catapulta sin disparar. Ya no hace falta'), won: 'Sus catapultas, contra ellos', failed: 'Quedaron piedras sin tirar',
  },
  muralla: {
    plan: 'Dentro, subir por la escalera a la muralla: quien la tenga manda en las flechas', now: 'Toma la muralla: la escalera del patio', done: 'La muralla es tuya. Cuando Ulmar pida flechas, le caerán a él',
    lost: same('La muralla sigue siendo suya. Ulmar pedirá flechas, y se las darán'), won: 'La muralla, tomada', failed: 'La muralla siguió siendo suya',
  },
  guardia: { plan: 'Aguantar solo tres oleadas, hasta que suban tus Dragones', now: 'Aguanta hasta el relevo', done: 'Tus Dragones han llegado. Ahora mandas tú', won: 'Aguantaste hasta que llegó tu guardia', failed: 'Tu guardia llegó tarde' },
  puertas: {
    plan: 'Atrancar las dos puertas al retroceder: por donde cierres, nadie te saldrá por la espalda', now: 'Atranca las puertas', done: 'Las dos puertas, atrancadas. Solo pueden venir de frente',
    lost: same('Queda una puerta abierta: también vendrán por la espalda'), won: 'Las puertas, atrancadas', failed: 'Quedó una puerta abierta',
  },
  arnes: {
    plan: 'Llegar a tu armadura, en la alcoba, y ponértela a medio asalto: da escudo y más vida', now: 'Ponte tu armadura', done: 'Con la coraza puesta y el escudo al brazo. Que vengan',
    won: 'Armado como un rey', failed: 'La armadura se quedó en su percha',
  },
  altar: { plan: 'Cruzar la llanura y apagar el fuego verde del altar: con él, Tsotha levanta a los muertos', now: 'Apaga el fuego del altar', done: 'El altar está frío. Tsotha ya no puede levantar a nadie', won: 'El altar, apagado', failed: 'El altar sigue ardiendo' },
  fosa: { plan: 'Echar la losa sobre la fosa abierta: mientras no se cierre, salen muertos', now: 'Cierra la fosa: siguen saliendo', done: 'La losa ha caído. De ahí ya no sale nadie', lost: same('La fosa sigue abierta. Lo que salga irá detrás de ti'), won: 'La fosa, cerrada', failed: 'La fosa se quedó abierta' },
  sala: { plan: 'Abrirte paso por tu palacio hasta la sala del trono', now: 'Llega a la sala del trono', done: 'Tu trono, y otro sentado en él', won: 'Llegaste a tu trono', failed: 'No llegaste al trono' },
  leales: { plan: 'Abrir las puertas atrancadas por fuera: detrás hay guardias que no quisieron servir a otro', now: 'Saca a tus guardias leales', done: 'Los leales están contigo', lost: same('Queda gente tuya encerrada. Habrá que seguir sin ellos'), won: 'Los leales, libres', failed: 'Quedaron leales encerrados' },
  clemencia: {
    plan: 'No matar a quien se rinda: son tu propia guardia. Si se corre la voz, los que llame Arpello serán tuyos', now: 'Respeta a quien se rinda',
    lost: same('Has matado a uno que se rendía. Los demás guardias lo han visto: pelearán hasta el final'), won: 'Nadie que se rindiera murió', failed: 'Mataste a quien se rendía',
  },
  rostro: {
    plan: '', now: 'Destapa el escudo, junto al trono', done: 'El bronce no miente: eso que se sienta en tu trono no es un hombre', lost: same('La máscara ha caído sola. El escudo ya no hace falta'),
    won: 'Le enseñaste su propia cara', failed: 'El escudo siguió tapado',
  },
  jefe: { plan: '', now: 'Vence al jefe', won: '', failed: '' },
};

/** Lo que en algún sitio se dice de otra manera. */
const LOCAL: Partial<Record<Level['id'], Partial<Record<GoalId, Partial<Words>>>>> = {
  shamu: { hombres: { plan: 'Que no caigan más de cuatro de los tuyos: Tsotha también levanta a tus muertos', lost: same('Demasiados caídos. En las aldeas sabrán el número') } },
};
const wordsOf = (id: Level['id'], goal: GoalId): Words => ({ ...WORDS[goal], ...LOCAL[id]?.[goal] });

const BOSS: Partial<Record<Level['id'], string>> = { caravana: 'Vence a El Tuerto', aldea: 'Vence a La Loba', shamar: 'Vence a Strabonus', callejon: 'Vence al capitán', puente: 'Vence a su campeón', foso: 'Vence al simio gris', torre: 'Acaba con Yara', fortaleza: 'Vence al general Ulmar', alcoba: 'Vence a Ascalante', shamu: 'Acaba con Tsotha-lanti', trono: 'Echa a Arpello de tu trono' };

/** Lo que se dice nada más entrar. */
const START: Partial<Record<Level['id'], Way>> = {
  caravana: ['Al final del campamento, en un carro, está la paga. Lo que brilla se registra con I', 'Al final del campamento, en un carro, está la paga. Lo que brilla se registra con Agarrar'],
  callejon: ['El capitán de la Guardia lleva encima una bolsa que no es suya. Lo que brilla se registra con I', 'El capitán de la Guardia lleva encima una bolsa que no es suya. Lo que brilla se registra con Agarrar'],
  puente: same('Al otro lado espera su campeón. Fíjate en el pretil: por donde está roto se cae al río'),
  foso: same('Cuatro rondas. La grada paga por ver cosas distintas: no repitas siempre el mismo golpe'),
  mazmorras: ['Tu celda se ha quedado abierta. El carcelero, ahí delante, lleva las llaves al cinto: llega agachado con L y quítaselas con I', 'Tu celda se ha quedado abierta. El carcelero, ahí delante, lleva las llaves al cinto: llega agachado con Bloquear y quítaselas con Agarrar'],
  torre: ['El Corazón del Elefante está arriba. Yara mira por los fuegos verdes: apágalos con I, y a oscuras no te verán', 'El Corazón del Elefante está arriba. Yara mira por los fuegos verdes: apágalos con Agarrar, y a oscuras no te verán'],
  fortaleza: ['Las catapultas son suyas, pero están cargadas. Cuando limpies el campamento, dales la vuelta con I', 'Las catapultas son suyas, pero están cargadas. Cuando limpies el campamento, dales la vuelta con Agarrar'],
  alcoba: ['Vienen a matarte en tu cama. La puerta que tienes detrás: atráncala con I, y por ahí no entrará nadie', 'Vienen a matarte en tu cama. La puerta que tienes detrás: atráncala con Agarrar, y por ahí no entrará nadie'],
  shamu: ['Al otro lado de la llanura arde un altar verde: de ahí saca Tsotha su fuerza. Con O das órdenes a los tuyos', 'Al otro lado de la llanura arde un altar verde: de ahí saca Tsotha su fuerza. Con Orden mandas a los tuyos'],
  trono: same('Son tu propia guardia, y muchos pelean por miedo. A quien se rinda, déjalo vivir: los demás miran'),
  aldea: same('Te pagan por el granero, al otro lado de la aldea. La flecha dice dónde queda'),
  shamar: same('Ese hombre lleva tu estandarte. Que llegue vivo a la puerta: la muralla lo está esperando'),
};
/** Lo que se dice al retomar o repetir una pelea, si el tramo lo pide. */
export function startNotice(w: World, touch: boolean): string {
  return w.encounter === 0 && w.setup.marks.length === 0 ? START[w.level.id]?.[touch ? 1 : 0] ?? '' : '';
}

const steps = (w: World, x: number): string => { const n = Math.round(Math.abs(x - w.hero.x) / 40); return n > 8 ? `, a ${n} pasos ${x > w.hero.x ? '→' : '←'}` : ''; };

/** Cómo está la grada, en una palabra. */
const crowdMood = (k: number): string => `: ${k < 0.12 ? 'se aburre' : k < 0.3 ? 'mira' : k < 0.65 ? 'jalea' : k < 1 ? 'ruge' : 'en pie'}`;

export interface Line { id: GoalId; main: boolean; state: GoalState; text: string; bar?: number; hot?: boolean }

function lineOf(w: World, g: GoalNow): Line {
  const t = wordsOf(w.level.id, g.id);
  let text = g.id === 'jefe' ? BOSS[w.level.id] ?? t.now : g.late && t.late ? t.late : t.now;
  const hot = (g.id === 'granero' || g.id === 'puerta') && (w.ward?.fire ?? 0) > 0.5;
  if (g.state === 'lost') text = t.failed;
  else if (g.state === 'done') text = t.won || text;
  else if (g.id === 'rondas') text += ` ${g.count![0]} de ${g.count![1]}`;
  else if (g.id === 'publico') text += crowdMood(g.bar!);
  else if (g.id === 'porton') text += `: ${Math.ceil(g.bar! * 100)} %${steps(w, g.at!.x)}`;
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
  const t = wordsOf(w.level.id, id);
  if (id === 'corazon' && state === 'late') return marked(w, 'corazon') ? '' : touch ? t.slips!.replace('con I', 'con Agarrar') : t.slips!;
  return (state === 'done' ? t.done : state === 'late' ? ((id === 'paga' ? w.encounter > 0 && isStashed(w) : marked(w, 'paso')) ? t.slips : '') : t.lost?.[touch ? 1 : 0]) ?? '';
}

/** Lista para el mapa. */
export const planOf = (level: Level): { main: boolean; text: string }[] => (level.goals ?? []).map((g) => ({ main: g.main === true, text: g.id === 'jefe' ? BOSS[level.id] ?? '' : wordsOf(level.id, g.id).plan })).filter((g) => g.text);

/** De la gente se dice cuántos cayeron: «0 de 4» junto a «vuelve» parecería que no volvió nadie. */
const menBack = (won: boolean, t: { won: string; failed: string }, gone: number): string =>
  won && gone === 0 ? 'Tu gente vuelve entera' : `${won ? t.won : t.failed} (${gone} ${gone === 1 ? 'caído' : 'caídos'})`;

/** Cómo quedó cada cosa, para la pantalla del botín. */
export const resultsOf = (w: World): { state: GoalState; text: string }[] => goalsOf(w).filter((g) => g.id !== 'jefe').map((g) => ({
  state: g.state === 'done' ? 'done' : 'lost',
  text: g.id === 'hombres' && g.count ? menBack(g.state === 'done', wordsOf(w.level.id, g.id), g.count[0]) : wordsOf(w.level.id, g.id)[g.state === 'done' ? 'won' : 'failed'] + (g.count && g.id !== 'rondas' && g.id !== 'cuerno' && g.id !== 'guardia' ? ` (${g.count[0]} de ${g.count[1]})` : g.bar !== undefined && (g.id === 'granero' || g.id === 'puerta') ? `, al ${Math.ceil(g.bar * 100)} %` : g.id === 'paga' && !marked(w, 'paga') ? '. Se la quitaste a El Tuerto' : g.id === 'corazon' && !marked(w, 'corazon') ? '. Lo cogiste al final' : g.id === 'altar' && !marked(w, 'altar') ? '. Se apagó con él' : ''),
}));
