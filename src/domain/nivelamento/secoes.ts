/**
 * Seções do nivelamento de uma fase (spec 004, FR-007, research §6): as RNs inicial, intermediárias e final,
 * ordenadas por x, delimitam seções fechadas cada uma na sua RN (t = n·√k da seção — Veiga p. 194/215). A RN
 * intermediária de uma seção concluída vira checkpoint; a próxima seção começa nela com a mira que ficou lá.
 */
import type { RNDef } from '../fase/carregarFase.ts';
import { linhasCaderneta, type LinhaCaderneta } from './caderneta.ts';
import type { ResultadoFechamento, Situacao } from './fechamento.ts';
import type { TerrenoNivelamento } from './faixaValida.ts';
import type { IdMira, Lance } from './lance.ts';
import { Levantamento, type AbismoSecao, type RNSecao } from './levantamento.ts';
import type { Regras } from './regras.ts';

export interface SecaoDef {
  readonly indice: number;
  readonly rnInicial: RNSecao;
  readonly rnFinal: RNSecao;
  /** Saída secreta (spec 006): RN alternativa dentro da última seção. */
  readonly rnAlternativa?: RNSecao;
}

export interface SecaoFechada {
  readonly indice: number;
  readonly rnInicial: RNSecao;
  readonly rnFinal: RNSecao;
  readonly lances: readonly Lance[];
  readonly resultado: ResultadoFechamento;
  readonly tentativa: number;
  /** Mira que ficou sobre a RN final da seção (vira a ré da próxima seção). */
  readonly miraNaRnFinal: IdMira;
}

/** O que sobrevive a uma derrota: seções fechadas e a próxima tentativa da seção atual. */
export interface RetomadaNivelamento {
  readonly fechadas: readonly SecaoFechada[];
  readonly tentativa: number;
}

export interface ConfigNivelamentoFase {
  readonly terreno: TerrenoNivelamento;
  readonly regras: Regras;
  readonly rns: readonly RNDef[];
  readonly abismos: readonly AbismoSecao[];
  readonly semente: number;
  readonly vCorrerPxQ: number;
  readonly retomada?: RetomadaNivelamento;
  /** Erro de cada lance derivado de (semente, seção, tentativa, nº do lance): justiça da disputa (spec 009, FR-009). */
  readonly erroPorLance?: boolean;
}

const rnSecao = (r: RNDef): RNSecao => ({ id: r.id, x: r.x, cota: r.cota });

/** RN inicial → intermediárias → final, por x. RNs alternativas são da spec 006 e ficam de fora. */
export function secoesDaFase(rns: readonly RNDef[]): SecaoDef[] {
  const ini = rns.find((r) => r.tipo === 'inicial');
  const fim = rns.find((r) => r.tipo === 'final');
  if (!ini || !fim) return [];
  const meio = rns
    .filter((r) => r.tipo === 'intermediaria' && r.x > ini.x && r.x < fim.x)
    .sort((a, b) => a.x - b.x);
  const marcos = [ini, ...meio, fim].map(rnSecao);
  const secoes: SecaoDef[] = marcos
    .slice(1)
    .map((rnFinal, i) => ({ indice: i, rnInicial: marcos[i]!, rnFinal }));
  // RN alternativa (saída secreta — spec 006 FR-003): só na última seção, entre a RN de partida e a final.
  const alt = rns.find((r) => r.tipo === 'alternativa');
  const ultima = secoes.at(-1)!;
  if (alt && alt.x > ultima.rnInicial.x && alt.x < ultima.rnFinal.x)
    secoes[secoes.length - 1] = { ...ultima, rnAlternativa: rnSecao(alt) };
  return secoes;
}

const PIOR: readonly Situacao[] = ['aprovado', 'foraTolerancia', 'rejeitado'];

export class NivelamentoFase {
  readonly cfg: ConfigNivelamentoFase;
  readonly secoes: readonly SecaoDef[];
  readonly fechadas: SecaoFechada[];
  atual: Levantamento;
  /** Saída pela qual a fase terminou (spec 006): null enquanto não termina. */
  saidaFase: 'final' | 'alternativa' | null = null;

  constructor(cfg: ConfigNivelamentoFase) {
    this.cfg = cfg;
    this.secoes = secoesDaFase(cfg.rns);
    if (this.secoes.length === 0) throw new Error('Fase sem RN inicial e final.');
    this.fechadas = [...(cfg.retomada?.fechadas ?? [])].slice(0, this.secoes.length - 1);
    this.atual = this.abrir(this.fechadas.length, cfg.retomada?.tentativa ?? 1);
  }

  private abrir(indice: number, tentativa: number): Levantamento {
    const secao = this.secoes[indice]!;
    const anterior = this.fechadas.at(-1);
    const miraInicial: IdMira | undefined = anterior?.miraNaRnFinal;
    return new Levantamento({
      terreno: this.cfg.terreno,
      regras: this.cfg.regras,
      rnInicial: secao.rnInicial,
      rnFinal: secao.rnFinal,
      abismos: this.cfg.abismos,
      semente: this.cfg.semente,
      vCorrerPxQ: this.cfg.vCorrerPxQ,
      tentativa,
      lancesAnteriores: this.fechadas.reduce((n, f) => n + f.lances.length, 0),
      miraInicial,
      secao: indice,
      rnAlternativa: secao.rnAlternativa,
      erroPorLance: this.cfg.erroPorLance,
    });
  }

  /** Índice da seção atual. */
  get indice(): number {
    return Math.min(this.fechadas.length, this.secoes.length - 1);
  }

  get ultima(): boolean {
    return this.indice === this.secoes.length - 1;
  }

  /** A seção atual termina a fase se fechar agora (última seção, ou fechou na RN alternativa). */
  get terminaAoFechar(): boolean {
    return this.ultima || this.atual.saida === 'alternativa';
  }

  /** RN final da última seção concluída (onde Romário reaparece — US4.1), ou null. */
  get checkpoint(): RNSecao | null {
    return this.fechadas.length > 0 && this.fechadas.length < this.secoes.length
      ? this.fechadas.at(-1)!.rnFinal
      : null;
  }

  /** Conclui a seção fechada (aprovada ou fora da tolerância) e abre a próxima, se houver. */
  concluirSecao(): 'proxima' | 'fim' {
    const lev = this.atual;
    if (this.fechadas.length >= this.secoes.length || this.saidaFase) throw new Error('Fase já concluída.');
    if (!lev.resultado) throw new Error('Seção aberta: feche na RN antes de concluir.');
    if (lev.resultado.situacao === 'rejeitado') throw new Error('Seção rejeitada: recomece na RN inicial.');
    this.fechadas.push({
      indice: this.indice,
      rnInicial: lev.cfg.rnInicial,
      rnFinal: lev.rnFechamento ?? lev.cfg.rnFinal,
      lances: [...lev.lances],
      resultado: lev.resultado,
      tentativa: lev.tentativa,
      miraNaRnFinal: lev.re.miraId,
    });
    if (this.fechadas.length === this.secoes.length || lev.saida === 'alternativa') {
      this.saidaFase = lev.saida ?? 'final';
      return 'fim';
    }
    this.atual = this.abrir(this.fechadas.length, 1);
    return 'proxima';
  }

  /** Seção rejeitada (002 FR-017c): recomeça na sua RN inicial, com nova tentativa. */
  reiniciarSecao(): void {
    this.atual.reiniciarSecao();
  }

  get terminada(): boolean {
    return this.saidaFase !== null || this.fechadas.length === this.secoes.length;
  }

  /** Para reiniciar a fase no checkpoint depois de uma derrota (research §7). */
  retomada(): RetomadaNivelamento {
    return { fechadas: [...this.fechadas], tentativa: this.atual.tentativa + 1 };
  }

  /** Lances de todas as seções: as fechadas e a atual (se ainda aberta). */
  get lancesTodos(): Lance[] {
    const fechados = this.fechadas.flatMap((f) => f.lances);
    return this.terminada ? fechados : [...fechados, ...this.atual.lances];
  }

  /** Caderneta da fase: cada seção recomeça na cota conhecida da sua RN. */
  linhasCaderneta(): LinhaCaderneta[] {
    const linhas = this.fechadas.flatMap((f) => linhasCaderneta(f.rnInicial.cota, f.lances));
    if (!this.terminada) linhas.push(...linhasCaderneta(this.atual.cfg.rnInicial.cota, this.atual.lances));
    return linhas;
  }

  /** Estrelas da fase: as da pior seção. */
  get estrelas(): 0 | 1 | 2 | 3 {
    const e = this.fechadas.map((f) => f.resultado.estrelas);
    return e.length ? (Math.min(...e) as 0 | 1 | 2 | 3) : 0;
  }

  /** Situação da fase: a pior entre as seções concluídas. */
  get situacao(): Situacao {
    return this.fechadas.reduce<Situacao>(
      (pior, f) => (PIOR.indexOf(f.resultado.situacao) > PIOR.indexOf(pior) ? f.resultado.situacao : pior),
      'aprovado',
    );
  }
}
