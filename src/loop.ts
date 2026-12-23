/** Convierte tiempo real en pasos fijos de 1/60 s, vaya la pantalla a 60 o a 144 Hz. */
export class FixedStep {
  private left = 0;
  private readonly size = 1000 / 60;

  /** Pasos que tocan tras `ms` milisegundos. Tras un parón largo no intenta recuperarlo todo. */
  advance(ms: number): number {
    this.left += Math.min(100, Math.max(0, ms));
    const n = Math.floor(this.left / this.size + 1e-6);
    this.left = Math.max(0, this.left - n * this.size);
    return n;
  }

  reset(): void { this.left = 0; }
}
