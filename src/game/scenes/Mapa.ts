/**
 * Mapa-múndi do save ativo (spec 006): Romário anda pelos caminhos revelados, de nó em nó, com teclado, gamepad ou
 * toque (FR-002); concluir uma fase revela novos caminhos, com animação de piquetes uma única vez (FR-003); cada nó tem
 * um painel com o conteúdo didático e os recordes (FR-004); a base de campo reúne opções, ajuda e o save (FR-005,
 * FR-006). A escolha da dificuldade no Speedrun continua como na spec 004 (FR-001).
 */
import Phaser from 'phaser';
import type { FaseDef } from '../../domain/fase/carregarFase.ts';
import {
  arestasReveladas,
  caminho,
  carregarMapa,
  idAresta,
  marcoDoNo,
  nosAlcancaveis,
  vizinhoNaDirecao,
  type Mapa,
  type NoMapa,
  type Ponto,
} from '../../domain/mapa/grafo.ts';
import {
  alvoDeToque,
  arestasNovas,
  caminhoDaAresta,
  comprimento,
  pontoNoCaminho,
  seguirAdiante,
  trechoAte,
} from '../../domain/mapa/movimento.ts';
import { DIFICULDADES, type Dificuldade, type Modo } from '../../domain/modos/modos.ts';
import {
  escolherDificuldade,
  marcarArestasVistas,
  moverNoMapa,
  type Save,
} from '../../domain/progresso/save.ts';
import { aoMudarIdioma, idiomaAtual, t } from '../../i18n/i18n.ts';
import {
  ALTURA_MAPA,
  FOGUEIRA,
  LARGURA_MAPA,
  pintarEstradas,
  QUADROS_AGUA,
  type QuadroNo,
} from '../arte/mapa.ts';
import { criarImagem, type Imagem } from '../arte/pixel.ts';
import { registrarArteMapa, texturaDaAgua, texturaDosNos } from '../arte/texturas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { FASES_CONHECIDAS } from '../fases.ts';
import { BaseCampo } from '../ui/baseCampo.ts';
import { Menu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';
import { estrelasTexto, formatarTempo } from '../ui/tempo.ts';
import { nomeDaTecla } from './Opcoes.ts';

const LETRA: Record<Dificuldade, string> = { facil: 'F', medio: 'M', dificil: 'D' };

/** Velocidade de Romário no mapa (px/s) e da revelação de um caminho; um piquete a cada `PASSO_PIQUETE` px. */
const VELOCIDADE_PX_S = 90;
const VELOCIDADE_REVELACAO_PX_S = 110;
const PASSO_PIQUETE = 8;
/** Pausa antes de revelar caminhos novos, para o jogador ver onde está. */
const ESPERA_REVELACAO_MS = 500;
/** Após abrir ou fechar um menu, ignora confirmações por um instante (o mesmo aperto não vale duas vezes). */
const TRAVA_MENU_MS = 150;
const DURACAO_AVISO_MS = 5000;

const PROFUNDIDADE = {
  fundo: 0,
  agua: 0.5,
  trilha: 1,
  piquete: 2,
  fumaca: 2.5,
  no: 3,
  sombra: 3.5,
  romario: 4,
} as const;
/** Troca de quadro da água (ms), intervalo entre baforadas da fogueira e repintura da estrada sendo revelada (px). */
const QUADRO_AGUA_MS = 220;
const BAFORADA_MS = 700;
const PASSO_ESTRADA_PX = 2;

interface Trajeto {
  readonly de: string;
  readonly para: string;
  readonly pontos: readonly Ponto[];
  readonly total: number;
  d: number;
}

interface Revelacao {
  readonly id: string;
  readonly pontos: readonly Ponto[];
  readonly total: number;
  d: number;
  proximoPiquete: number;
}

export class CenaMapa extends Phaser.Scene {
  private ctx!: Contexto;
  private modo: Modo = 'treinamento';
  private aviso = '';
  private mapa!: Mapa;
  private camada: HTMLElement | null = null;
  private painel: HTMLElement | null = null;
  private menu: Menu | null = null;
  private base: BaseCampo | null = null;
  private desinscrever: (() => void)[] = [];
  private nosSprites = new Map<string, Phaser.GameObjects.Image>();
  private romario!: Phaser.GameObjects.Sprite;
  private sombra!: Phaser.GameObjects.Image;
  /** Estradas reveladas (spec 008 US6): pintadas em memória e publicadas numa textura de canvas. */
  private estradas: Imagem = criarImagem(LARGURA_MAPA, ALTURA_MAPA);
  private texEstradas!: Phaser.Textures.CanvasTexture;
  private estradaPintadaAte = 0;
  private baforadas = 0;

  /** Nó onde Romário está parado (ou o último de onde partiu, enquanto anda). */
  private no = 'base';
  private trajeto: Trajeto | null = null;
  /** Caminhos revelados que já valem para o movimento (os novos entram quando a animação termina). */
  private reveladas: string[] = [];
  private todasReveladas: string[] = [];
  private alcancaveis = new Set<string>();
  private fila: string[] = [];
  private lote: string[] = [];
  private revelacao: Revelacao | null = null;
  private menuAberto = false;
  private travaAte = 0;
  private recarregarAoVoltar = false;

  constructor() {
    super('Mapa');
  }

  init(dados: { modo?: Modo; aviso?: string }): void {
    this.modo = dados.modo ?? 'treinamento';
    this.aviso = dados.aviso ?? '';
    this.menuAberto = false;
    this.recarregarAoVoltar = false;
    this.travaAte = 0;
    this.trajeto = null;
    this.revelacao = null;
    this.fila = [];
    this.lote = [];
    this.nosSprites = new Map();
    this.desinscrever = [];
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('mapa', `${base}data/mapa.json`);
    for (const id of FASES_CONHECIDAS) this.load.json(`fase:${id}`, `${base}data/fases/${id}.json`);
  }

  create(): void {
    this.ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    this.ctx.toque.mostrar(false);
    this.ctx.entrada.descartarApertos();
    this.ctx.audio.tocarFaixa('mapa');
    this.mapa = carregarMapa(this.cache.json.get('mapa'));
    registrarArteMapa(this, this.mapa);

    this.camada = this.ctx.overlay.camada('tela tela-mapa');
    this.painel = this.ctx.overlay.camada('painel-mapa');
    this.criarBotaoBase();

    this.calcularProgresso();
    this.desenharMundo();
    this.configurarEntrada();

    this.desinscrever.push(aoMudarIdioma(() => this.atualizarPainel()));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const d of this.desinscrever) d();
      this.desinscrever = [];
      this.base?.destruir();
      this.menu?.destruir();
      this.camada?.remove();
      this.painel?.remove();
      this.base = null;
      this.menu = null;
      this.camada = null;
      this.painel = null;
    });

    this.atualizarPainel();
    if (this.fila.length) this.time.delayedCall(ESPERA_REVELACAO_MS, () => this.proximaRevelacao());
    if (this.aviso) this.limparAvisoDepois();
    if (this.ctx.e2e)
      (window as unknown as Record<string, unknown>).__STR__ = {
        cena: () => 'Mapa',
        modo: () => this.modo,
        save: () => this.save,
        idioma: idiomaAtual,
        mapa: () => ({
          no: this.no,
          andando: this.trajeto !== null,
          revelando: this.revelacao !== null || this.fila.length > 0,
          reveladas: [...this.reveladas],
          menu: this.menuAberto,
          nos: Object.fromEntries(
            [...this.nosSprites].map(([id, sprite]) => [
              id,
              { quadro: String(sprite.frame.name), visivel: sprite.visible },
            ]),
          ),
          x: this.romario.x,
          y: this.romario.y,
        }),
      };
  }

  override update(_tempo: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    this.avancarRevelacao(dt);
    if (this.trajeto) this.avancarTrajeto(dt);
    else if (!this.menuAberto && !this.revelacao && this.fila.length === 0) this.lerDirecao();
    this.sombra.setPosition(this.romario.x, this.romario.y + 4);
  }

  // ---------------------------------------------------------------- estado

  private get save(): Save {
    return this.ctx.saves.obter(this.modo);
  }

  private def(id: string): FaseDef | undefined {
    return this.cache.json.get(`fase:${id}`) as FaseDef | undefined;
  }

  private nome(id: string): string {
    return this.def(id)?.nome[idiomaAtual()] ?? id;
  }

  private noPorId(id: string): NoMapa {
    return this.mapa.nos.find((n) => n.id === id)!;
  }

  /** Caminhos revelados pelo save, o que já vale para o movimento e o que falta animar. */
  private calcularProgresso(): void {
    const save = this.save;
    this.todasReveladas = arestasReveladas(this.mapa, save.mapa);
    // Caminhos que sempre existem (como base → 1-1) não são "descobertos": não animam.
    const fixas = new Set(this.mapa.arestas.filter((a) => !a.revela).map((a) => idAresta(a.de, a.para)));
    const novas = arestasNovas(this.todasReveladas, save.mapa.arestasVistas).filter((id) => !fixas.has(id));
    this.reveladas = this.todasReveladas.filter((id) => !novas.includes(id));
    this.alcancaveis = nosAlcancaveis(this.mapa, this.reveladas);
    this.fila = novas;
    this.lote = [];
    const posicao = save.mapa.posicao;
    const todos = nosAlcancaveis(this.mapa, this.todasReveladas);
    this.no = posicao && todos.has(posicao) ? posicao : 'base';
  }

  /** Nó secreto: só aparece quando o caminho que leva a ele (saída alternativa) está aberto. */
  private secreto(n: NoMapa): boolean {
    const arestas = this.mapa.arestas.filter((a) => a.de === n.id || a.para === n.id);
    return arestas.length > 0 && arestas.every((a) => a.revela?.saida === 'alternativa');
  }

  private quadroDoNo(n: NoMapa): QuadroNo {
    if (n.tipo === 'base') return 'base';
    if (n.tipo === 'passagem') return 'ponte';
    if (n.fase && this.save.mapa.concluidas.includes(n.fase)) return 'concluido';
    if (!this.alcancaveis.has(n.id)) return 'bloqueado';
    return n.fase ? 'aberto' : 'construcao';
  }

  // ---------------------------------------------------------------- desenho

  private desenharMundo(): void {
    this.add.image(0, 0, 'mapa-fundo').setOrigin(0, 0).setDepth(PROFUNDIDADE.fundo);
    const agua = this.add.image(0, 0, texturaDaAgua(0)).setOrigin(0, 0).setDepth(PROFUNDIDADE.agua);
    let quadroAgua = 0;
    this.time.addEvent({
      delay: QUADRO_AGUA_MS,
      loop: true,
      callback: () => {
        quadroAgua = (quadroAgua + 1) % QUADROS_AGUA;
        agua.setTexture(texturaDaAgua(quadroAgua));
      },
    });
    this.time.addEvent({ delay: BAFORADA_MS, loop: true, callback: () => this.baforada() });
    this.texEstradas = this.textures.exists('mapa-estradas')
      ? (this.textures.get('mapa-estradas') as Phaser.Textures.CanvasTexture)
      : this.textures.createCanvas('mapa-estradas', LARGURA_MAPA, ALTURA_MAPA)!;
    this.add.image(0, 0, 'mapa-estradas').setOrigin(0, 0).setDepth(PROFUNDIDADE.trilha);
    for (const n of this.mapa.nos)
      this.nosSprites.set(
        n.id,
        this.add
          .image(n.x, n.y, texturaDosNos(marcoDoNo(this.mapa, n.id)), this.quadroDoNo(n))
          .setDepth(PROFUNDIDADE.no),
      );
    this.atualizarNos();

    const inicio = this.noPorId(this.no);
    this.sombra = this.add.image(inicio.x, inicio.y + 4, 'mapa-sombra').setDepth(PROFUNDIDADE.sombra);
    this.romario = this.add
      .sprite(inicio.x, inicio.y, 'mapa-romario', 'baixo0')
      .setOrigin(0.5, 0.75)
      .setDepth(PROFUNDIDADE.romario);
    this.romario.anims.play('mapa-romario-parado');
    const camera = this.cameras.main;
    camera.setBounds(0, 0, LARGURA_MAPA, ALTURA_MAPA);
    camera.centerOn(inicio.x, inicio.y);
    camera.startFollow(this.romario, true, 0.12, 0.12);
  }

  private atualizarNos(): void {
    for (const n of this.mapa.nos) {
      const sprite = this.nosSprites.get(n.id)!;
      sprite.setFrame(this.quadroDoNo(n));
      sprite.setVisible(!this.secreto(n) || this.alcancaveis.has(n.id));
    }
    this.desenharTrilhas();
  }

  /** Fumaça da fogueira da base de campo: sobe, cresce e se desfaz. */
  private baforada(): void {
    const n = this.baforadas++;
    const fumaca = this.add
      .image(FOGUEIRA.x + [-1, 0, 1, 0][n % 4]!, FOGUEIRA.y - 6, 'mapa-fumaca')
      .setDepth(PROFUNDIDADE.fumaca)
      .setScale(0.6)
      .setAlpha(0.9);
    this.tweens.add({
      targets: fumaca,
      x: fumaca.x + 3,
      y: fumaca.y - 16,
      scale: 1.3,
      alpha: 0,
      duration: 1800,
      onComplete: () => fumaca.destroy(),
    });
  }

  private publicarEstradas(): void {
    const ctx = this.texEstradas.getContext();
    ctx.putImageData(new ImageData(this.estradas.dados, LARGURA_MAPA, ALTURA_MAPA), 0, 0);
    this.texEstradas.refresh();
  }

  /** Repinta do zero as estradas dos caminhos que já valem para o movimento. */
  private desenharTrilhas(): void {
    this.estradas = pintarEstradas(this.reveladas.map((id) => caminhoDaAresta(this.mapa, id)));
    this.publicarEstradas();
  }

  // ---------------------------------------------------------------- revelação (US2)

  private proximaRevelacao(): void {
    const id = this.fila.shift();
    if (id === undefined) {
      this.terminarRevelacoes();
      return;
    }
    if (this.lote.length === 0)
      // Marca já: recarregar a cena durante a animação não a repete (FR-003).
      this.ctx.saves.gravar(marcarArestasVistas(this.save, [id, ...this.fila]));
    const pontos = caminhoDaAresta(this.mapa, id);
    this.revelacao = { id, pontos, total: comprimento(pontos), d: 0, proximoPiquete: PASSO_PIQUETE };
    this.estradaPintadaAte = 0;
    this.aviso = t('mapa.novoCaminho');
    this.atualizarPainel();
  }

  private avancarRevelacao(dt: number): void {
    const r = this.revelacao;
    if (!r) return;
    r.d += VELOCIDADE_REVELACAO_PX_S * dt;
    while (r.proximoPiquete <= Math.min(r.d, r.total)) {
      const p = pontoNoCaminho(r.pontos, r.proximoPiquete);
      const piquete = this.add
        .image(Math.round(p.x), Math.round(p.y), 'piquete')
        .setOrigin(0.5, 1)
        .setDepth(PROFUNDIDADE.piquete);
      this.tweens.add({
        targets: piquete,
        alpha: 0,
        delay: 500,
        duration: 400,
        onComplete: () => piquete.destroy(),
      });
      r.proximoPiquete += PASSO_PIQUETE;
    }
    // A estrada cresce atrás dos piquetes (só cresce: pintar por cima basta até o fim da revelação).
    const ate = Math.min(r.d, r.total);
    if (ate - this.estradaPintadaAte >= PASSO_ESTRADA_PX || ate >= r.total) {
      pintarEstradas([trechoAte(r.pontos, ate)], this.estradas);
      this.publicarEstradas();
      this.estradaPintadaAte = ate;
    }
    if (r.d >= r.total) {
      this.lote.push(r.id);
      this.revelacao = null;
      this.proximaRevelacao();
    }
  }

  /** Fim da animação: os caminhos novos passam a valer (movimento, nós abertos). */
  private terminarRevelacoes(): void {
    this.reveladas = [...this.todasReveladas];
    this.alcancaveis = nosAlcancaveis(this.mapa, this.reveladas);
    this.lote = [];
    this.atualizarNos();
    this.atualizarPainel();
    this.limparAvisoDepois();
  }

  private limparAvisoDepois(): void {
    const texto = this.aviso;
    this.time.delayedCall(DURACAO_AVISO_MS, () => {
      if (this.aviso === texto) {
        this.aviso = '';
        this.atualizarPainel();
      }
    });
  }

  // ---------------------------------------------------------------- movimento (US1)

  private lerDirecao(): void {
    const e = this.ctx.entrada;
    const dx = (e.ativa('direita') ? 1 : 0) - (e.ativa('esquerda') ? 1 : 0);
    const dy = (e.ativa('baixo') ? 1 : 0) - (e.ativa('cima') ? 1 : 0);
    if (dx === 0 && dy === 0) return;
    const v = vizinhoNaDirecao(this.mapa, this.reveladas, this.no, dx, dy);
    if (v) this.iniciarTrajeto(this.no, v.destino);
  }

  private iniciarTrajeto(de: string, para: string): void {
    const pontos = caminho(this.mapa, de, para);
    this.trajeto = { de, para, pontos, total: comprimento(pontos), d: 0 };
    this.no = de;
    if (!this.revelacao) this.aviso = '';
    this.atualizarPainel();
  }

  private avancarTrajeto(dt: number): void {
    const tr = this.trajeto!;
    tr.d += VELOCIDADE_PX_S * dt;
    const p = pontoNoCaminho(tr.pontos, tr.d);
    this.romario.setPosition(Math.round(p.x), Math.round(p.y));
    // Romário visto de cima (spec 008 US6): de frente, de costas ou de lado conforme o rumo do trecho.
    const rumo = Math.abs(p.dy) > Math.abs(p.dx) ? (p.dy > 0 ? 'baixo' : 'cima') : 'lado';
    this.romario.anims.play(`mapa-romario-${rumo}`, true);
    this.romario.setFlipX(rumo === 'lado' && p.dx < 0);
    if (tr.d >= tr.total) this.chegar(tr);
  }

  private chegar(tr: Trajeto): void {
    const adiante = seguirAdiante(this.mapa, this.reveladas, tr.para, tr.de);
    if (adiante) {
      this.iniciarTrajeto(tr.para, adiante);
      return;
    }
    this.trajeto = null;
    this.no = tr.para;
    this.romario.anims.play('mapa-romario-parado', true);
    this.romario.setFlipX(false);
    if (this.save.mapa.posicao !== this.no) this.ctx.saves.gravar(moverNoMapa(this.save, this.no));
    this.atualizarPainel();
  }

  // ---------------------------------------------------------------- entrada

  private configurarEntrada(): void {
    const { entrada, teclado } = this.ctx;
    this.desinscrever.push(
      entrada.aoApertar((acao, origem) => {
        if (!this.aceitaComando()) return;
        if (acao === 'pular') this.confirmar();
        else if (acao === 'correr' || (acao === 'pausa' && origem !== 'teclado')) this.abrirBase();
      }),
      teclado.aoTeclaBruta((e) => {
        if (!this.aceitaComando()) return;
        if (e.code === 'Enter' || e.code === 'NumpadEnter') this.confirmar();
        else if (e.code === 'Escape') this.abrirBase();
      }),
    );
    this.input.on('pointerdown', this.aoToque, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.off('pointerdown', this.aoToque, this));
  }

  private aceitaComando(): boolean {
    return !this.menuAberto && this.trajeto === null && this.time.now >= this.travaAte;
  }

  private aoToque(p: Phaser.Input.Pointer): void {
    if (!this.aceitaComando() || this.revelacao || this.fila.length) return;
    const alvo = alvoDeToque(this.mapa, this.reveladas, this.no, p.worldX, p.worldY);
    if (!alvo) return;
    if (alvo.tipo === 'confirmar') this.confirmar();
    else this.iniciarTrajeto(this.no, alvo.no);
  }

  private criarBotaoBase(): void {
    if (!this.painel) return;
    const botao = el('button', 'mapa-botao-base', t('mapa.botaoBase'));
    botao.type = 'button';
    botao.tabIndex = -1;
    botao.addEventListener('click', () => {
      botao.blur();
      if (this.aceitaComando()) this.abrirBase();
    });
    this.painel.appendChild(botao);
    this.desinscrever.push(aoMudarIdioma(() => (botao.textContent = t('mapa.botaoBase'))));
  }

  // ---------------------------------------------------------------- ações do nó

  /** Confirmar no nó atual: entrar na fase, abrir a base, ou avisar que está em construção. */
  private confirmar(): void {
    if (this.trajeto || this.revelacao || this.fila.length) return;
    const n = this.noPorId(this.no);
    if (n.tipo === 'base') this.abrirBase();
    else if (n.tipo === 'fase') {
      if (!n.fase) {
        this.aviso = t('mapa.emConstrucao');
        this.atualizarPainel();
        this.limparAvisoDepois();
      } else this.escolherFase(n.fase);
    }
  }

  private escolherFase(faseId: string): void {
    this.base?.destruir();
    this.base = null;
    if (this.modo === 'treinamento') {
      this.scene.start('Fase', { faseId, modo: 'treinamento' });
      return;
    }
    this.abrirDificuldade(faseId);
  }

  private trancarMenu(): void {
    this.menuAberto = true;
    this.travaAte = this.time.now + TRAVA_MENU_MS;
    if (this.painel) this.painel.style.display = 'none';
    this.ctx.entrada.liberar('teclado');
  }

  private liberarMenu(): void {
    this.menuAberto = false;
    this.travaAte = this.time.now + TRAVA_MENU_MS;
    if (this.painel) this.painel.style.display = '';
    this.ctx.entrada.descartarApertos();
    this.atualizarPainel();
  }

  private abrirBase(): void {
    if (!this.camada || this.menuAberto) return;
    this.trancarMenu();
    this.base = new BaseCampo(this.ctx, this.camada, {
      save: () => this.save,
      nomeFase: (id) => this.nome(id),
      recordes: (id) => this.recordes(id),
      entrarNaFase: (id) => this.escolherFase(id),
      gravar: (s) => {
        this.ctx.saves.gravar(s);
        this.recarregarAoVoltar = true;
      },
      voltarAoMapa: (aviso) => {
        this.base?.destruir();
        this.base = null;
        if (this.recarregarAoVoltar) {
          this.scene.restart({ modo: this.modo, aviso: aviso ?? '' });
          return;
        }
        this.liberarMenu();
      },
      irAoTitulo: () => this.scene.start('Titulo'),
    });
  }

  /** Submenu de dificuldade com a última escolha pré-selecionada (FR-001, spec 004). */
  private abrirDificuldade(faseId: string): void {
    if (!this.camada) return;
    this.menu?.destruir();
    if (!this.menuAberto) this.trancarMenu();
    const p = this.ctx.modos!;
    const descricao = (d: Dificuldade) => {
      const { gracaS, velocidadeMS, inimigos } = p.dificuldades[d];
      const v = velocidadeMS.toLocaleString(idiomaAtual(), { minimumFractionDigits: 1 });
      const texto = t('dificuldade.desc', { nome: t(`dificuldade.${d}`), v, g: gracaS });
      return inimigos ? t('dificuldade.inimigos', { texto }) : texto;
    };
    const fechar = () => {
      this.menu?.destruir();
      this.menu = null;
      this.liberarMenu();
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
        { rotulo: () => t('menu.voltar'), acao: fechar },
      ],
      {
        titulo: () => t('dificuldade.titulo', { fase: this.nome(faseId) }),
        aoVoltar: fechar,
        classe: 'menu-mapa',
        inicial: DIFICULDADES.indexOf(this.save.ultimaDificuldade),
      },
    );
  }

  // ---------------------------------------------------------------- painel do nó (FR-004)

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

  private nomeDoNo(n: NoMapa): string {
    if (n.tipo === 'base') return t('mapa.no.base');
    if (n.tipo === 'passagem') return t('mapa.no.ponte');
    return n.fase ? `${n.id} — ${this.nome(n.fase)}` : t('mapa.no.fase', { id: n.id });
  }

  private atualizarPainel(): void {
    const raiz = this.painel;
    if (!raiz) return;
    raiz.querySelector('.painel-no')?.remove();
    const n = this.noPorId(this.no);
    const painel = el('div', 'painel-no');
    // Fica do lado oposto de Romário, para não escondê-lo.
    const yTela = n.y - this.cameras.main.scrollY;
    painel.classList.add(yTela > ALTURA_MAPA / 2 - 16 ? 'cima' : 'baixo');

    const linha = el('div', 'painel-linha');
    linha.append(
      el('strong', 'painel-titulo', this.nomeDoNo(n)),
      el('span', 'painel-mundo', `${t(`save.${this.modo}`)} · ${t(`mapa.mundo.${n.mundo}`)}`),
    );
    painel.appendChild(linha);
    painel.appendChild(el('p', 'painel-texto', t(`mapa.conteudo.${n.id}`)));

    if (n.fase) {
      const concluida = this.save.mapa.concluidas.includes(n.fase);
      const status =
        this.modo === 'speedrun'
          ? ` · ${t('mapa.status', { vidas: this.save.vidas, piquetes: this.save.piquetes })}`
          : '';
      painel.appendChild(
        el(
          'p',
          'painel-recordes',
          `${concluida ? `${t('mapa.concluida')} · ` : ''}${this.recordes(n.fase)}${status}`,
        ),
      );
    } else if (this.modo === 'speedrun') {
      painel.appendChild(
        el(
          'p',
          'painel-recordes',
          t('mapa.status', { vidas: this.save.vidas, piquetes: this.save.piquetes }),
        ),
      );
    }
    if (this.aviso) painel.appendChild(el('p', 'painel-aviso', this.aviso));

    const teclas = this.ctx.config.teclado;
    painel.appendChild(
      el(
        'p',
        'painel-dica',
        t('mapa.dica', {
          entrar: [...teclas.pular, 'Enter'].map(nomeDaTecla).join('/'),
          base: nomeDaTecla('Escape'),
        }),
      ),
    );
    raiz.appendChild(painel);
  }
}
