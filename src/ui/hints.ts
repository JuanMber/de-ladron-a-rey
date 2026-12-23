import type { LevelId } from '../sim/levels';

/** Un consejo por encuentro: [con teclado, con pantalla táctil]. */
type Hint = readonly [keys: string, touch: string];

const SNEAK: Hint = ['Mantén L para ir agachado. Por la espalda, I les roba la bolsa', 'Mantén Bloquear para ir agachado. Por la espalda, Agarrar les roba la bolsa'];

const HINTS: Record<LevelId, readonly (Hint | null)[]> = {
  callejon: [
    ['Cuando el arma brille, bloquea con L o esquiva con Espacio', 'Cuando el arma brille, bloquea o esquiva'],
    ['A los heridos, agárralos con I y remátalos: los demás lo verán', 'A los heridos, agárralos y remátalos: los demás lo verán'],
    ['El acero ligero rebota en el escudo. Rómpelo con el golpe pesado, K', 'El acero ligero rebota en el escudo. Rómpelo con el golpe pesado'],
    ['Vigila tu aliento: quien se agota, cae', 'Vigila tu aliento: quien se agota, cae'],
    ['Brillo rojo: no lo pares, esquívalo', 'Brillo rojo: no lo pares, esquívalo'],
  ],
  caravana: [
    SNEAK,
    ['Las flechas se paran de frente. Ve a por el arquero', 'Las flechas se paran de frente. Ve a por el arquero'],
    ['El ojo sobre su cabeza dice cuánto les falta para verte', 'El ojo sobre su cabeza dice cuánto les falta para verte'],
    null,
    ['El Tuerto lanza cuchillos de lejos y llama a los suyos', 'El Tuerto lanza cuchillos de lejos y llama a los suyos'],
  ],
  mazmorras: [
    SNEAK,
    ['La daga es corta y rápida. Remata antes que la espada', 'La daga es corta y rápida. Remata antes que la espada'],
    ['Los muertos se levantan. Acábalos con K o rematándolos', 'Los muertos se levantan. Acábalos con el golpe pesado o rematándolos'],
    null,
    ['El suelo avisa antes de morder: apártate', 'El suelo avisa antes de morder: apártate'],
  ],
  torre: [
    SNEAK,
    null,
    null,
    ['Su magia no se bloquea: esquívala. Las copias se deshacen al tocarlas', 'Su magia no se bloquea: esquívala. Las copias se deshacen al tocarlas'],
  ],
};

export const hintFor = (id: LevelId, encounter: number, touch: boolean): string => HINTS[id][encounter]?.[touch ? 1 : 0] ?? '';
export const wineHint = (touch: boolean): string => (touch ? 'Un trago de vino cura. Muchos seguidos emborrachan' : 'Q: un trago de vino cura. Muchos seguidos emborrachan');

export const KNEELING: Record<LevelId, readonly [title: string, text: string]> = {
  callejon: ['El capitán está de rodillas', ''],
  caravana: ['El Tuerto está de rodillas', ''],
  mazmorras: ['El sacerdote suplica por su vida', ''],
  torre: ['El hechicero está de rodillas', 'Mientras respire, su magia sigue.'],
};
