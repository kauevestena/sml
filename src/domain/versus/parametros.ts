/**
 * Parâmetros da disputa (spec 009, FR-016): `public/data/versus.json`, todos `tipo jogo`.
 */
export const TIPOS_ITEM = ['tatu-bola', 'redemoinho'] as const;
export type TipoItem = (typeof TIPOS_ITEM)[number];

export interface ParametrosVersus {
  readonly pesoTempo: number;
  readonly pesoPrecisao: number;
  /** f em t_lim = f · t_ref (> 1). */
  readonly fatorLimite: number;
  /** Penalidade de tempo (s) por queda, dano sem proteção, colapso ou seção rejeitada (FR-007). */
  readonly penalidadeS: number;
  /** Janela final (s) para o outro jogador concluir (FR-008). */
  readonly janelaFinalS: number;
  /** Limite de segurança (s) da Precisão, que não tem colapso. */
  readonly limiteSegurancaS: number;
  /** Contagem regressiva de largada (s). */
  readonly contagemS: number;
  /** Recarga (s) depois de usar um item, antes de abrir a próxima caixa. */
  readonly recargaItemS: number;
  /** Intervalo (m) entre as caixas de disputa ao longo da pista. */
  readonly caixasEspacamentoM: number;
  /** Distância (m) à frente do rival em que o item lançado aparece. */
  readonly lancamentoAFrenteM: number;
  readonly itens: readonly TipoItem[];
}

function exigir(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`versus.json: ${msg}`);
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function carregarVersus(dado: unknown): ParametrosVersus {
  exigir(typeof dado === 'object' && dado !== null, 'objeto JSON esperado.');
  const d = dado as Record<string, unknown>;
  exigir(d.versaoEsquema === 1, 'versaoEsquema deve ser 1.');
  exigir(d.tipo === 'jogo', 'tipo deve ser "jogo" (nenhum valor é normativo).');
  exigir(num(d.pesoTempo) && d.pesoTempo >= 0 && d.pesoTempo <= 1, 'pesoTempo em [0, 1].');
  exigir(num(d.pesoPrecisao) && d.pesoPrecisao >= 0 && d.pesoPrecisao <= 1, 'pesoPrecisao em [0, 1].');
  exigir(Math.abs(d.pesoTempo + d.pesoPrecisao - 1) < 1e-9, 'pesoTempo + pesoPrecisao deve somar 1.');
  exigir(num(d.fatorLimite) && d.fatorLimite > 1, 'fatorLimite deve ser maior que 1.');
  exigir(num(d.penalidadeS) && d.penalidadeS >= 0, 'penalidadeS ≥ 0.');
  exigir(num(d.janelaFinalS) && d.janelaFinalS > 0, 'janelaFinalS > 0.');
  exigir(num(d.limiteSegurancaS) && d.limiteSegurancaS > 0, 'limiteSegurancaS > 0.');
  exigir(num(d.contagemS) && d.contagemS > 0, 'contagemS > 0.');
  exigir(num(d.recargaItemS) && d.recargaItemS >= 0, 'recargaItemS ≥ 0.');
  exigir(num(d.caixasEspacamentoM) && d.caixasEspacamentoM > 0, 'caixasEspacamentoM > 0.');
  exigir(num(d.lancamentoAFrenteM) && d.lancamentoAFrenteM >= 2, 'lancamentoAFrenteM ≥ 2.');
  exigir(Array.isArray(d.itens) && d.itens.length > 0, 'itens não pode ser vazio.');
  for (const i of d.itens) exigir(TIPOS_ITEM.includes(i as TipoItem), `item desconhecido: ${String(i)}.`);
  return {
    pesoTempo: d.pesoTempo,
    pesoPrecisao: d.pesoPrecisao,
    fatorLimite: d.fatorLimite,
    penalidadeS: d.penalidadeS,
    janelaFinalS: d.janelaFinalS,
    limiteSegurancaS: d.limiteSegurancaS,
    contagemS: d.contagemS,
    recargaItemS: d.recargaItemS,
    caixasEspacamentoM: d.caixasEspacamentoM,
    lancamentoAFrenteM: d.lancamentoAFrenteM,
    itens: d.itens as TipoItem[],
  };
}
