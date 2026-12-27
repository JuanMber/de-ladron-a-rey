import type { Reel } from '../audio/reel';
import type { Take } from '../audio/mixer';
import { ENDS, lineAt, shotsAt, SHOTS, SOUNDS, TITLE_AT } from '../campaign/intro';
import { keyOf } from '../beta/profile';
import type { Cinema, CinemaLook } from '../render/cinema';
import type { LevelId } from '../sim/levels';

const KEY = keyOf('intro');
/** Ya se ha visto, entera o no: no vuelve a salir sola. */
export function hasSeenIntro(): boolean { try { return localStorage.getItem(KEY) === 'vista'; } catch { return false; } }
const remember = (): void => { try { localStorage.setItem(KEY, 'vista'); } catch { /* sin almacenamiento, saldrá otra vez */ } };

/** Lo que tarda en hacer caso, contado desde que se ve algo: el mismo clic que la pone en marcha no la salta, por lento que vaya el aparato. */
const DEAF = 400;
/** Se espera un poco al sonido y al primer clip, y al primer cuadro algo más. */
const WAIT_SOUND = 2500;
const WAIT_PICTURE = 7000;

export interface FilmSound { reel(): Reel | null; hush(): void; take(t: Take, vol: number): void; bed(place: LevelId | 'mapa'): void }

/** La intro en marcha: lleva el reloj, va con el sonido y se quita de en medio en cuanto se le pide. */
export class Film {
  private t = 0;
  private waited = 0;
  private running = false;
  private over = false;
  private said = '';
  private born = Infinity;
  held = false;

  /** `done` se llama una sola vez, con el segundo en que se dejó, o `null` si se vio entera. */
  constructor(private readonly root: HTMLElement, private readonly cinema: Cinema, private readonly sound: FilmSound, private readonly look: () => CinemaLook, private readonly done: (left: number | null) => void) {
    void cinema.gather(look().still).then((ok) => { if (!ok) this.end(0); });
    void sound.reel()?.load();
    cinema.begin();
    root.classList.remove('named');
    this.say('');
    root.hidden = false;
    root.querySelector('button')!.focus({ preventScroll: true });
  }

  /** Quien no quiere verla se la quita con lo que tenga a mano. */
  skip(): void { if (performance.now() - this.born > DEAF) this.end(this.t); }

  tick(ms: number): void {
    if (this.over || this.held) return;
    if (this.born === Infinity) this.born = performance.now();
    const reel = this.sound.reel();
    if (!this.running) {
      this.waited += ms;
      const picture = this.cinema.has(SHOTS[0]!.picture);
      if (!picture && this.waited > WAIT_PICTURE) { this.end(0); return; }
      this.running = picture && (((reel === null || reel.ready) && this.cinema.opens(this.look().still)) || this.waited > WAIT_SOUND);
      if (!this.running) { this.cinema.draw(0, this.look()); return; }
    }
    const before = this.t;
    this.t += Math.min(ms, 250) / 1000;
    if (reel?.ready && reel.at === null) { this.sound.hush(); reel.start(this.t); }
    // Manda lo que se oye: la imagen lo alcanza, y si se adelanta, frena.
    const heard = reel?.at ?? null;
    if (heard !== null && Math.abs(heard - this.t) > 0.12) this.t = heard > this.t ? heard : before;
    if (this.t >= ENDS) { this.end(null); return; }
    this.cinema.draw(this.t, this.look());
    this.sound.bed(shotsAt(this.t).at(-1)!.shot.bed);
    for (const s of SOUNDS) if (s.at > before && s.at <= this.t) this.sound.take(s.take, s.vol);
    this.say(lineAt(this.t)?.text ?? '');
    this.root.classList.toggle('named', this.t >= TITLE_AT);
  }

  private say(text: string): void {
    if (text === this.said) return;
    this.said = text;
    this.root.querySelector('.line')!.innerHTML = text ? `<span>${text}</span>` : '';
  }

  private end(left: number | null): void {
    if (this.over) return;
    this.over = true;
    remember();
    this.sound.reel()?.stop();
    this.cinema.end();
    this.root.hidden = true;
    this.say('');
    this.done(left);
  }
}
