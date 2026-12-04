/**
 * Camada de ações (FR-009): várias origens (teclado, gamepad, toque) ligam/desligam ações; o jogo lê o
 * estado combinado e consome as "bordas" (apertos) a cada passo fixo, sem perder apertos curtos.
 */
import type { Entrada } from '../../domain/fisica/controlador.ts';
import { ACOES, type Acao } from './mapeamento.ts';

export type Origem = 'teclado' | 'gamepad' | 'toque';
/** Ações do jogo + "item" (só usado na disputa, spec 009; no jogo solo nada o lê). */
export type AcaoEntrada = Acao | 'item';
export const ACOES_ENTRADA: readonly AcaoEntrada[] = [...ACOES, 'item'];
export type OuvinteAperto = (acao: AcaoEntrada, origem: Origem) => void;

export class ControladorEntrada {
  private readonly ativas = new Map<Origem, Set<AcaoEntrada>>();
  private readonly pendentes = new Set<AcaoEntrada>();
  private readonly ouvintes = new Set<OuvinteAperto>();

  definir(origem: Origem, acao: AcaoEntrada, ativo: boolean): void {
    let conjunto = this.ativas.get(origem);
    if (!conjunto) {
      conjunto = new Set();
      this.ativas.set(origem, conjunto);
    }
    const estavaAtivaNaOrigem = conjunto.has(acao);
    if (ativo === estavaAtivaNaOrigem) return;
    const estavaAtiva = this.ativa(acao);
    if (ativo) conjunto.add(acao);
    else conjunto.delete(acao);
    if (ativo) {
      if (!estavaAtiva) this.pendentes.add(acao);
      for (const ouvinte of [...this.ouvintes]) ouvinte(acao, origem);
    }
  }

  /** Solta tudo de uma origem (perda de foco, gamepad desconectado). */
  liberar(origem?: Origem): void {
    if (origem) this.ativas.get(origem)?.clear();
    else this.ativas.clear();
  }

  ativa(acao: AcaoEntrada): boolean {
    for (const conjunto of this.ativas.values()) if (conjunto.has(acao)) return true;
    return false;
  }

  /** Apertos desde a última chamada (para o próximo passo fixo). */
  consumirApertos(): ReadonlySet<AcaoEntrada> {
    const copia = new Set(this.pendentes);
    this.pendentes.clear();
    return copia;
  }

  descartarApertos(): void {
    this.pendentes.clear();
  }

  aoApertar(ouvinte: OuvinteAperto): () => void {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  }

  /** Converte para a entrada da física (domínio). */
  paraFisica(apertos: ReadonlySet<AcaoEntrada>): Entrada {
    const esquerda = this.ativa('esquerda');
    const direita = this.ativa('direita');
    return {
      mover: esquerda === direita ? 0 : direita ? 1 : -1,
      baixo: this.ativa('baixo'),
      pular: this.ativa('pular'),
      pularPressionado: apertos.has('pular'),
      correr: this.ativa('correr'),
    };
  }
}
