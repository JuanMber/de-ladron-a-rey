import { newDiary, note, pass, reopen, reportOf, sanitizeDiary, type Diary, type NoteKind } from './diary';
import { freshSlot, keyOf, openSlot, TRIAL } from './profile';

const KEY = keyOf('diario');
const load = (): Diary => { try { return sanitizeDiary(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return newDiary(); } };

/** Lo que solo existe en una prueba: qué cajón es, si se anota y dónde se lee lo anotado. Jugando normal no hay nada de esto. */
export class Desk {
  private diary = load();
  private saved = 0;

  constructor(private readonly root: HTMLElement, private readonly sheet: HTMLElement, private readonly toggleSheet: (on: boolean) => void, private readonly how: () => string) {
    root.hidden = false;
    root.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-beta]')?.dataset.beta;
      if (act === 'write') { this.diary.on = !this.diary.on; if (this.diary.on) this.note('abre', this.how()); this.save(); this.paint(); root.querySelector<HTMLElement>('[data-beta=write]')!.focus(); }
      if (act === 'read') this.open();
      if (act === 'next') openSlot(freshSlot(Object.keys(localStorage)));
    });
    sheet.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-beta]');
      if (b?.dataset.beta === 'close') { this.toggleSheet(false); root.querySelector<HTMLElement>('[data-beta=read]')?.focus(); }
      if (b?.dataset.beta === 'copy') this.copy(b);
      if (b?.dataset.beta === 'wipe') {
        if (b.dataset.armed) { this.diary = { ...newDiary(), on: this.diary.on }; this.save(); this.open(); this.paint(); return; }
        b.dataset.armed = '1';
        b.textContent = 'Se borrará lo anotado. ¿Seguro?';
      }
    });
    // Apagado no deja ni un diario vacío.
    const leave = (): void => { if (this.diary.on) this.save(); };
    addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
    if (this.diary.on) { reopen(this.diary, this.how()); this.save(); }
    this.paint();
  }

  note(kind: NoteKind, detail = ''): void {
    if (!this.diary.on) return;
    note(this.diary, kind, detail);
    this.save();
  }

  /** Cada fotograma. Se guarda cada pocos segundos: si se cierra de golpe, se sabe dónde lo dejó. */
  tick(ms: number, where: () => string): void {
    if (!this.diary.on) return;
    pass(this.diary, ms, where());
    if (this.diary.time - this.saved > 5) this.save();
  }

  private save(): void {
    this.saved = this.diary.time;
    try { localStorage.setItem(KEY, JSON.stringify(this.diary)); } catch { /* sin almacenamiento, dura lo que la página */ }
  }

  private paint(): void {
    const { on, notes } = this.diary;
    this.root.innerHTML = `<p><b>Prueba ${TRIAL}</b>: va aparte de cualquier otra partida. Lo anotado se queda en este navegador y no se envía.</p>
      <p><button type="button" data-beta="write" aria-pressed="${on}">${on ? 'Anotando tiempos y caídas' : 'Anotar tiempos y caídas'}</button>${notes.length ? '<button type="button" data-beta="read">Ver lo anotado</button>' : ''}<button type="button" data-beta="next">Otra persona</button></p>`;
  }

  private open(): void {
    this.sheet.innerHTML = `<h2>Lo anotado</h2><textarea readonly aria-label="Lo anotado" spellcheck="false"></textarea>
      <div class="row"><button type="button" class="go" data-beta="copy">Copiar</button><button type="button" data-beta="wipe">Borrar lo anotado</button><button type="button" data-beta="close">Volver</button></div>`;
    this.sheet.querySelector('textarea')!.value = reportOf(this.diary, `Prueba ${TRIAL} de «De ladrón a rey»`);
    this.toggleSheet(true);
    this.sheet.querySelector<HTMLElement>('[data-beta=copy]')!.focus();
  }

  private copy(b: HTMLElement): void {
    const text = this.sheet.querySelector('textarea')!;
    const byHand = (): void => { text.focus(); text.select(); b.textContent = 'Está seleccionado: cópialo a mano'; };
    if (!navigator.clipboard) { byHand(); return; }
    navigator.clipboard.writeText(text.value).then(() => { b.textContent = 'Copiado'; }, byHand);
  }
}
