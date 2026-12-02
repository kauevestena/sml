/**
 * Tela de título: cenário de fundo desenhado no Phaser e menu em HTML.
 */
import Phaser from 'phaser';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { ORIGEM_Y_PE } from '../arte/placeholders.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { Menu } from '../ui/menu.ts';
import { alternarIdioma, TelaOpcoes } from './Opcoes.ts';

export class CenaTitulo extends Phaser.Scene {
  private menu: Menu | null = null;
  private camada: HTMLElement | null = null;

  constructor() {
    super('Titulo');
  }

  create(): void {
    const ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    ctx.toque.mostrar(false);
    ctx.entrada.descartarApertos();

    const g = this.add.graphics();
    g.fillStyle(0xbcd9a0, 1).fillEllipse(80, 190, 260, 120).fillEllipse(320, 200, 300, 110);
    g.fillStyle(0xa86f3d, 1).fillRect(0, 184, 384, 32);
    g.fillStyle(0x7a9a2e, 1).fillRect(0, 182, 384, 4);
    this.add.sprite(52, 184, 'romario', 'parado').setOrigin(0.5, ORIGEM_Y_PE).setScale(2);
    this.add.image(336, 184, 'marco-rn').setOrigin(0.5, 1).setScale(2);

    this.camada = ctx.overlay.camada('tela tela-titulo');
    this.abrirMenu(ctx);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.menu?.destruir();
      this.camada?.remove();
      this.menu = null;
      this.camada = null;
    });
    if (ctx.e2e)
      (window as unknown as Record<string, unknown>).__STR__ = { cena: () => 'Titulo', idioma: idiomaAtual };
  }

  private abrirMenu(ctx: Contexto): void {
    if (!this.camada) return;
    this.menu = new Menu(
      ctx,
      this.camada,
      [
        { rotulo: () => t('menu.jogarTeste'), acao: () => this.scene.start('Fase', { faseId: 'teste-001' }) },
        {
          rotulo: () => t('menu.opcoes'),
          acao: () => {
            this.menu?.destruir();
            this.menu = null;
            new TelaOpcoes(ctx, () => this.abrirMenu(ctx));
          },
        },
        {
          rotulo: () => t('menu.idioma', { idioma: t(`idioma.${idiomaAtual()}`) }),
          acao: () => alternarIdioma(ctx),
        },
      ],
      {
        titulo: () => t('jogo.titulo'),
        subtitulo: () => t('jogo.subtitulo'),
        rodape: () => `⛑ ${t('dica.capacete')}`,
        classe: 'menu-titulo-principal',
      },
    );
  }
}
