/**
 * Que la página no se amplíe sin querer y que, si se amplía, siempre se pueda volver.
 * El juego ya llena la ventana: ampliarla solo saca de la vista el marcador y los mandos.
 */

/** Por debajo de esto no hay ampliación, sino redondeos del navegador. */
const LOOSE = 1.02;
export const isZoomed = (scale: number): boolean => scale > LOOSE;

/**
 * Un pellizco en el panel táctil llega como rueda con Ctrl y saltos pequeños. La rueda de un ratón los da grandes:
 * ese es el tamaño de letra del navegador, que quien lo cambia sabe deshacer, y no se toca. Encoger se deja siempre que haga falta.
 */
export const stopsWheel = (e: { ctrlKey: boolean; deltaY: number; deltaMode: number }, scale: number): boolean =>
  e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < 50 && !(isZoomed(scale) && e.deltaY > 0);

const LIMITS = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
/** Lo que se le pide al navegador del móvil; `fill`, si la escena llega hasta la muesca. */
export const viewportFor = (fill: boolean): string => `${LIMITS}${fill ? ', viewport-fit=cover' : ''}`;

const scaleNow = (): number => window.visualViewport?.scale ?? 1;

export function guardZoom(meta: HTMLMetaElement, button: HTMLButtonElement): void {
  const view = window.visualViewport;
  const hold = (e: Event): void => { if (!isZoomed(scaleNow()) && e.cancelable) e.preventDefault(); };
  document.addEventListener('wheel', (e) => { if (stopsWheel(e, scaleNow())) e.preventDefault(); }, { passive: false });
  // Safari avisa del pellizco con sus propios sucesos.
  for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, hold, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) hold(e); }, { passive: false });
  if (!view) return;

  const label = button.textContent;
  let tried = 0;
  const place = (): void => {
    const zoomed = isZoomed(view.scale);
    // Con `zoomed`, la hoja de estilo vuelve a dejar pasar la pinza: es la salida.
    document.body.classList.toggle('zoomed', zoomed);
    button.hidden = !zoomed;
    if (!zoomed) { button.textContent = label; return; }
    // Siempre a la vista y del mismo tamaño, por mucho que se haya ampliado.
    button.style.transform = `translate(${view.offsetLeft + view.width / 2}px, ${view.offsetTop + 10 / view.scale}px) scale(${1 / view.scale}) translateX(-50%)`;
  };
  view.addEventListener('resize', place);
  view.addEventListener('scroll', place);
  button.addEventListener('click', () => {
    button.blur();
    // Al cambiarle los límites y la escala de partida, el navegador del móvil recoloca la página enseguida; solo con los límites, espera.
    meta.content = 'width=device-width, initial-scale=1.001, maximum-scale=1.001';
    clearTimeout(tried);
    // El de un ordenador no deja que lo haga la página: se dice cómo.
    tried = window.setTimeout(() => { meta.content = viewportFor(document.body.classList.contains('filled')); if (isZoomed(view.scale)) button.textContent = matchMedia('(pointer: coarse)').matches ? 'Junta dos dedos sobre la pantalla' : 'Junta dos dedos en el panel o pulsa Ctrl+0 (⌘0 en Mac)'; }, 500);
  });
  place();
}
