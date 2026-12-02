/**
 * Cena de fase: física do domínio em passo fixo, renderização interpolada, câmera clássica, HUD e pausa.
 * Nesta feature (001) carrega a fase técnica de teste; o nivelamento entra na spec 002.
 */
import Phaser from 'phaser';
import { carregarFase, type FaseCarregada } from '../../domain/fase/carregarFase.ts';
import {
  criarEstado,
  ENTRADA_NEUTRA,
  passo,
  reposicionar,
  type EstadoJogador,
} from '../../domain/fisica/controlador.ts';
import {
  paraPontoFixo,
  SUB,
  validarParametrosFisica,
  type ParametrosFixos,
} from '../../domain/fisica/parametros.ts';
import { linhasCaderneta } from '../../domain/nivelamento/caderneta.ts';
import { carregarRegras, resolverRegras, type Regras } from '../../domain/nivelamento/regras.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { ORIGEM_Y_PE } from '../arte/romario.ts';
import { CameraClassica } from '../camera/cameraClassica.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { PassoFixo } from '../loop/passoFixo.ts';
import { ControleLevantamento } from '../nivelamento/ControleLevantamento.ts';
import { MiniPerfil } from '../nivelamento/MiniPerfil.ts';
import { TelaResultado } from '../nivelamento/Resultado.ts';
import { tabelaCaderneta } from '../ui/caderneta.ts';
import { nomeDaTecla } from './Opcoes.ts';
import { camadasCerrado, Parallax } from '../render/parallax.ts';
import { desenharCenario, PROFUNDIDADE, topoDaFase } from '../render/terrenoRenderer.ts';
import { el } from '../ui/overlay.ts';
import { Hud } from './Hud.ts';
import { TelaPausa } from './Pausa.ts';

const QUADROS_ATE_REAPARECER = 45;
const CICLO_ANDAR = ['andar1', 'andar2', 'andar1', 'andar3'] as const;

export class CenaFase extends Phaser.Scene {
  private ctx!: Contexto;
  private faseId = 'teste-001';
  private fase!: FaseCarregada;
  private p!: ParametrosFixos;
  private jogador!: EstadoJogador;
  private sprite!: Phaser.GameObjects.Sprite;
  private camera!: CameraClassica;
  private fundo!: Parallax;
  private hud!: Hud;
  private laco = new PassoFixo();
  private anterior = { x: 0, y: 0 };
  private quadros = 0;
  private quadroAnimacao = 0;
  private reaparecerEm = 0;
  private fimAvisado = false;
  private pausa: TelaPausa | null = null;
  private controle: ControleLevantamento | null = null;
  private miniPerfil: MiniPerfil | null = null;
  private resultado: TelaResultado | null = null;
  private encerrada = false;
  private instalarSegurado = false;
  private semente = 0;
  private tentativa = 1;
  private retomadoEm = Number.NEGATIVE_INFINITY;
  private limpar: (() => void)[] = [];
  /** Histórico de pausas (origem), exposto só no modo e2e para depuração. */
  private pausas: string[] = [];

  constructor() {
    super('Fase');
  }

  init(dados: { faseId?: string; semente?: number; tentativa?: number }): void {
    this.faseId = dados.faseId ?? 'teste-001';
    const daUrl = new URLSearchParams(window.location.search).get('semente');
    this.semente =
      dados.semente ?? (daUrl && /^\d+$/.test(daUrl) ? Number(daUrl) : Math.floor(Math.random() * 2 ** 31));
    this.tentativa = dados.tentativa ?? 1;
    this.controle = null;
    this.miniPerfil = null;
    this.resultado = null;
    this.encerrada = false;
    this.laco = new PassoFixo();
    this.quadros = 0;
    this.quadroAnimacao = 0;
    this.reaparecerEm = 0;
    this.fimAvisado = false;
    this.pausa = null;
    this.limpar = [];
    this.pausas = [];
    this.retomadoEm = Number.NEGATIVE_INFINITY;
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('fisica', `${base}data/fisica.json`);
    this.load.json('regras', `${base}data/regras.json`);
    this.load.json(`fase:${this.faseId}`, `${base}data/fases/${this.faseId}.json`);
  }

  create(): void {
    this.ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.encerrar());
    let regras: Regras;
    try {
      this.p = paraPontoFixo(validarParametrosFisica(this.cache.json.get('fisica')));
      this.fase = carregarFase(this.cache.json.get(`fase:${this.faseId}`));
      regras = resolverRegras(carregarRegras(this.cache.json.get('regras')), this.fase.def.regras);
    } catch (erro) {
      this.mostrarErro((erro as Error).message);
      return;
    }

    const { mundo, def } = this.fase;
    const larguraPx = mundo.xMax / SUB;
    const alturaPx = mundo.yDeZ(def.limites.zQueda) / SUB + 48;
    desenharCenario(this, this.fase, larguraPx, alturaPx);

    this.jogador = criarEstado(mundo, def.inicio.xRomario);
    this.anterior = { x: this.jogador.x, y: this.jogador.y };
    this.sprite = this.add
      .sprite(this.jogador.x / SUB, this.jogador.y / SUB, 'romario', 'parado')
      .setOrigin(0.5, ORIGEM_Y_PE)
      .setDepth(PROFUNDIDADE.jogador);
    this.camera = new CameraClassica({
      larguraTela: this.scale.width,
      alturaTela: this.scale.height,
      larguraMundo: larguraPx,
      alturaMundo: alturaPx,
    });
    this.camera.centralizar(this.alvoCamera());
    this.aplicarCamera();
    this.fundo = new Parallax(this, camadasCerrado(Math.round(this.jogador.y / SUB - this.camera.scrollY)));
    this.fundo.referencia(this.camera.scrollY);
    this.fundo.atualizar(this.camera.scrollX, this.camera.scrollY, 0);

    this.hud = new Hud(this.ctx);
    // Levantamento (specs 002 e 003) em toda fase com nivelamento; fases só de plataforma declaram "nivelamento": false.
    if (def.nivelamento !== false) this.iniciarLevantamento(regras);
    this.ctx.toque.mostrar(true);
    this.ctx.entrada.descartarApertos();

    // Pausa: tecla/botão, perda de foco, aba oculta, gamepad desconectado (FR-013).
    const aoPerderFoco = () => this.pausar('', 'foco');
    const aoMudarVisibilidade = () => document.hidden && this.pausar('', 'visibilidade');
    window.addEventListener('blur', aoPerderFoco);
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    this.ctx.aoDesconectarGamepad = () => this.pausar(t('pausa.gamepadDesconectado'), 'gamepad');
    const sairApertos = this.ctx.entrada.aoApertar((acao) => {
      if (acao === 'pausa' && !this.pausa && performance.now() - this.retomadoEm > 200)
        this.pausar('', 'acao');
    });
    this.limpar.push(
      () => window.removeEventListener('blur', aoPerderFoco),
      () => document.removeEventListener('visibilitychange', aoMudarVisibilidade),
      sairApertos,
      () => (this.ctx.aoDesconectarGamepad = null),
    );

    if (this.ctx.e2e) {
      (window as unknown as Record<string, unknown>).__STR__ = {
        cena: () => 'Fase',
        levantamento: () => this.controle?.diagnostico() ?? null,
        resultadoAberto: () => this.resultado !== null,
        idioma: idiomaAtual,
        pausado: () => this.pausa !== null,
        pausas: () => [...this.pausas],
        jogador: () => ({
          x: mundo.metrosDeX(this.jogador.x),
          z: mundo.zDeY(this.jogador.y),
          noChao: this.jogador.noChao,
          estado: this.jogador.estado,
          vx: this.jogador.vx / SUB,
        }),
      };
    }
  }

  override update(_tempo: number, delta: number): void {
    if (!this.jogador || this.pausa || this.encerrada) return;
    const alfa = this.laco.avancar(delta, () => this.passoFixo());
    const x = this.anterior.x + (this.jogador.x - this.anterior.x) * alfa;
    const y = this.anterior.y + (this.jogador.y - this.anterior.y) * alfa;
    this.sprite.setPosition(Math.round(x / SUB), Math.round(y / SUB));
    this.sprite.setFlipX(this.jogador.direcao < 0);
    this.sprite.setFrame(this.quadroDoSprite());
    this.camera.atualizar(this.alvoCamera());
    this.aplicarCamera();
    this.fundo.atualizar(this.camera.scrollX, this.camera.scrollY, delta);
    if (this.controle) {
      const cam = this.cameras.main;
      this.controle.atualizar(this.jogador, this.sprite.x, this.sprite.y, delta, cam.scrollX, cam.scrollY);
      const lev = this.controle.lev;
      this.miniPerfil?.desenhar({
        xRomarioM: this.fase.mundo.metrosDeX(this.jogador.x),
        faixa: this.controle.estado === 'livre' ? lev.faixa : null,
        miras: [
          lev.re.x,
          ...(this.controle.estado === 'livre' ? [] : [lev.lances.at(-1)?.pontoRe.x ?? lev.re.x]),
        ],
        xNivelM: this.xNivelAtual(),
        zona: lev.zonaAlvo,
      });
    }
    this.hud.atualizarTempo(this.quadros / 60);
  }

  private passoFixo(): void {
    const { entrada } = this.ctx;
    this.anterior = { x: this.jogador.x, y: this.jogador.y };
    const apertos = entrada.consumirApertos();
    const c = this.controle;
    // Enquanto mira o arremesso (spec 003), Romário fica parado e cima/baixo ajustam o ângulo.
    const fisica = c?.mirando ? ENTRADA_NEUTRA : entrada.paraFisica(apertos);
    const eventos = passo(this.jogador, fisica, this.p, this.fase.mundo);
    if (c) {
      if (apertos.has('instalar')) c.apertarInstalar(this.jogador);
      const segurando = entrada.ativa('instalar');
      if (!segurando && this.instalarSegurado) c.soltarInstalar();
      this.instalarSegurado = segurando;
      c.ajustarMira(entrada.ativa('cima'), entrada.ativa('baixo'), 1 / 60);
    }
    this.quadros++;
    this.quadroAnimacao++;
    this.efeitos(eventos);

    if (eventos.includes('caiuNaLacuna')) {
      this.reaparecerEm = QUADROS_ATE_REAPARECER;
      this.hud.avisar(t('fase.caiu'));
    }
    if (this.reaparecerEm > 0 && --this.reaparecerEm === 0) {
      // Com levantamento, reaparece sobre o último PM (a medição continua válida); senão, no início.
      reposicionar(this.jogador, this.fase.mundo, this.controle?.xRespawnM ?? this.fase.def.inicio.xRomario);
      this.anterior = { x: this.jogador.x, y: this.jogador.y };
      this.camera.centralizar(this.alvoCamera());
    }

    const rnFinal = this.fase.def.rns.find((r) => r.tipo === 'final');
    if (this.controle) {
      this.fimAvisado = this.controle.estado === 'fim';
    } else if (!this.fimAvisado && rnFinal && this.jogador.noChao) {
      if (Math.abs(this.fase.mundo.metrosDeX(this.jogador.x) - rnFinal.x) < 1) {
        this.fimAvisado = true;
        this.hud.avisar(t('fase.fimTeste'), 5000);
      }
    }
  }

  private iniciarLevantamento(regras: Regras): void {
    const teclas = this.ctx.config.teclado.instalar;
    this.controle = new ControleLevantamento(this, this.fase, {
      regras,
      semente: this.semente,
      tentativa: this.tentativa,
      vCorrerPxQ: this.p.correrVelMax / SUB,
      topoDe: topoDaFase(this.fase),
      hud: this.hud,
      camadaEtiquetas: this.hud.camada,
      nomeTeclaInstalar: () => teclas.map((c) => nomeDaTecla(c)).join('/'),
      aoFechar: (resultado, lev) => {
        this.encerrada = true;
        this.ctx.toque.mostrar(false);
        this.resultado = new TelaResultado(
          this.ctx,
          { fase: this.fase, lev, resultado, semente: this.semente },
          {
            jogarDeNovo: () => this.scene.restart({ faseId: this.faseId }),
            refazer: () =>
              this.scene.restart({
                faseId: this.faseId,
                semente: this.semente,
                tentativa: lev.tentativa + 1,
              }),
            sair: () => this.scene.start('Titulo'),
          },
        );
      },
    });
    this.miniPerfil = new MiniPerfil(this.hud.camada, this.fase);
  }

  private quadroDoSprite(): string {
    const j = this.jogador;
    const q = this.quadroAnimacao;
    switch (j.estado) {
      case 'subindo':
        return 'pular';
      case 'caindo':
        return 'cair';
      case 'derrapando':
        return 'derrapar';
      case 'parado':
        return this.fimAvisado ? 'comemorar' : 'parado';
      case 'disparada':
        return `disparada${1 + (Math.floor(q / 3) % 3)}`;
      default:
        return CICLO_ANDAR[Math.floor(q / (j.estado === 'correndo' ? 5 : 8)) % CICLO_ANDAR.length]!;
    }
  }

  /** Poeira ao pular, aterrissar e derrapar (puramente visual). */
  private efeitos(eventos: readonly string[]): void {
    const x = this.jogador.x / SUB;
    const y = this.jogador.y / SUB;
    if (eventos.includes('pulou') || eventos.includes('aterrissou')) {
      this.poeira(x - 5, y, -1);
      this.poeira(x + 5, y, 1);
    }
    if (this.jogador.estado === 'derrapando' && this.quadroAnimacao % 4 === 0)
      this.poeira(x + this.jogador.direcao * 6, y, 0);
  }

  private poeira(x: number, y: number, sentido: number): void {
    const s = this.add.sprite(Math.round(x), Math.round(y), 'poeira', '0');
    s.setOrigin(0.5, 1).setDepth(PROFUNDIDADE.poeira).play('poeira');
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    if (sentido !== 0) this.tweens.add({ targets: s, x: x + sentido * 6, duration: 280 });
  }

  /** x do nível (m) durante a leitura de um lance geométrico, para câmera e mini-perfil. */
  private xNivelAtual(): number | null {
    const c = this.controle;
    if (!c || c.estado === 'livre') return null;
    const l = c.lev.lances.at(-1);
    return l?.tipo === 'geometrico' ? l.xNivel : null;
  }

  private alvoCamera() {
    const x = this.jogador.x / SUB;
    // Durante a leitura, se o nível estiver perto, a câmera enquadra Romário e o nível juntos.
    let deslocamento = 0;
    const c = this.controle;
    const xn = this.xNivelAtual();
    if (c && xn !== null && (c.estado === 'lendoRe' || c.estado === 'lendoVante')) {
      const xNivel = this.fase.mundo.xDeMetros(xn) / SUB;
      if (Math.abs(xNivel - x) < 200) deslocamento = (xNivel - x) / 2 - this.jogador.direcao * 64;
    }
    return {
      x,
      y: this.jogador.y / SUB,
      direcao: this.jogador.direcao,
      movendo: this.jogador.vx !== 0,
      noChao: this.jogador.noChao,
      deslocamento,
    };
  }

  private aplicarCamera(): void {
    this.cameras.main.setScroll(Math.round(this.camera.scrollX), Math.round(this.camera.scrollY));
  }

  private pausar(motivo = '', origem = 'acao'): void {
    if (this.pausa || !this.jogador) return;
    this.pausas.push(origem);
    this.scene.pause();
    this.ctx.toque.mostrar(false);
    this.pausa = new TelaPausa(
      this.ctx,
      {
        continuar: () => this.retomar(),
        reiniciar: () => {
          this.fecharPausa();
          this.scene.restart({ faseId: this.faseId });
        },
        sair: () => {
          this.fecharPausa();
          this.scene.start('Titulo');
        },
        caderneta: this.controle
          ? () =>
              tabelaCaderneta(
                linhasCaderneta(this.controle!.lev.cfg.rnInicial.cota, this.controle!.lev.lances),
              )
          : undefined,
      },
      motivo,
    );
  }

  private fecharPausa(): void {
    this.pausa?.fechar();
    this.pausa = null;
  }

  private retomar(): void {
    this.fecharPausa();
    this.retomadoEm = performance.now();
    this.ctx.entrada.descartarApertos();
    this.ctx.toque.mostrar(true);
    this.laco.reiniciar();
    this.scene.resume();
  }

  private mostrarErro(mensagem: string): void {
    const camada = this.ctx.overlay.camada('tela tela-erro');
    camada.appendChild(el('p', 'erro', t('erro.carregar', { mensagem })));
    this.limpar.push(() => camada.remove());
  }

  private encerrar(): void {
    this.fecharPausa();
    this.resultado?.fechar();
    this.resultado = null;
    this.controle?.destruir();
    this.miniPerfil?.destruir();
    this.hud?.destruir();
    for (const fn of this.limpar) fn();
    this.limpar = [];
  }
}
