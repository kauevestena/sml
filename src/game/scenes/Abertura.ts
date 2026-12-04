/**
 * Tela de abertura (spec 008 US7, FR-021–FR-023): ilustração "promocional" de Romário e Lagartonho de costas um para
 * o outro, logotipo e duas escolhas — Continuar (só com progresso; leva à tela de título com os saves intactos) e
 * Novo jogo (zera Treinamento e Speedrun, com "Tem certeza?" quando há progresso a perder). Bestiário e preferências
 * nunca são apagados. Os links diretos (`?fase=`, `?disputa=`) pulam esta tela, e "Voltar ao título" vai ao título.
 */
import Phaser from 'phaser';
import { MODOS } from '../../domain/modos/modos.ts';
import { ehSaveNovo, resumoSave, saveNovo, temProgresso } from '../../domain/progresso/save.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { emblemaVetorial, ilustracaoAbertura } from '../arte/ilustracao.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { confirmar } from '../ui/confirmacao.ts';
import { Menu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';

/** Azul chapado do fundo (o mesmo do CSS), para o canvas não piscar outra cor antes da camada aparecer. */
const AZUL_FUNDO = '#2f5fd0';

let urlArte = '';
let urlEmblema = '';
const svgParaUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

export class CenaAbertura extends Phaser.Scene {
  private menu: Menu | null = null;
  private fecharModal: (() => void) | null = null;
  private camada: HTMLElement | null = null;
  private lado: HTMLElement | null = null;

  constructor() {
    super('Abertura');
  }

  create(): void {
    const ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    ctx.toque.mostrar(false);
    ctx.entrada.descartarApertos();
    // A mesma faixa segue na tela de título (tocarFaixa não reinicia o que já toca).
    ctx.audio.tocarFaixa('titulo');
    this.cameras.main.setBackgroundColor(AZUL_FUNDO);

    this.camada = ctx.overlay.camada('tela tela-abertura');
    urlArte ||= svgParaUrl(ilustracaoAbertura());
    const arte = el('img', 'abertura-arte');
    arte.src = urlArte;
    arte.alt = t('abertura.arte');
    arte.draggable = false;
    // Coluna da direita: o logotipo fica à vista mesmo com o modal aberto; o menu entra e sai abaixo dele.
    this.lado = el('div', 'abertura-lado');
    this.lado.appendChild(logotipo());
    this.camada.append(arte, this.lado);
    this.abrirMenu(ctx, 0);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.fecharModal?.();
      this.menu?.destruir();
      this.camada?.remove();
      this.fecharModal = null;
      this.menu = null;
      this.camada = null;
      this.lado = null;
    });
    if (ctx.e2e)
      (window as unknown as Record<string, unknown>).__STR__ = {
        cena: () => 'Abertura',
        idioma: idiomaAtual,
      };
  }

  private progresso(ctx: Contexto): boolean {
    return MODOS.some((modo) => temProgresso(ctx.saves.obter(modo), ctx.modos!));
  }

  private abrirMenu(ctx: Contexto, inicial: number): void {
    if (!this.lado) return;
    const continuar = () => this.scene.start('Titulo');
    const novoJogo = () => {
      // Sem progresso não há o que perder nem o que zerar: segue ao título sem gravar nada (cenário 4 da US7).
      if (!this.progresso(ctx)) return this.scene.start('Titulo');
      // Só um menu ouve a entrada de cada vez: o da abertura sai e volta, no mesmo item, se o jogador cancelar.
      this.menu?.destruir();
      this.menu = null;
      this.fecharModal = confirmar(ctx, {
        pergunta: () => t('abertura.confirmar'),
        texto: () => t('abertura.confirmarTexto'),
        rotuloSim: () => t('abertura.confirmarSim'),
        aoConfirmar: () => {
          this.fecharModal = null;
          this.novoJogo(ctx);
        },
        aoCancelar: () => {
          this.fecharModal = null;
          this.abrirMenu(ctx, 1);
        },
      });
    };
    const itens = this.progresso(ctx)
      ? [
          {
            rotulo: () => t('abertura.continuar'),
            detalhe: () =>
              t('abertura.continuarDetalhe', {
                treinamento: resumoSave(ctx.saves.obter('treinamento')).concluidas,
                speedrun: resumoSave(ctx.saves.obter('speedrun')).concluidas,
              }),
            acao: continuar,
          },
          {
            rotulo: () => t('abertura.novoJogo'),
            detalhe: () => t('abertura.novoJogoDetalhe'),
            acao: novoJogo,
          },
        ]
      : [{ rotulo: () => t('abertura.novoJogo'), acao: novoJogo }];
    this.menu = new Menu(ctx, this.lado, itens, {
      subtitulo: () => t('jogo.subtitulo'),
      classe: 'menu-abertura',
      inicial,
    });
  }

  /** Zera os dois saves (spec 008 FR-022); um save que já é o inicial não é regravado. */
  private novoJogo(ctx: Contexto): void {
    for (const modo of MODOS) {
      if (!ehSaveNovo(ctx.saves.obter(modo), ctx.modos!)) ctx.saves.gravar(saveNovo(modo, ctx.modos!));
    }
    this.scene.start('Titulo');
  }
}

/** Logotipo da abertura: emblema vetorial (nítido em qualquer escala) e o nome do jogo. */
function logotipo(): HTMLElement {
  urlEmblema ||= svgParaUrl(emblemaVetorial());
  const logo = el('div', 'logo logo-abertura');
  const img = el('img', 'logo-emblema');
  img.src = urlEmblema;
  img.alt = '';
  img.draggable = false;
  const titulo = el('h1', 'abertura-titulo');
  titulo.append(
    el('span', 'logo-sigla', t('jogo.sigla')),
    el('span', 'logo-oculto', ' — '),
    el('span', 'logo-nome', t('jogo.nome')),
  );
  logo.append(img, titulo);
  return logo;
}
