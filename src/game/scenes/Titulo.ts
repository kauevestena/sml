/**
 * Tela de título: cenário de fundo desenhado no Phaser e menu em HTML.
 */
import Phaser from 'phaser';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { ORIGEM_Y_PE } from '../arte/romario.ts';
import { pintarRecorte } from '../arte/terreno.ts';
import { emblema } from '../arte/objetos.ts';
import { paraCanvas, registrar } from '../arte/texturas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { camadasCerrado, Parallax } from '../render/parallax.ts';
import { el } from '../ui/overlay.ts';
import { Menu } from '../ui/menu.ts';
import { alternarIdioma, TelaOpcoes } from './Opcoes.ts';

export class CenaTitulo extends Phaser.Scene {
  private menu: Menu | null = null;
  private camada: HTMLElement | null = null;
  private fundo: Parallax | null = null;
  private rolagem = 0;

  constructor() {
    super('Titulo');
  }

  create(): void {
    const ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    ctx.toque.mostrar(false);
    ctx.entrada.descartarApertos();

    // Cenário: o mesmo fundo do Mundo 1 rolando devagar, chão de cerrado, Romário e a RN com a baliza.
    const yChao = 190;
    this.fundo = new Parallax(this, camadasCerrado(yChao));
    this.rolagem = 0;
    registrar(this, 'titulo-chao', () => pintarRecorte(() => yChao, 0, 384, 216)!.img);
    this.add.image(0, yChao - 3, 'titulo-chao').setOrigin(0, 0);
    for (const [chave, x] of [
      ['arvore-1', 20],
      ['deco-cupinzeiro', 300],
      ['deco-canela', 112],
      ['deco-tufo', 140],
      ['deco-flor', 250],
      ['deco-florRoxa', 268],
      ['deco-tufo', 230],
    ] as const)
      this.add
        .image(x, yChao + 2, chave)
        .setOrigin(0.5, 1)
        .setDepth(-5);
    this.add.sprite(72, yChao, 'romario', 'comemorar').setOrigin(0.5, ORIGEM_Y_PE).setScale(2);
    this.add
      .image(340, yChao + 2, 'marco-rn')
      .setOrigin(0.5, 1)
      .setScale(2);
    this.add
      .sprite(357, yChao + 2, 'baliza', '0')
      .setOrigin(0, 1)
      .play('baliza-tremular');

    this.camada = ctx.overlay.camada('tela tela-titulo');
    this.abrirMenu(ctx);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.menu?.destruir();
      this.camada?.remove();
      this.menu = null;
      this.camada = null;
      this.fundo = null;
    });
    if (ctx.e2e)
      (window as unknown as Record<string, unknown>).__STR__ = { cena: () => 'Titulo', idioma: idiomaAtual };
  }

  override update(_tempo: number, delta: number): void {
    this.rolagem += delta * 0.02;
    this.fundo?.atualizar(this.rolagem, 0, delta);
  }

  private abrirMenu(ctx: Contexto): void {
    if (!this.camada) return;
    this.menu = new Menu(
      ctx,
      this.camada,
      [
        { rotulo: () => t('menu.jogarTeste'), acao: () => this.scene.start('Fase', { faseId: 'teste-001' }) },
        {
          rotulo: () => t('menu.jogarNivelamento'),
          acao: () => this.scene.start('Fase', { faseId: 'teste-002' }),
        },
        {
          rotulo: () => t('menu.jogarAbismo'),
          acao: () => this.scene.start('Fase', { faseId: 'teste-003' }),
        },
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
        cabecalho: () => logotipo(),
        subtitulo: () => t('jogo.subtitulo'),
        rodape: () => `⛑ ${t('dica.capacete')}`,
        classe: 'menu-titulo-principal',
      },
    );
  }
}

let urlEmblema = '';

/** Logotipo original (FR-006 da spec 008): emblema do capacete + "STR" + nome; o texto inteiro é o título. */
function logotipo(): HTMLElement {
  urlEmblema ||= paraCanvas(emblema()).toDataURL();
  const logo = el('div', 'logo');
  const img = el('img', 'logo-emblema');
  img.src = urlEmblema;
  img.alt = '';
  const titulo = el('h1', 'menu-titulo logo-titulo');
  titulo.append(
    el('span', 'logo-sigla', t('jogo.sigla')),
    el('span', 'logo-oculto', ' — '),
    el('span', 'logo-nome', t('jogo.nome')),
  );
  logo.append(img, titulo);
  return logo;
}
