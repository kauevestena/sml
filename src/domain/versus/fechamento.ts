/**
 * Fechamento que vale na disputa (spec 009, FR-005): numa fase com várias seções (RNs intermediárias),
 * conta a pior relação |Ec| / t, a mesma regra da situação e das estrelas da fase (spec 004).
 */
export interface FechamentoSecao {
  readonly ecMm: number;
  readonly tMm: number;
}

export function fechamentoDaDisputa(secoes: readonly FechamentoSecao[]): {
  readonly ecMm: number;
  readonly toleranciaMm: number;
} {
  if (secoes.length === 0) throw new Error('Nenhuma seção fechada.');
  let pior = secoes[0]!;
  const razao = (s: FechamentoSecao) => (s.tMm > 0 ? Math.abs(s.ecMm) / s.tMm : Infinity);
  for (const s of secoes) if (razao(s) > razao(pior)) pior = s;
  return { ecMm: pior.ecMm, toleranciaMm: pior.tMm };
}
