/**
 * Placar da sessão (spec 009, US5.2): vitórias de cada jogador enquanto a sessão durar; não é persistido.
 */
import type { Vencedor } from './decisao.ts';

export interface ResumoPlacar {
  readonly p1: number;
  readonly p2: number;
  readonly empates: number;
  readonly semVencedor: number;
  readonly total: number;
}

export class Placar {
  private p1 = 0;
  private p2 = 0;
  private empates = 0;
  private semVencedor = 0;

  registrar(v: Vencedor): void {
    if (v === 'P1') this.p1++;
    else if (v === 'P2') this.p2++;
    else if (v === 'empate') this.empates++;
    else this.semVencedor++;
  }

  reiniciar(): void {
    this.p1 = this.p2 = this.empates = this.semVencedor = 0;
  }

  resumo(): ResumoPlacar {
    const { p1, p2, empates, semVencedor } = this;
    return { p1, p2, empates, semVencedor, total: p1 + p2 + empates + semVencedor };
  }
}
