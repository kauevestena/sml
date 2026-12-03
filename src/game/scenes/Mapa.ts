/**
 * "Mapa" provisório do save ativo (spec 004, research §1 e §11): lista das fases com estrelas e melhores tempos,
 * escolha da dificuldade no Speedrun (FR-001) e volta ao título (único lugar para trocar de save). Na spec 006 esta
 * cena vira o mapa-múndi com caminhos.
 */
import Phaser from 'phaser';
import type { FaseDef } from '../../domain/fase/carregarFase.ts';
import { DIFICULDADES, type Dificuldade, type Modo } from '../../domain/modos/modos.ts';
import { escolherDificuldade, type Save } from '../../domain/progresso/save.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { FASES_DISPONIVEIS } from '../fases.ts';
import type { Parallax } from '../render/parallax.ts';
import { conteudoBestiario } from '../ui/bestiario.ts';
import { Menu } from '../ui/menu.ts';
import { estrelasTexto, formatarTempo } from '../ui/tempo.ts';
import { cenarioDeFundo } from './Titulo.ts';

const LETRA: Record<Dificuldade, string> = { facil: 'F', medio: 'M', dificil: 'D' };

export class CenaMapa extends Phaser.Scene {
  private ctx!: Contexto;
  private modo: Modo = 'treinamento';
  private aviso = '';
  private menu: Menu | null = null;
  private camada: HTMLElement | null = null;
  private fundo: Parallax | null = null;
  private rolagem = 0;

  constructor() {
    super('Mapa');
  }

  init(dados: { modo?: Modo; aviso?: string }): void {
    this.modo = dados.modo ?? 'treinamento';
    this.aviso = dados.aviso ?? '';
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    for (const id of FASES_DISPONIVEIS) this.load.json(`fase:${id}`, `${base}data/fases/${id}.json`);
  }

  create(): void {
    this.ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    this.ctx.toque.mostrar(false);
    this.ctx.entrada.descartarApertos();
    this.fundo = cenarioDeFundo(this, false);
    this.rolagem = 0;
    this.camada = this.ctx.overlay.camada('tela tela-mapa');
    this.abrirLista();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.menu?.destruir();
      this.camada?.remove();
      this.menu = null;
      this.camada = null;
      this.fundo = null;
    });
    if (this.ctx.e2e)
      (window as unknown as Record<string, unknown>).__STR__ = {
        cena: () => 'Mapa',
        modo: () => this.modo,
        save: () => this.save,
        idioma: idiomaAtual,
      };
  }

  override update(_tempo: number, delta: number): void {
    this.rolagem += delta * 0.01;
    this.fundo?.atualizar(this.rolagem, 0, delta);
  }

  private get save(): Save {
    return this.ctx.saves.obter(this.modo);
  }

  private def(id: string): FaseDef | undefined {
    return this.cache.json.get(`fase:${id}`) as FaseDef | undefined;
  }

  private nome(id: string): string {
    return this.def(id)?.nome[idiomaAtual()] ?? id;
  }

  /** Recordes da fase no save: estrelas (só fases com nivelamento) e melhor tempo. */
  private recordes(id: string): string {
    const porChave = this.save.recordes[id] ?? {};
    const comEstrelas = this.def(id)?.nivelamento !== false;
    const texto = (r: { tempoS: number | null; estrelas: number } | undefined) =>
      r
        ? [comEstrelas ? estrelasTexto(r.estrelas) : '', r.tempoS === null ? '' : formatarTempo(r.tempoS)]
            .filter(Boolean)
            .join(' ')
        : t('mapa.semRecorde');
    if (this.modo === 'treinamento') return texto(porChave.treinamento);
    return DIFICULDADES.map((d) => `${LETRA[d]} ${texto(porChave[d])}`).join(' · ');
  }

  private abrirLista(): void {
    if (!this.camada) return;
    this.menu?.destruir();
    const save = this.save;
    const posicao = Math.max(0, FASES_DISPONIVEIS.indexOf(save.mapa.posicao as never));
    this.menu = new Menu(
      this.ctx,
      this.camada,
      [
        ...FASES_DISPONIVEIS.map((id) => ({
          rotulo: () => this.nome(id),
          detalhe: () => this.recordes(id),
          acao: () => this.escolherFase(id),
        })),
        { rotulo: () => t('menu.bestiario'), acao: () => this.abrirBestiario() },
        { rotulo: () => t('mapa.voltarTitulo'), acao: () => this.scene.start('Titulo') },
      ],
      {
        titulo: () => t('mapa.titulo', { save: t(`save.${this.modo}`) }),
        subtitulo: () =>
          this.modo === 'speedrun'
            ? t('mapa.status', { vidas: this.save.vidas, piquetes: this.save.piquetes })
            : t('mapa.subtitulo'),
        rodape: this.aviso ? () => this.aviso : undefined,
        aoVoltar: () => this.scene.start('Titulo'),
        classe: 'menu-mapa',
        inicial: posicao,
      },
    );
  }

  private abrirBestiario(): void {
    if (!this.camada) return;
    this.menu?.destruir();
    this.menu = new Menu(
      this.ctx,
      this.camada,
      [{ rotulo: () => t('menu.voltar'), acao: () => this.abrirLista() }],
      {
        cabecalho: conteudoBestiario,
        aoVoltar: () => this.abrirLista(),
        classe: 'menu-resultado',
      },
    );
  }

  private escolherFase(faseId: string): void {
    if (this.modo === 'treinamento') {
      this.scene.start('Fase', { faseId, modo: 'treinamento' });
      return;
    }
    this.abrirDificuldade(faseId);
  }

  /** Submenu de dificuldade com a última escolha pré-selecionada (FR-001). */
  private abrirDificuldade(faseId: string): void {
    if (!this.camada) return;
    this.menu?.destruir();
    const p = this.ctx.modos!;
    const descricao = (d: Dificuldade) => {
      const { gracaS, velocidadeMS, inimigos } = p.dificuldades[d];
      const v = velocidadeMS.toLocaleString(idiomaAtual(), { minimumFractionDigits: 1 });
      const texto = t('dificuldade.desc', { nome: t(`dificuldade.${d}`), v, g: gracaS });
      return inimigos ? t('dificuldade.inimigos', { texto }) : texto;
    };
    this.menu = new Menu(
      this.ctx,
      this.camada,
      [
        ...DIFICULDADES.map((d) => ({
          rotulo: () => t(`dificuldade.${d}`),
          detalhe: () => descricao(d),
          acao: () => {
            this.ctx.saves.gravar(escolherDificuldade(this.save, d));
            this.scene.start('Fase', { faseId, modo: 'speedrun', dificuldade: d });
          },
        })),
        { rotulo: () => t('menu.voltar'), acao: () => this.abrirLista() },
      ],
      {
        titulo: () => t('dificuldade.titulo', { fase: this.nome(faseId) }),
        aoVoltar: () => this.abrirLista(),
        classe: 'menu-mapa',
        inicial: DIFICULDADES.indexOf(this.save.ultimaDificuldade),
      },
    );
  }
}
