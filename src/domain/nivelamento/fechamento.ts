/**
 * Fechamento da seção numa RN de cota conhecida (FR-011, FR-015, FR-017, FR-018): Ec, tolerância t = n·√k
 * (Veiga et al. 2012, p. 194 e p. 215), situação e estrelas.
 */
import type { Regras } from './regras.ts';

export type Situacao = 'aprovado' | 'foraTolerancia' | 'rejeitado';

export interface ResultadoFechamento {
  readonly cotaCalculadaM: number;
  readonly cotaConhecidaM: number;
  readonly ecMm: number;
  readonly kKm: number;
  readonly nMm: number;
  readonly tMm: number;
  readonly sigmaPropagadoMm: number;
  readonly situacao: Situacao;
  readonly estrelas: 0 | 1 | 2 | 3;
}

/** t = n·√k, com k em km (Veiga p. 215, eq. 12.2). */
export function toleranciaMm(nMm: number, kKm: number): number {
  return nMm * Math.sqrt(Math.max(0, kKm));
}

/** 3 estrelas se |Ec| ≤ f₀·t, 2 se ≤ f₁·t, 1 se ≤ f₂·t, senão 0 (FR-015). */
export function estrelasPara(ecMm: number, tMm: number, fracoes: readonly number[]): 0 | 1 | 2 | 3 {
  const e = Math.abs(ecMm);
  if (e <= fracoes[0]! * tMm) return 3;
  if (e <= fracoes[1]! * tMm) return 2;
  if (e <= fracoes[2]! * tMm) return 1;
  return 0;
}

export function fecharSecao(
  dados: { cotaCalculadaM: number; cotaConhecidaM: number; extensaoKm: number; sigmaPropagadoMm: number },
  regras: Regras,
): ResultadoFechamento {
  const ecMm = (dados.cotaCalculadaM - dados.cotaConhecidaM) * 1000;
  const nMm = regras.tolFechamentoNmm;
  const tMm = toleranciaMm(nMm, dados.extensaoKm);
  const situacao: Situacao =
    Math.abs(ecMm) >= regras.limiteErroGrosseiroM * 1000
      ? 'rejeitado'
      : Math.abs(ecMm) <= tMm
        ? 'aprovado'
        : 'foraTolerancia';
  return {
    cotaCalculadaM: dados.cotaCalculadaM,
    cotaConhecidaM: dados.cotaConhecidaM,
    ecMm,
    kKm: dados.extensaoKm,
    nMm,
    tMm,
    sigmaPropagadoMm: dados.sigmaPropagadoMm,
    situacao,
    estrelas: situacao === 'aprovado' ? estrelasPara(ecMm, tMm, regras.estrelas) : 0,
  };
}
