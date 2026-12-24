/** Láminas pintadas al óleo. Se preparan con `tools/arte.py` y viajan dentro del propio juego. */
const URLS = import.meta.glob<string>('./*.webp', { query: '?inline', import: 'default', eager: true });

export type SheetName = 'heroe' | 'guardia' | 'capitan' | 'bandido' | 'bruto' | 'cazador' | 'arquero' | 'tuerto' | 'armas';
export type ArtName = SheetName | 'muro1' | 'muro2' | 'cielo' | 'suelo' | 'torre';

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
