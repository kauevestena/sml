/**
 * Ligação entre a cena de cada pista (`CenaFase`) e a cena da disputa (spec 009): tudo que a pista precisa
 * saber para rodar sem save, sem vidas e com a entrada, o HUD e a câmera da sua metade da tela.
 */
import type { Disputa, IndicePista } from '../../domain/versus/sessao.ts';
import type { ModoDisputa } from '../../domain/versus/decisao.ts';
import type { ParametrosVersus, TipoItem } from '../../domain/versus/parametros.ts';
import type { NivelamentoFase } from '../../domain/nivelamento/secoes.ts';
import type { ControladorEntrada } from '../input/acoes.ts';

export const LARGURA_PISTA = 384;
export const ALTURA_PISTA = 216;

export interface DadosPistaDisputa {
  readonly indice: IndicePista;
  readonly modoDisputa: ModoDisputa;
  readonly params: ParametrosVersus;
  /** Tempo mínimo estimado da fase na dificuldade (s), base da estimativa de pontos. */
  readonly tRefS: number;
  readonly sessao: Disputa;
  /** Entrada só desta pista (teclado do jogador e/ou o controle atribuído). */
  readonly entrada: ControladorEntrada;
  readonly personagem: 'romario' | 'luizao';
  readonly auxiliar: 'lagartonho' | 'teiuzito';
  /** Canto da pista na tela do jogo, em px (empilhado: [0,0] e [0,216]; lado a lado: [0,0] e [384,0]). */
  readonly origem: { readonly x: number; readonly y: number };
  /** Raiz HTML da pista (já posicionado), onde ficam o HUD e as etiquetas. */
  readonly raizHtml: HTMLElement;
  /** "P1" ou "P2", mostrado no HUD (a identificação nunca depende só de cor). */
  readonly rotulo: string;
  /** Pan do efeito sonoro, de -1 a 1 (FR-015). */
  readonly pan: number;
  /** Nome da tecla (ou botão) de uma ação para as dicas do HUD. */
  readonly nomeTecla: (acao: 'correr' | 'instalar' | 'item') => string;
  /** Pausa as duas pistas (qualquer jogador pausa: edge case da spec). */
  readonly pedirPausa: (motivo: string, origem: string) => void;
  /** A pista fechou a última seção; a sessão decide o fim. */
  readonly aoConcluir: (nivelamento: NivelamentoFase) => void;
  /** A pista foi penalizada (queda, dano, colapso ou seção rejeitada). */
  readonly aoPenalizar: (motivo: string) => void;
  /** Opção "sem atrapalhar" (FR-010): sem caixas de disputa nem itens. */
  readonly semAtrapalhar: boolean;
  /** Lança um item na pista do rival; false se ele não pode recebê-lo agora (o item continua na mão). */
  readonly lancarNoRival: (item: TipoItem) => boolean;
}
