/**
 * Teclado da disputa (spec 009, FR-011): uma só escuta de teclas que distribui para o controlador de cada
 * jogador conforme o conjunto de teclas de cada um. Só liga as ações dos jogadores cujo dispositivo é o teclado
 * (`habilitar`); as demais teclas servem apenas ao lobby ("aperte um botão"). Combinações com Ctrl/Meta/Alt
 * são ignoradas (ficam para o navegador). O remapeamento usa a captura do `FonteTeclado` (menus).
 */
import type { Jogador } from '../../domain/versus/atribuicao.ts';
import type { ControladorEntrada } from './acoes.ts';
import {
  acaoDisputaDaTecla,
  acoesDeEntradaDaDisputa,
  type AcaoDisputa,
  type TeclasDisputa,
} from './mapeamentoDisputa.ts';

export type OuvinteTeclaDisputa = (jogador: Jogador, acao: AcaoDisputa, evento: KeyboardEvent) => void;

export class FonteTecladoDisputa {
  private teclas: TeclasDisputa;
  private readonly entradas: readonly [ControladorEntrada, ControladorEntrada];
  private readonly alvo: Window;
  private readonly habilitados: [boolean, boolean] = [false, false];
  private ativa = false;
  private readonly ouvintes = new Set<OuvinteTeclaDisputa>();

  constructor(
    entradas: readonly [ControladorEntrada, ControladorEntrada],
    teclas: TeclasDisputa,
    alvo: Window = window,
  ) {
    this.entradas = entradas;
    this.teclas = teclas;
    this.alvo = alvo;
    alvo.addEventListener('keydown', this.aoDescer);
    alvo.addEventListener('keyup', this.aoSubir);
    alvo.addEventListener('blur', this.aoPerderFoco);
  }

  definirTeclas(teclas: TeclasDisputa): void {
    this.teclas = teclas;
    this.liberarTudo();
  }

  /** Quais jogadores usam o teclado (os outros ignoram as teclas na partida). */
  habilitar(jogador: Jogador, ligado: boolean): void {
    this.habilitados[jogador] = ligado;
    if (!ligado) this.entradas[jogador].liberar('teclado');
  }

  /** Cada tecla do conjunto de algum jogador (mesmo sem estar habilitado), para a atribuição no lobby. */
  aoTecla(ouvinte: OuvinteTeclaDisputa): () => void {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  }

  /** Só escuta as teclas enquanto a disputa (lobby ou partida) está na tela; fora dela o teclado é do jogo solo. */
  ativar(ligada: boolean): void {
    this.ativa = ligada;
    if (!ligada) this.liberarTudo();
  }

  destruir(): void {
    this.alvo.removeEventListener('keydown', this.aoDescer);
    this.alvo.removeEventListener('keyup', this.aoSubir);
    this.alvo.removeEventListener('blur', this.aoPerderFoco);
  }

  private liberarTudo(): void {
    for (const e of this.entradas) e.liberar('teclado');
  }

  private ligar(jogador: Jogador, acao: AcaoDisputa, ativo: boolean): void {
    for (const a of acoesDeEntradaDaDisputa(acao)) this.entradas[jogador].definir('teclado', a, ativo);
  }

  private readonly aoDescer = (evento: KeyboardEvent) => {
    if (!this.ativa || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    const dona = acaoDisputaDaTecla(this.teclas, evento.code);
    if (!dona) return;
    evento.preventDefault();
    if (!evento.repeat) for (const ouvinte of [...this.ouvintes]) ouvinte(dona.jogador, dona.acao, evento);
    if (this.habilitados[dona.jogador]) this.ligar(dona.jogador, dona.acao, true);
  };

  private readonly aoSubir = (evento: KeyboardEvent) => {
    const dona = acaoDisputaDaTecla(this.teclas, evento.code);
    if (dona && this.habilitados[dona.jogador]) this.ligar(dona.jogador, dona.acao, false);
  };

  private readonly aoPerderFoco = () => this.liberarTudo();
}
