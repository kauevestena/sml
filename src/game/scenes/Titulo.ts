/**
 * Tela de título: cenário de fundo desenhado no Phaser e menu em HTML.
 */
import Phaser from 'phaser';
import type { Modo } from '../../domain/modos/modos.ts';
import { resumoSave } from '../../domain/progresso/save.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { ORIGEM_Y_PE } from '../arte/romario.ts';
import { pintarRecorte } from '../arte/terreno.ts';
import { emblema } from '../arte/objetos.ts';
import { paraCanvas, registrar } from '../arte/texturas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { camadasCerrado, Parallax } from '../render/parallax.ts';
import { disputaSuportada } from '../disputa/suporte.ts';
import { el } from '../ui/overlay.ts';
import { conteudoBestiario } from '../ui/bestiario.ts';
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
    ctx.audio.tocarFaixa('titulo');

    this.fundo = cenarioDeFundo(this, true);
    this.rolagem = 0;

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

  /** "EPIs e Bestiário" a partir do título (spec 005, FR-005, FR-009); o Bestiário é global, não depende do save. */
  private abrirBestiario(ctx: Contexto): void {
    if (!this.camada) return;
    this.menu?.destruir();
    const voltar = () => this.abrirMenu(ctx);
    this.menu = new Menu(ctx, this.camada, [{ rotulo: () => t('menu.voltar'), acao: voltar }], {
      cabecalho: conteudoBestiario,
      aoVoltar: voltar,
      classe: 'menu-resultado',
    });
  }

  private abrirMenu(ctx: Contexto): void {
    if (!this.camada) return;
    // Dois saves independentes, cada um com o resumo do progresso (spec 004, US5.1).
    const item = (modo: Modo) => ({
      rotulo: () => t(`save.${modo}`),
      detalhe: () => resumo(ctx, modo),
      acao: () => this.scene.start('Mapa', { modo }),
    });
    this.menu = new Menu(
      ctx,
      this.camada,
      [
        item('treinamento'),
        item('speedrun'),
        // Disputa em tela dividida (spec 009): precisa de teclado ou controle, então some em aparelhos só de toque.
        ...(disputaSuportada()
          ? [{ rotulo: () => t('menu.disputa'), acao: () => this.scene.start('Disputa') }]
          : []),
        { rotulo: () => t('menu.bestiario'), acao: () => this.abrirBestiario(ctx) },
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

/** Resumo do save para o título: novo, ou fases concluídas, estrelas e (Speedrun) vidas. */
function resumo(ctx: Contexto, modo: Modo): string {
  const r = resumoSave(ctx.saves.obter(modo));
  const desc = t(modo === 'treinamento' ? 'save.descTreinamento' : 'save.descSpeedrun');
  if (r.novo && (modo === 'treinamento' || r.vidas === ctx.modos?.vidasIniciais))
    return `${t('save.novo')} — ${desc}`;
  return modo === 'speedrun'
    ? t('save.resumoVidas', { n: r.concluidas, estrelas: r.estrelas, vidas: r.vidas })
    : t('save.resumo', { n: r.concluidas, estrelas: r.estrelas });
}

/**
 * Cenário do título e do mapa provisório: o fundo do Mundo 1 rolando devagar, chão de cerrado, decoração e, no
 * título, Romário comemorando e a RN com a baliza.
 */
export function cenarioDeFundo(cena: Phaser.Scene, personagens: boolean): Parallax {
  const yChao = 190;
  const fundo = new Parallax(cena, camadasCerrado(yChao));
  registrar(cena, 'titulo-chao', () => pintarRecorte(() => yChao, 0, 384, 216)!.img);
  cena.add.image(0, yChao - 3, 'titulo-chao').setOrigin(0, 0);
  for (const [chave, x] of [
    ['arvore-1', 20],
    ['deco-cupinzeiro', 300],
    ['deco-canela', 112],
    ['deco-tufo', 140],
    ['deco-flor', 250],
    ['deco-florRoxa', 268],
    ['deco-tufo', 230],
  ] as const)
    cena.add
      .image(x, yChao + 2, chave)
      .setOrigin(0.5, 1)
      .setDepth(-5);
  if (!personagens) return fundo;
  cena.add.sprite(72, yChao, 'romario', 'comemorar').setOrigin(0.5, ORIGEM_Y_PE).setScale(2);
  cena.add
    .image(340, yChao + 2, 'marco-rn')
    .setOrigin(0.5, 1)
    .setScale(2);
  cena.add
    .sprite(357, yChao + 2, 'baliza', '0')
    .setOrigin(0, 1)
    .play('baliza-tremular');
  return fundo;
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
