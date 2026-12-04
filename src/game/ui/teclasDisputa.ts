/**
 * Tela de teclas da disputa (spec 009, FR-011, US3.3): um conjunto por jogador, remapeável sem conflito entre os
 * dois conjuntos e sem Ctrl/Cmd/Alt. Grava só na chave própria das preferências da disputa (FR-014).
 */
import { t } from '../../i18n/i18n.ts';
import type { Jogador } from '../../domain/versus/atribuicao.ts';
import type { Contexto } from '../contexto.ts';
import {
  ACOES_DISPUTA,
  remapearDisputa,
  TECLAS_PADRAO_DISPUTA,
  type AcaoDisputa,
  type TeclasDisputa,
} from '../input/mapeamentoDisputa.ts';
import { nomeDaTecla } from '../scenes/Opcoes.ts';
import { Menu, type ItemMenu } from './menu.ts';

export class TelaTeclasDisputa {
  private readonly camada: HTMLElement;
  private readonly menu: Menu;
  private mensagem = '';
  private readonly ctx: Contexto;
  private readonly aoFechar: () => void;

  constructor(ctx: Contexto, aoFechar: () => void) {
    this.ctx = ctx;
    this.aoFechar = aoFechar;
    this.camada = ctx.overlay.camada('tela tela-opcoes');
    const itens: ItemMenu[] = [];
    for (const jogador of [0, 1] as const) {
      for (const acao of ACOES_DISPUTA) {
        itens.push({
          rotulo: () =>
            `${this.nomeDoJogador(jogador)} · ${t(`acao.${acao}`)}: ${nomeDaTecla(this.ctx.prefsDisputa.teclas[jogador][acao])}`,
          acao: () => this.capturar(jogador, acao),
        });
      }
    }
    itens.push(
      { rotulo: () => t('disputa.teclas.restaurar'), acao: () => this.restaurar() },
      { rotulo: () => t('menu.voltar'), acao: () => this.fechar() },
    );
    this.menu = new Menu(ctx, this.camada, itens, {
      titulo: () => t('disputa.teclas.titulo'),
      subtitulo: () => t('disputa.teclas.subtitulo'),
      rodape: () => this.mensagem,
      aoVoltar: () => this.fechar(),
      classe: 'menu-opcoes menu-teclas-disputa',
    });
  }

  fechar(): void {
    this.ctx.teclado.cancelarCaptura();
    this.menu.destruir();
    this.camada.remove();
    this.aoFechar();
  }

  private nomeDoJogador(jogador: Jogador): string {
    return t('disputa.jogador', { n: jogador + 1 });
  }

  private aplicar(teclas: TeclasDisputa): void {
    this.ctx.salvarPrefsDisputa({ ...this.ctx.prefsDisputa, teclas });
  }

  private restaurar(): void {
    this.aplicar(TECLAS_PADRAO_DISPUTA);
    this.mensagem = t('disputa.teclas.restaurado');
    this.menu.desenhar();
  }

  private capturar(jogador: Jogador, acao: AcaoDisputa): void {
    const nome = `${t(`acao.${acao}`)} (${this.nomeDoJogador(jogador)})`;
    this.mensagem = t('opcoes.pressioneTecla', { acao: nome });
    this.menu.desenhar();
    this.ctx.teclado.capturarProximaTecla((evento) => {
      if (evento.code === 'Escape') {
        this.mensagem = '';
      } else {
        const r = remapearDisputa(this.ctx.prefsDisputa.teclas, jogador, acao, evento.code);
        if (r.ok) {
          this.aplicar(r.teclas);
          this.mensagem = t('opcoes.salvo', { acao: nome });
        } else if (r.motivo === 'conflito') {
          this.mensagem = t('disputa.teclas.erroConflito', {
            acao: t(`acao.${r.acao}`),
            jogador: this.nomeDoJogador(r.jogador),
          });
        } else {
          this.mensagem = t(
            r.motivo === 'modificador' ? 'opcoes.erroModificador' : 'disputa.teclas.erroReservada',
          );
        }
      }
      this.menu.desenhar();
    });
  }
}
