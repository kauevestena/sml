/**
 * Menu navegável por teclado (setas, Enter/Espaço, Esc), gamepad (direcional, A, B) e toque/mouse (clique).
 */
import { aoMudarIdioma, t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { el } from './overlay.ts';

export interface ItemMenu {
  readonly rotulo: () => string;
  readonly acao: () => void;
  /** Linha secundária, menor (ex.: resumo do save, recorde da fase). */
  readonly detalhe?: () => string;
}

export interface OpcoesMenu {
  /** Cabeçalho personalizado (ex.: logotipo do título); substitui `titulo`. */
  readonly cabecalho?: () => HTMLElement;
  readonly titulo?: () => string;
  readonly subtitulo?: () => string;
  readonly rodape?: () => string;
  readonly aoVoltar?: () => void;
  readonly classe?: string;
  /** Item selecionado ao abrir (ex.: a última dificuldade escolhida — spec 004 FR-001). */
  readonly inicial?: number;
  /** Chamado a cada aperto de botão do controle; devolve true quando ele já foi usado por outra coisa (ex.: atribuir um controle ao jogador). */
  readonly consumirAperto?: () => boolean;
}

export class Menu {
  private selecionado = 0;
  private readonly raiz: HTMLElement;
  private readonly desinscrever: (() => void)[] = [];
  private readonly ctx: Contexto;
  private readonly itens: readonly ItemMenu[];
  private readonly opcoes: OpcoesMenu;

  constructor(ctx: Contexto, pai: HTMLElement, itens: readonly ItemMenu[], opcoes: OpcoesMenu = {}) {
    this.ctx = ctx;
    this.itens = itens;
    this.opcoes = opcoes;
    this.selecionado = Math.min(Math.max(0, opcoes.inicial ?? 0), Math.max(0, itens.length - 1));
    this.raiz = el('div', `menu ${opcoes.classe ?? ''}`);
    this.raiz.setAttribute('role', 'menu');
    pai.appendChild(this.raiz);
    this.desinscrever.push(
      ctx.entrada.aoApertar((acao, origem) => {
        if (origem === 'gamepad' && this.opcoes.consumirAperto?.()) return;
        if (acao === 'cima') this.mover(-1);
        else if (acao === 'baixo') this.mover(1);
        else if (acao === 'pular') this.confirmar();
        else if (acao === 'correr') this.voltar();
        // No teclado, "pausa" (Esc/Enter) é tratada como tecla bruta abaixo.
        else if (acao === 'pausa' && origem !== 'teclado') this.voltar();
      }),
      ctx.teclado.aoTeclaBruta((e) => {
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          this.confirmar();
        } else if (e.code === 'Escape' || e.code === 'Backspace') {
          e.preventDefault();
          this.voltar();
        }
      }),
      aoMudarIdioma(() => this.desenhar()),
    );
    this.desenhar();
  }

  desenhar(): void {
    this.raiz.replaceChildren();
    if (this.opcoes.cabecalho) this.raiz.appendChild(this.opcoes.cabecalho());
    else if (this.opcoes.titulo) this.raiz.appendChild(el('h1', 'menu-titulo', this.opcoes.titulo()));
    if (this.opcoes.subtitulo) this.raiz.appendChild(el('p', 'menu-subtitulo', this.opcoes.subtitulo()));
    const lista = el('ul', 'menu-itens');
    this.itens.forEach((item, i) => {
      const li = el('li');
      const botao = el('button', i === this.selecionado ? 'menu-item ativo' : 'menu-item', item.rotulo());
      botao.type = 'button';
      botao.setAttribute('role', 'menuitem');
      if (item.detalhe) botao.appendChild(el('span', 'menu-item-detalhe', item.detalhe()));
      botao.addEventListener('click', () => {
        this.selecionado = i;
        this.confirmar();
      });
      // pointermove (não pointerenter): um menu que abre sob o cursor parado não rouba a seleção do teclado.
      botao.addEventListener('pointermove', () => {
        if (this.selecionado === i) return;
        this.selecionado = i;
        this.marcar();
      });
      li.appendChild(botao);
      lista.appendChild(li);
    });
    this.raiz.appendChild(lista);
    if (this.opcoes.rodape) this.raiz.appendChild(el('p', 'menu-rodape', this.opcoes.rodape()));
    this.raiz.appendChild(el('p', 'menu-dica', t('menu.dica')));
  }

  destruir(): void {
    for (const sair of this.desinscrever) sair();
    this.raiz.remove();
  }

  private marcar(): void {
    this.raiz
      .querySelectorAll('.menu-item')
      .forEach((b, i) => b.classList.toggle('ativo', i === this.selecionado));
  }

  private mover(delta: number): void {
    this.selecionado = (this.selecionado + delta + this.itens.length) % this.itens.length;
    this.marcar();
  }

  private confirmar(): void {
    this.itens[this.selecionado]?.acao();
  }

  private voltar(): void {
    this.opcoes.aoVoltar?.();
  }
}
