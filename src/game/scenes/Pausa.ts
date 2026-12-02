/**
 * Tela de pausa (HTML) — FR-013. A cena do Phaser fica pausada enquanto o menu está aberto.
 */
import type { TipoCriatura } from '../../domain/inimigos/catalogo.ts';
import { t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { Menu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';
import { TelaBestiario } from './Bestiario.ts';
import { TelaOpcoes } from './Opcoes.ts';

export interface AcoesPausa {
  continuar(): void;
  reiniciar(): void;
  sair(): void;
  /** Caderneta parcial (spec 002 US5), se a fase tiver levantamento. */
  caderneta?: () => HTMLElement;
  /** Criaturas já encontradas no save ativo, para o menu EPIs e Bestiário (spec 005). */
  bestiario?: () => ReadonlySet<TipoCriatura>;
  /** Etiquetas de motivo (002 US3), opção do save ativo (spec 004 US1.3). */
  motivos?: { ligado(): boolean; alternar(): void };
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

  private abrirCaderneta(): void {
    const conteudo = this.acoes.caderneta;
    if (!conteudo) return;
    this.menu?.destruir();
    const voltar = () => {
      this.menu?.destruir();
      this.abrirMenu();
    };
    this.menu = new Menu(this.ctx, this.camada, [{ rotulo: () => t('menu.voltar'), acao: voltar }], {
      cabecalho: () => {
        const caixa = el('div', 'resultado');
        caixa.append(el('h1', 'menu-titulo', t('caderneta.titulo')), conteudo());
        return caixa;
      },
      aoVoltar: voltar,
      classe: 'menu-resultado',
    });
  }

  private abrirMenu(): void {
    this.menu = new Menu(
      this.ctx,
      this.camada,
      [
        { rotulo: () => t('pausa.continuar'), acao: () => this.acoes.continuar() },
        ...(this.acoes.caderneta
          ? [{ rotulo: () => t('pausa.caderneta'), acao: () => this.abrirCaderneta() }]
          : []),
        ...(this.acoes.bestiario
          ? [
              {
                rotulo: () => t('menu.bestiario'),
                acao: () => {
                  this.menu?.destruir();
                  this.menu = null;
                  new TelaBestiario(this.ctx, this.acoes.bestiario!(), () => this.abrirMenu());
                },
              },
            ]
          : []),
        ...(this.acoes.motivos
          ? [
              {
                rotulo: () =>
                  t('pausa.motivos', {
                    estado: t(this.acoes.motivos!.ligado() ? 'pausa.ligado' : 'pausa.desligado'),
                  }),
                acao: () => {
                  this.acoes.motivos!.alternar();
                  this.menu?.desenhar();
                },
              },
            ]
          : []),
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
