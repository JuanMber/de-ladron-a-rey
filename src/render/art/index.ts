/** Láminas pintadas al óleo. Se preparan con `tools/arte.py` y viajan dentro del propio juego. */
const URLS = import.meta.glob<string>('./*.webp', { query: '?inline', import: 'default', eager: true });

export type SheetName = 'heroe' | 'veterano' | 'heroe-2' | 'veterano-2' | 'rey-2' | 'guardia' | 'capitan' | 'bandido' | 'bruto' | 'cazador' | 'arquero' | 'tuerto' | 'cultista' | 'muerto' | 'sacerdote' | 'yara'
  | 'mercenario' | 'incendiario' | 'brenna' | 'lobo'
  | 'soldado' | 'clan' | 'caballero' | 'murtagh' | 'simio' | 'ulmar' | 'ascalante' | 'strabonus' | 'tsotha' | 'arpello' | 'rey' | 'rey-lecho' | 'dragon' | 'koth' | 'demonio' | 'hierro' | 'serpiente' | 'arana' | 'armas' | 'armas2' | 'escudos' | 'escudo-negro' | 'caras';
/** Cuadros enteros: la portada y los de la historia. */
export type PictureName = 'portada' | 'cuadro-llegada' | 'cuadro-mercenario' | 'cuadro-corona' | 'cuadro-final';
export type ArtName = SheetName | PictureName | 'muro1' | 'muro2' | 'cielo' | 'suelo' | 'torre' | 'cielo-estepa' | 'colinas' | 'campamento' | 'suelo-estepa'
  | 'celdas' | 'celdas-2' | 'templo' | 'suelo-losas'
  | 'salon' | 'santuario' | 'camara' | 'suelo-torre' | 'mapa-ladron'
  | 'cielo-alba' | 'cielo-enfermo' | 'cielo-frontera' | 'campos' | 'aldea' | 'suelo-aldea' | 'valle' | 'pretil' | 'ejercitos'
  | 'empalizada' | 'publico' | 'suelo-arena'
  | 'castillo' | 'asedio' | 'porton' | 'patio' | 'patio-2' | 'mapa-frontera'
  | 'palacio' | 'alcoba' | 'trono' | 'shamar' | 'muralla' | 'campamento-koth' | 'campo-muertos' | 'mapa-aquilonia'
  | 'sierpe' | 'objetos' | 'retoques' | 'fosa' | 'iconos';

const images = new Map<string, HTMLImageElement>();

/** Descifra todas las láminas: hay que esperarla antes de pintar nada. */
export async function loadArt(): Promise<void> {
  await Promise.all(Object.entries(URLS).map(async ([path, url]) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    images.set(path.slice(2, -5), img);
  }));
}

export const art = (name: ArtName): HTMLImageElement => images.get(name)!;
