import type { LevelId } from '../sim/levels';
import { ITEMS } from '../sim/tuning';
import { inShade } from '../sim/chores';
import { isBare } from '../sim/goals';
import type { Hurt, ItemId, Lesson, LessonId, World } from '../sim/types';

/** Un consejo por encuentro: [con teclado, con pantalla táctil]. */
type Hint = readonly [keys: string, touch: string];

const SNEAK: Hint = ['La luz del suelo es lo que ven. Mantén L para ir agachado y, por la espalda, róbales con I', 'La luz del suelo es lo que ven. Mantén Bloquear para ir agachado y, por la espalda, róbales con Agarrar'];

const HINTS: Record<LevelId, readonly (Hint | null)[]> = {
  callejon: [
    ['Cuando el arma brille, bloquea con L o esquiva con Espacio', 'Cuando el arma brille, bloquea o esquiva'],
    ['Los de la daga te cruzan para pincharte por detrás. Gírate en cuanto pasen, y se quedarán vendidos', 'Los de la daga te cruzan para pincharte por detrás. Gírate en cuanto pasen, y se quedarán vendidos'],
    ['Están de espaldas. Agachado, con L, no te oyen: róbales con I o pasa pegado a los portales, a oscuras', 'Están de espaldas. Agachado, con Bloquear, no te oyen: róbales con Agarrar o pasa pegado a los portales, a oscuras'],
    ['El acero ligero rebota en el escudo. Rómpelo con K, o de un salto: Espacio y enseguida K', 'El acero ligero rebota en el escudo. Rómpelo con Pesado, o de un salto: Esquivar y enseguida Pesado'],
    ['Brillo rojo: no lo pares, esquívalo', 'Brillo rojo: no lo pares, esquívalo'],
  ],
  caravana: [
    SNEAK,
    ['Arqueros por los dos lados. Si te arrimas saltan atrás: llévalos contra el borde, que ahí no pueden', 'Arqueros por los dos lados. Si te arrimas saltan atrás: llévalos contra el borde, que ahí no pueden'],
    ['El ojo dice cuánto les falta para verte; la flecha, que van a darse la vuelta', 'El ojo dice cuánto les falta para verte; la flecha, que van a darse la vuelta'],
    ['Detrás de estos está el cofre. Primero el bruto; el arquero tarda en acercarse', 'Detrás de estos está el cofre. Primero el bruto; el arquero tarda en acercarse'],
    ['Primero su arquero. Si no, te tendrán a tiro los dos', 'Primero su arquero. Si no, te tendrán a tiro los dos'],
  ],
  mazmorras: [
    ['Ese es el carcelero. Llega a su espalda agachado, con L, y quítale las llaves con I', 'Ese es el carcelero. Llega a su espalda agachado, con Bloquear, y quítale las llaves con Agarrar'],
    ['Tus cosas están tras la puerta de madera. Ábrela cuando el que pasea se aleje: lo empezado no se pierde. Si no te oyen, no despertarán a los muertos', 'Tus cosas están tras la puerta de madera. Ábrela cuando el que pasea se aleje: lo empezado no se pierde. Si no te oyen, no despertarán a los muertos'],
    ['Los muertos se levantan: acábalos con K. Y al cultista que rece, dale antes de que termine', 'Los muertos se levantan: acábalos con el golpe pesado. Y al cultista que rece, dale antes de que termine'],
    ['Un bruto y dos por los lados. Aquí es donde vendrían bien unos amigos', 'Un bruto y dos por los lados. Aquí es donde vendrían bien unos amigos'],
    ['Las serpientes van en línea: sal hacia arriba o hacia abajo. Y no lo dejes rezar', 'Las serpientes van en línea: sal hacia arriba o hacia abajo. Y no lo dejes rezar'],
  ],
  torre: [
    SNEAK,
    ['Mientras arda el fuego verde, los muertos se levantan una y otra vez. Hazte sitio y apágalo con I', 'Mientras arda el fuego verde, los muertos se levantan una y otra vez. Hazte sitio y apágalo con Agarrar'],
    ['Otro fuego verde. Si no lo apagas, pondrá en pie a los que caigan', 'Otro fuego verde. Si no lo apagas, pondrá en pie a los que caigan'],
    ['Cuando su sombra te busque, apártate. Abajo se la puede herir', 'Cuando su sombra te busque, apártate. Abajo se la puede herir'],
    ['Su magia no se bloquea: esquívala. Y de tres Yaras, solo uno pisa el suelo de verdad', 'Su magia no se bloquea: esquívala. Y de tres Yaras, solo uno pisa el suelo de verdad'],
  ],
  aldea: [
    ['Ahora llevas escudo. Con L levantado, J da un empellón que abre guardias', 'Ahora llevas escudo. Bloquear y luego Ligero da un empellón que abre guardias'],
    ['Los de la llama no se paran a pelear: van al granero. Córtales el paso antes que a los demás', 'Los de la llama no se paran a pelear: van al granero. Córtales el paso antes que a los demás'],
    ['Un golpe aparta al de la antorcha. Y el fuego se apaga: de pie ante el granero, I', 'Un golpe aparta al de la antorcha. Y el fuego se apaga: de pie ante el granero, Agarrar'],
    ['Vienen por los dos lados. Si el granero arde, apágalo en cuanto tengas un respiro', 'Vienen por los dos lados. Si el granero arde, apágalo en cuanto tengas un respiro'],
    ['Brenna te cruza y pega por detrás. Y llama a sus lobos cuando sangra', 'Brenna te cruza y pega por detrás. Y llama a sus lobos cuando sangra'],
  ],
  puente: [
    ['El empellón abre a los que se cubren: L y J', 'El empellón abre a los que se cubren: Bloquear y Ligero'],
    ['El pretil está roto: junto al boquete, un golpe pesado, un empellón o un lanzamiento los manda al río', 'El pretil está roto: junto al boquete, Pesado, un empellón o un lanzamiento los manda al río'],
    ['El de atrás pide flechas con el cuerno. Ve a por él: un golpe a tiempo le corta el toque', 'El de atrás pide flechas con el cuerno. Ve a por él: un golpe a tiempo le corta el toque'],
    ['Brillo rojo: no lo pares, esquívalo', 'Brillo rojo: no lo pares, esquívalo'],
  ],
  foso: [
    ['Los lobos saltan de lejos. Páralos con el escudo y pega después', 'Los lobos saltan de lejos. Páralos con el escudo y pega después'],
    ['El del hacha es un cautivo: pelea porque le obligan. Vencido, tú decides', 'El del hacha es un cautivo: pelea porque le obligan. Vencido, tú decides'],
    null,
    ['El simio embiste a ciegas. Que se encuentre la empalizada, no a ti', 'El simio embiste a ciegas. Que se encuentre la empalizada, no a ti'],
  ],
  fortaleza: [
    null,
    null,
    ['Detrás de ti tienes otra catapulta: I, y revienta la puerta. O a golpes pesados, con K', 'Detrás de ti tienes otra catapulta: Agarrar, y revienta la puerta. O a golpes pesados'],
    ['Tiran desde arriba. Hazte sitio y sube por la escalera con I: arriba no te alcanzan', 'Tiran desde arriba. Hazte sitio y sube por la escalera con Agarrar: arriba no te alcanzan'],
    ['Ulmar señala dónde han de caer las flechas. Que sea donde está él', 'Ulmar señala dónde han de caer las flechas. Que sea donde está él'],
  ],
  alcoba: [
    ['No tienes escudo: aquí se para con la espada y se esquiva', 'No tienes escudo: aquí se para con la espada y se esquiva'],
    ['Cuando caigan estos, atranca también esa puerta', 'Cuando caigan estos, atranca también esa puerta'],
    ['Tu armadura está en la percha. Tarda en abrocharse: ve a ratos, con I. Lo hecho no se pierde', 'Tu armadura está en la percha. Tarda en abrocharse: ve a ratos, con Agarrar. Lo hecho no se pierde'],
    ['Ya no estás solo. Con O das órdenes: Conmigo, Cargad, Aguantad', 'Ya no estás solo. Con Orden mandas: Conmigo, Cargad, Aguantad'],
  ],
  shamar: [
    ['O manda a los tuyos. Aguantad: el estandarte, en medio de la línea. Cargad: pegan más, pero lo dejan solo', 'Orden manda a los tuyos. Aguantad: el estandarte, en medio de la línea. Cargad: pegan más, pero lo dejan solo'],
    ['Quien cae no vuelve, y vienen por los dos lados. No dejes solo al del estandarte', 'Quien cae no vuelve, y vienen por los dos lados. No dejes solo al del estandarte'],
    ['Aguantad entre las dos rayas: O hasta que se planten. Los que están junto a la puerta van apagando el fuego', 'Aguantad entre las dos rayas: Orden hasta que se planten. Los que están junto a la puerta van apagando el fuego'],
    ['El acero rebota en el hierro. Agriétalo con K, o hazle fallar junto a la muralla', 'El acero rebota en el hierro. Agriétalo con el golpe pesado, o hazle fallar junto a la muralla'],
    ['Strabonus pide más antorchas cuando sangra. Vigila la puerta', 'Strabonus pide más antorchas cuando sangra. Vigila la puerta'],
  ],
  shamu: [
    null,
    ['Las flechas son de sus arqueros. Manda Cargad con O y los tuyos irán a por ellos', 'Las flechas son de sus arqueros. Manda Cargad con Orden y los tuyos irán a por ellos'],
    ['Salen de esa fosa. Que los tuyos aguanten, y tú echa la losa encima con I', 'Salen de esa fosa. Que los tuyos aguanten, y tú echa la losa encima con Agarrar'],
    ['Mientras arda el altar, los muertos no paran. Hazte sitio y apágalo con I', 'Mientras arda el altar, los muertos no paran. Hazte sitio y apágalo con Agarrar'],
  ],
  trono: [
    null,
    ['Dos brutos. Tras esa puerta hay guardias tuyos: ábrela con I y pelearán contigo', 'Dos brutos. Tras esa puerta hay guardias tuyos: ábrela con Agarrar y pelearán contigo'],
    null,
    ['Arpello carga desde lejos. Y algo brilla bajo un paño, junto al trono', 'Arpello carga desde lejos. Y algo brilla bajo un paño, junto al trono'],
  ],
};

/** Con el campamento sin avisar, lo que conviene es otra cosa. Del primer grupo dormido ya avisa `DOZING`. */
const ASLEEP: Partial<Record<LevelId, readonly (Hint | null)[]>> = {
  callejon: [
    null,
    null,
    null,
    ['Dos duermen y uno ronda. Si se da la vuelta, métete en un portal, agachado, y espera', 'Dos duermen y uno ronda. Si se da la vuelta, métete en un portal, agachado, y espera'],
    ['El capitán está de espaldas. Llega agachado y quítale la bolsa con I, o empieza tú la pelea', 'El capitán está de espaldas. Llega agachado y quítale la bolsa con Agarrar, o empieza tú la pelea'],
  ],
  mazmorras: [
    null,
    null,
    ['Rezan, y los muertos siguen quietos. Hay una celda entre los dos', 'Rezan, y los muertos siguen quietos. Hay una celda entre los dos'],
  ],
  torre: [
    null,
    null,
    null,
    null,
    ['Yara sueña con el loto. No corras: pasa agachado y coge el Corazón, o empieza tú la pelea', 'Yara sueña con el loto. No corras: pasa agachado y coge el Corazón, o empieza tú la pelea'],
  ],
  caravana: [
    null,
    null,
    ['La sombra de los carros esconde. Si alguien se da la vuelta, agáchate en ella y espera', 'La sombra de los carros esconde. Si alguien se da la vuelta, agáchate en ella y espera'],
    ['El cofre está en ese carro, y el que pasea vuelve. Lo que lleves abierto no se pierde: escóndete y sigue', 'El cofre está en ese carro, y el que pasea vuelve. Lo que lleves abierto no se pierde: escóndete y sigue'],
    ['El Tuerto está de espaldas. El primer golpe puede ser tuyo', 'El Tuerto está de espaldas. El primer golpe puede ser tuyo'],
  ],
};
/** Si de los que duermen aquí ya se dice algo propio. */
export const hasDream = (id: LevelId, encounter: number): boolean => !!ASLEEP[id]?.[encounter];
export const hintFor = (id: LevelId, encounter: number, touch: boolean, asleep = false): string => ((asleep && ASLEEP[id]) || HINTS[id])[encounter]?.[touch ? 1 : 0] ?? '';

/** La primera pelea, lección a lección: qué hacer, qué cambiar si no sale y qué se dice cuando sale. */
const SCHOOL: Record<LessonId, { ask: Hint; again?: Hint; good: string }> = {
  move: { ask: ['Un guardia corta el paso. Ve hacia él con W A S D', 'Un guardia corta el paso. Ve hacia él con la palanca'], good: '' },
  light: { ask: ['Golpe ligero, rápido: J. Dale dos veces', 'Golpe ligero, rápido. Dale dos veces'], good: 'Eso es' },
  heavy: { ask: ['Golpe pesado: K. Tarda más, pero tumba', 'Golpe pesado. Tarda más, pero tumba'], good: 'Al suelo' },
  block: {
    ask: ['Ahora pega él. Cuando su aro arda, mantén L de cara a él', 'Ahora pega él. Cuando su aro arda, mantén Bloquear de cara a él'],
    again: ['Antes: L en cuanto levante el arma, y no la sueltes hasta que dé', 'Antes: Bloquear en cuanto levante el arma, y sin soltar hasta que dé'], good: '',
  },
  counter: {
    ask: ['Parado. Se ha quedado abierto: contesta ya con J', 'Parado. Se ha quedado abierto: contesta ya con Ligero'],
    again: ['Para con L, suelta y pega enseguida con J', 'Para, suelta y pega enseguida con Ligero'], good: 'Buena réplica',
  },
  dodge: {
    ask: ['Aro rojo: ese golpe tumba. No lo pares, rueda con Espacio', 'Aro rojo: ese golpe tumba. No lo pares, dale a Esquivar'],
    again: ['Rueda cuando el arma brille, ni antes ni después: Espacio', 'Rueda cuando el arma brille, ni antes ni después'], good: 'Ni te roza',
  },
  roll: { ask: ['De la voltereta se sale cortando: Espacio y enseguida J', 'De la voltereta se sale cortando: Esquivar y enseguida Ligero'], good: 'Así pelea un cimmerio' },
  two: { ask: ['Llega otro. Que no te rodeen: ponlos a los dos del mismo lado', 'Llega otro. Que no te rodeen: ponlos a los dos del mismo lado'], good: 'Ahora solo puede llegarte uno' },
};
export const lessonText = (l: Lesson, touch: boolean): string => { const s = SCHOOL[l.step]; return (l.misses >= 2 && s.again ? s.again : s.ask)[touch ? 1 : 0]; };
export const praise = (step: LessonId): string => SCHOOL[step].good;
export const SKIPPED = 'Los consejos quedan en la pausa, por si acaso';

/** Lo que se cuenta la primera vez que hace falta, y nunca más. */
export type TipId = 'aliento' | 'rematar' | 'espalda' | 'rojo';
const TIPS: Record<TipId, Hint> = {
  aliento: ['Sin aliento ni pegas ni te cubres, y todo duele más. Apártate y respira', 'Sin aliento ni pegas ni te cubres, y todo duele más. Apártate y respira'],
  rematar: ['Apenas se tiene en pie. I lo agarra y otra vez I lo remata: los demás lo verán', 'Apenas se tiene en pie. Agárralo y dale otra vez para rematarlo: los demás lo verán'],
  espalda: ['La guardia solo cubre de frente. Una punta a tu lado avisa del que pega por detrás', 'La guardia solo cubre de frente. Una punta a tu lado avisa del que pega por detrás'],
  rojo: ['El aro rojo tumba. No lo pares: rueda con Espacio', 'El aro rojo tumba. No lo pares: Esquivar'],
};
export const tipText = (id: TipId, touch: boolean): string => TIPS[id][touch ? 1 : 0];

/** Todo lo enseñado, para releerlo en pausa. */
export function tipList(w: World, touch: boolean): string {
  const at = touch ? 1 : 0;
  const rows: string[] = [
    ['Con su aro ardiendo, mantén L de cara a él. Al parar, contesta con J', 'Con su aro ardiendo, mantén Bloquear de cara a él. Al parar, contesta con Ligero'][at]!,
    TIPS.rojo[at], TIPS.espalda[at], 'Si te rodean, muévete hasta tenerlos a todos del mismo lado',
    ['De la voltereta se sale cortando, con J, o de un salto, con K', 'De la voltereta se sale cortando, con Ligero, o de un salto, con Pesado'][at]!,
    TIPS.aliento[at], TIPS.rematar[at], `${wineHint(touch)}${w.wine ? '' : ' (no te queda)'}`,
  ];
  return rows.map((t) => `<li>${t}</li>`).join('');
}

/** Cómo te ha entrado el golpe: en dos palabras, sobre la cabeza y al caer; y qué habría hecho falta. */
export const HURTS: Record<Hurt, { fell: string; tip: Hint }> = {
  front: { fell: 'de frente y sin guardia', tip: ['Cuando el aro arde, el golpe llega: mantén L de cara a él', 'Cuando el aro arde, el golpe llega: mantén Bloquear de cara a él'] },
  back: { fell: 'por la espalda', tip: ['La guardia no cubre la espalda. Muévete hasta tenerlos a todos del mismo lado, o rueda', 'La guardia no cubre la espalda. Muévete hasta tenerlos a todos del mismo lado, o rueda'] },
  open: { fell: 'a medio golpe tuyo', tip: ['Ya tenía el arma en alto. Si ves arder un aro, guarda tu golpe para después', 'Ya tenía el arma en alto. Si ves arder un aro, guarda tu golpe para después'] },
  spent: { fell: 'sin aliento', tip: ['Sin aliento no hay guardia y duele la mitad más. Deja siempre algo en la barra para cubrirte', 'Sin aliento no hay guardia y duele la mitad más. Deja siempre algo en la barra para cubrirte'] },
  magic: { fell: 'con magia', tip: ['La magia no se para con acero: apártate o rueda', 'La magia no se para con acero: apártate o rueda'] },
};
export const REDTIP: Hint = TIPS.rojo;

/** Al despejar un encuentro, un movimiento nuevo: hay sitio para probarlo antes del siguiente. */
const LESSONS: Partial<Record<LevelId, Partial<Record<number, Hint>>>> = {
  callejon: {
    0: ['Tajo al rodar: Espacio y enseguida J. Sales de la voltereta cortando', 'Tajo al rodar: Esquivar y enseguida Ligero. Sales de la voltereta cortando'],
    1: ['Salto con mazazo: Espacio y enseguida K. Caes encima y rompes escudos', 'Salto con mazazo: Esquivar y enseguida Pesado. Caes encima y rompes escudos'],
    2: ['Quien se rinde paga el doble. Ese oro es tuyo aunque huyas a la taberna', 'Quien se rinde paga el doble. Ese oro es tuyo aunque huyas a la taberna'],
  },
  aldea: { 0: ['Molinete: L y K a la vez. Golpeas a los dos lados cuando te rodean', 'Molinete: Bloquear y Pesado. Golpeas a los dos lados cuando te rodean'] },
};
export const lessonFor = (id: LevelId, encounter: number, touch: boolean): string => LESSONS[id]?.[encounter]?.[touch ? 1 : 0] ?? '';
/** Para quien insiste con el golpe ligero contra un escudo. */
export const shieldHint = (touch: boolean): string => (touch ? 'Así no se rompe. Esquivar y enseguida Pesado: de un salto, un solo golpe' : 'Así no se rompe. Espacio y enseguida K: de un salto, un solo golpe');
export const furyHint = (touch: boolean): string => (touch ? 'Furia llena. Grito: los débiles huyen y los tuyos se crecen' : 'Furia llena. F, grito de guerra: los débiles huyen y los tuyos se crecen');
export const itemHint = (id: ItemId, touch: boolean): string => `${ITEMS[id].name}${touch ? '' : ' (E)'}. ${ITEMS[id].hint}`;

/** Los movimientos que ya sabes, para leerlos en pausa. */
export function moveList(w: World, touch: boolean): string {
  const rows: [string, string, string][] = touch ? [] : [
    ['Moverse', 'W A S D', ''], ['Golpe ligero', 'J', ''], ['Golpe pesado, rompe escudos', 'K', ''],
    [w.setup.veteran ? 'Bloquear' : 'Bloquear, o ir agachado', 'L', ''], ['Esquivar', 'Espacio', ''],
    ['Agarrar, robar, registrar, rematar', 'I', ''], ['Beber vino', 'Q', ''],
  ];
  if (w.setup.king) rows.push(['Dar órdenes', 'O', 'Orden']);
  rows.push(['Tajo al rodar', 'Espacio, J', 'Esquivar, Ligero'], ['Salto con mazazo', 'Espacio, K', 'Esquivar, Pesado']);
  if (w.setup.veteran) rows.push(['Molinete', 'L + K', 'Bloquear + Pesado']);
  if (w.setup.veteran && !isBare(w)) rows.push(['Empellón', 'L + J', 'Bloquear + Ligero']);
  if (w.setup.king) rows.push(['Grito de guerra, con la furia llena', 'F', 'Grito']);
  if (w.bag.length) rows.push([ITEMS[w.bag[0]!].name, 'E', ITEMS[w.bag[0]!].short]);
  if (w.bag.length > 1) rows.push(['Cambiar de objeto', 'L + E', `Bloquear + ${ITEMS[w.bag[0]!].short}`]);
  return rows.map(([name, keys, pads]) => `<div><dt>${name}</dt><dd>${touch ? pads : keys}</dd></div>`).join('');
}
/** Cuando Tsotha-lanti pierde la cabeza. */
/** Los presos de las mazmorras, al llegar y al irse. */
export const RIOT = 'El motín: los que has soltado pelean contigo. Que te quiten gente de encima y ve a por el bruto';
export const PARTING = 'Se van por el desagüe. Tú no cabes entre los hierros: tu salida es por encima del sacerdote';
export const CAPTIVE = 'El cautivo se rinde. Si lo dejas en paz, peleará a tu lado en la última ronda. Si lo rematas, la grada rugirá';
/** Se acaba quien tiraba las flechas; y las que Ulmar pide le caen a él. */
export const QUIET = 'Se acabaron las flechas';
export const TURNED = 'Ulmar pide flechas, y la muralla se las da: a él';
export const BATTERED = 'La piedra ha dado en las almenas: arriba quedan la mitad de los arqueros';
export const CLEMENT = 'Arpello llama a la guardia, y la guardia viene a por él. Se ha corrido la voz de quién perdona';
export const HEADLESS = 'La cabeza manda: pégale cuando baje. Si tumbas el cuerpo, bajará a levantarlo';
/** Cuando cae Ascalante y llega lo que Toth-Amón mandó. */
export const FIEND = 'Algo corre por las sombras. No le pegas hasta que salta y aterriza';
/** Cuando Arpello se quita la máscara. */
export const UNMASKED = 'Las escamas paran casi todo. Haz que muerda el suelo y pégale en la cabeza';
export const wineHint = (touch: boolean): string => (touch ? 'Un trago de vino cura. Muchos seguidos emborrachan' : 'Q: un trago de vino cura. Muchos seguidos emborrachan');

/** Los que se han dormido en la guardia. */
export const DOZING: Hint = ['Duermen. No ven nada, pero oyen los pasos: agachado, con L', 'Duermen. No ven nada, pero oyen los pasos: mantén Bloquear'];
/** La primera vez que prende lo que se defiende. */
export const fireHint = (gate: boolean, touch: boolean): string => `${gate ? 'La puerta arde' : 'El granero arde'}, y el fuego sigue comiendo. Apágalo desde delante con ${touch ? 'Agarrar' : 'I'}`;

/** Cuando te cortan el trago: qué ha pasado y qué hacer. */
export const spiltHint = (touch: boolean): string => `Te han cortado el trago. No se ha gastado: apártate y ${touch ? 'vuelve a beber' : 'pulsa Q otra vez'}`;
export const DRUNK = 'Borracho: todo se mece y al andar te vas de lado. Pegar, bloquear y rodar, como siempre. Se pasa solo';
/** Qué dicen los aros del suelo. */
export const RINGS = 'Sin aro, espera su turno, y le puede llegar en cualquier momento. Con aro fino, viene a por ti. Cuando el aro arde, pega';
/** En qué está el héroe, para leerlo cuando no se le ve. */
export function stance(w: World): string {
  const h = w.hero;
  switch (h.state) {
    case 'down': return 'En el suelo';
    case 'stagger': return 'Aturdido';
    case 'drink': return 'Bebiendo';
    case 'block': return 'En guardia';
    case 'sneak': return w.phase === 'prowl' && inShade(w) ? 'Agachado, en la sombra' : 'Agachado';
    case 'toil': return 'Manos a la obra';
    default: return h.exhausted ? 'Sin aliento' : '';
  }
}

const KNEELING: Record<LevelId, readonly [title: string, text: string]> = {
  callejon: ['El capitán está de rodillas', ''],
  caravana: ['El Tuerto está de rodillas', ''],
  mazmorras: ['El sacerdote suplica por su vida', ''],
  torre: ['Yara está de rodillas', 'Mientras respire, su magia sigue.'],
  aldea: ['La Loba está de rodillas', ''],
  puente: ['El caballero de bronce está de rodillas', ''],
  foso: ['El simio gris ya no se levanta', 'La reja de la arena está abierta.'],
  fortaleza: ['El general está de rodillas', 'La Compañía mira qué haces.'],
  alcoba: ['Ascalante está de rodillas', 'Sabe quién más quería tu corona.'],
  shamar: ['Un rey está de rodillas', 'Koth pagaría por él.'],
  shamu: ['Tsotha-lanti busca su cabeza a tientas', 'Mientras se mueva, los muertos no descansan.'],
  trono: ['La Serpiente que Habla baja la cabeza', 'Bajo la corona nunca hubo un hombre. La sala entera mira qué haces.'],
};
/** Lo que se lee ante el jefe caído, y los dos botones. */
export function kneeling(w: World): { title: string; text: string; kill: string; spare: string } {
  const { id } = w.level;
  const [title, text] = id === 'puente' && w.setup.against === 'clanes' ? ['Murtagh está de rodillas', ''] as const : KNEELING[id];
  if (id === 'aldea') return { title, text, kill: 'Rematarla', spare: 'Perdonarla' };
  return { title, text, kill: 'Rematarlo', spare: id === 'foso' ? 'Soltarlo' : 'Perdonarlo' };
}
