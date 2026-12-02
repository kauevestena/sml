/**
 * Tela de pausa (HTML) — FR-013. A cena do Phaser fica pausada enquanto o menu está aberto.
 */
import { t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { Menu } from '../ui/menu.ts';
import { TelaOpcoes } from './Opcoes.ts';

export interface AcoesPausa {
  continuar(): void;
  reiniciar(): void;
  sair(): void;
}

export class TelaPausa {
  private readonly camada: HTMLElement;
  private menu: Menu | null = null;
  private readonly ctx: Contexto;
  private readonly acoes: AcoesPausa;
  private readonly motivo: string;

  constructor(ctx: Contexto, acoes: AcoesPausa, motivo = '') {
    this.ctx = ctx;
    this.acoes = acoes;
    this.motivo = motivo;
    this.camada = ctx.overlay.camada('tela tela-pausa');
    this.abrirMenu();
  }

  fechar(): void {
    this.menu?.destruir();
    this.camada.remove();
  }

  private abrirMenu(): void {
    this.menu = new Menu(
      this.ctx,
      this.camada,
      [
        { rotulo: () => t('pausa.continuar'), acao: () => this.acoes.continuar() },
        {
          rotulo: () => t('menu.opcoes'),
          acao: () => {
            this.menu?.destruir();
            this.menu = null;
            new TelaOpcoes(this.ctx, () => this.abrirMenu());
          },
        },
        { rotulo: () => t('pausa.reiniciar'), acao: () => this.acoes.reiniciar() },
        { rotulo: () => t('pausa.sair'), acao: () => this.acoes.sair() },
      ],
      {
        titulo: () => t('pausa.titulo'),
        subtitulo: this.motivo ? () => this.motivo : undefined,
        aoVoltar: () => this.acoes.continuar(),
      },
    );
  }
}
