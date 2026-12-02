/**
 * Laço de passo fixo (FR-002): acumula o tempo real e executa passos de 1/60 s, no máximo `maxSubPassos`
 * por quadro (evita "espiral da morte" e teletransporte quando a aba fica lenta). Devolve o fator de
 * interpolação (0–1) para a renderização.
 */
export class PassoFixo {
  private acumulado = 0;
  readonly passoMs: number;
  readonly maxSubPassos: number;

  constructor(passoMs = 1000 / 60, maxSubPassos = 5) {
    this.passoMs = passoMs;
    this.maxSubPassos = maxSubPassos;
  }

  avancar(deltaMs: number, executarPasso: () => void): number {
    this.acumulado += Math.max(0, deltaMs);
    let passos = 0;
    while (this.acumulado >= this.passoMs && passos < this.maxSubPassos) {
      executarPasso();
      this.acumulado -= this.passoMs;
      passos++;
    }
    if (passos === this.maxSubPassos && this.acumulado >= this.passoMs) {
      // Descarta o atraso excedente em vez de acumular indefinidamente.
      this.acumulado = this.acumulado % this.passoMs;
    }
    return this.acumulado / this.passoMs;
  }

  reiniciar(): void {
    this.acumulado = 0;
  }
}
