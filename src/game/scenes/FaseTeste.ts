/**
 * Cena de fase: física do domínio em passo fixo, renderização interpolada, câmera clássica, HUD e pausa (001);
 * levantamento por seções (002/003); sessão da spec 004 — modo e dificuldade, frente de colapso, derrotas,
 * vidas, checkpoint nas RNs intermediárias (reinício da cena com a "retomada"), piquetes e recordes.
 */
import Phaser from 'phaser';
import { carregarFase, type FaseCarregada } from '../../domain/fase/carregarFase.ts';
import {
  criarEstado,
  ENTRADA_NEUTRA,
  passo,
  quicar,
  reposicionar,
  type EstadoJogador,
} from '../../domain/fisica/controlador.ts';
import {
  paraPontoFixo,
  SUB,
  validarParametrosFisica,
  type ParametrosFixos,
} from '../../domain/fisica/parametros.ts';
import {
  coletarPiquetes as tocarPiquetes,
  entidadesAtivas,
  piquetesDaFase,
  type Piquete,
} from '../../domain/fase/piquetes.ts';
import {
  avancarFrente,
  criarFrente,
  emGraca,
  restanteGracaS,
  verificarDerrota,
  xInicialFrente,
  type FrenteColapso,
  type MotivoDerrota,
} from '../../domain/modos/colapso.ts';
import {
  afugentar,
  atualizarCriaturas,
  criarCriaturas,
  encontradas,
  type Criatura,
  type Obstaculo,
} from '../../domain/inimigos/criaturas.ts';
import {
  avancarEPI,
  caixaAoAlcance,
  caixasDaFase,
  criarEPI,
  receberEPI,
  sofrerDano,
  type CaixaEquipamento,
  type EstadoEPI,
} from '../../domain/inimigos/epi.ts';
import { interagir } from '../../domain/inimigos/interacoes.ts';
import { carregarBestiario, type ParametrosBestiario } from '../../domain/inimigos/parametros.ts';
import { CHAVE_BESTIARIO, lerBestiario, registrarEncontros } from '../../domain/progresso/bestiario.ts';
import {
  regrasDaPartida,
  type Dificuldade,
  type Modo,
  type RegrasPartida,
} from '../../domain/modos/modos.ts';
import type { ResultadoFechamento } from '../../domain/nivelamento/fechamento.ts';
import type { Levantamento } from '../../domain/nivelamento/levantamento.ts';
import { carregarRegras, resolverRegras, type Regras } from '../../domain/nivelamento/regras.ts';
import { NivelamentoFase, type RetomadaNivelamento } from '../../domain/nivelamento/secoes.ts';
import {
  alternarMotivos,
  coletarPiquetes,
  perderVida,
  registrarConclusao,
  type Estrelas,
  type Save,
} from '../../domain/progresso/save.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { ORIGEM_Y_PE } from '../arte/romario.ts';
import { CameraClassica } from '../camera/cameraClassica.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { PassoFixo } from '../loop/passoFixo.ts';
import { ControleCriaturas } from '../inimigos/ControleCriaturas.ts';
import { ControleLevantamento, fmt } from '../nivelamento/ControleLevantamento.ts';
import { MiniPerfil } from '../nivelamento/MiniPerfil.ts';
import { TelaResultado } from '../nivelamento/Resultado.ts';
import type { LinhaCaderneta } from '../../domain/nivelamento/caderneta.ts';
import { tabelaCaderneta } from '../ui/caderneta.ts';
import { nomeDaTecla } from './Opcoes.ts';
import { Passada } from '../render/passada.ts';
import { camadasCerrado, Parallax } from '../render/parallax.ts';
import { RenderColapso } from '../render/colapso.ts';
import { desenharCenario, PROFUNDIDADE, topoDaFase } from '../render/terrenoRenderer.ts';
import { Menu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';
import { formatarTempo } from '../ui/tempo.ts';
import { faixaDaFase } from '../audio/faixas.ts';
import { ALTURA_PISTA, LARGURA_PISTA, type DadosPistaDisputa } from '../disputa/tipos.ts';
import type { ControladorEntrada } from '../input/acoes.ts';
import { regrasDaDisputa } from '../../domain/versus/regras.ts';
import {
  caixaDisputaAoAlcance,
  caixasDeDisputa,
  itemDaCaixa,
  type CaixaDisputa,
} from '../../domain/versus/caixas.ts';
import { ReservaItem } from '../../domain/versus/itens.ts';
import { criaturaDoItem } from '../../domain/versus/lancamento.ts';
import type { TipoItem } from '../../domain/versus/parametros.ts';
import { fechamentoDaDisputa } from '../../domain/versus/fechamento.ts';
import { pontos } from '../../domain/versus/pontuacao.ts';
import { carregarSave } from '../../persistencia/saves.ts';
import { Hud } from './Hud.ts';
import { TelaPausa } from './Pausa.ts';

const QUADROS_ATE_REAPARECER = 45;

/** Chaves globais do localStorage (bestiário — spec 005); falhas são ignoradas. */
function lerGlobal(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravarGlobal(chave: string, valor: string): void {
  try {
    window.localStorage.setItem(chave, valor);
  } catch {
    // Armazenamento indisponível: segue sem registrar.
  }
}
const DT = 1 / 60;

/** O que sobrevive a uma derrota ou a uma seção rejeitada (spec 004, research §7). */
export interface Retomada {
  readonly nivelamento: RetomadaNivelamento;
  readonly tempoS: number;
  readonly piquetesColetados: readonly string[];
}

export interface DadosFase {
  readonly faseId?: string;
  readonly modo?: Modo;
  readonly dificuldade?: Dificuldade;
  readonly semente?: number;
  readonly retomada?: Retomada;
  /** Pista da disputa em tela dividida (spec 009): sem save, sem vidas, com a entrada e o HUD da sua metade. */
  readonly disputa?: DadosPistaDisputa;
}

/** Data local AAAA-MM-DD (recordes). */
function hoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export class CenaFase extends Phaser.Scene {
  private ctx!: Contexto;
  /** Entrada desta cena: a global no jogo solo, a da pista na disputa. */
  private entrada!: ControladorEntrada;
  private disputa: DadosPistaDisputa | null = null;
  private personagem = 'romario';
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
  /** Rolagem da câmera no passo anterior, para interpolar junto com Romário (sem tremido de 1 px). */
  private camAnterior = { x: 0, y: 0 };
  /** Rolagem efetivamente aplicada (inteira) no último quadro desenhado. */
  private rolagem = { x: 0, y: 0 };
  private passada = new Passada();
  private quadros = 0;
  private quadroAnimacao = 0;
  private reaparecerEm = 0;
  private fimAvisado = false;
  /** Quadros restantes da pose de dano (spec 008, FR-002). */
  private quadrosDeDano = 0;
  private pausa: TelaPausa | null = null;
  private controle: ControleLevantamento | null = null;
  private miniPerfil: MiniPerfil | null = null;
  private resultado: TelaResultado | null = null;
  private encerrada = false;
  private instalarSegurado = false;
  private semente = 0;
  private modo: Modo = 'treinamento';
  private dificuldade: Dificuldade = 'facil';
  private retomada: Retomada | null = null;
  private partida!: RegrasPartida;
  private save!: Save;
  private nivelamento: NivelamentoFase | null = null;
  private frente: FrenteColapso | null = null;
  private colapso: RenderColapso | null = null;
  private avisouColapso = false;
  private tempoS = 0;
  private piquetes: Piquete[] = [];
  private readonly coletados = new Set<string>();
  private readonly spritesPiquete = new Map<string, Phaser.GameObjects.Image>();
  /** Derrotado (Speedrun) ou recomeçando a seção: a física para até a cena reiniciar. */
  private derrotado = false;
  private concluida = false;
  // Bestiário e EPIs (spec 005): só há criaturas e caixas no Speedrun Difícil.
  private bestiario!: ParametrosBestiario;
  private criaturas: Criatura[] = [];
  private obstaculosFase: readonly Obstaculo[] | null = null;
  private caixas: CaixaEquipamento[] = [];
  private readonly caixasAbertas = new Set<string>();
  // Itens de disputa (spec 009, US4): caixas da pista, item em mãos e itens recebidos do rival.
  private caixasDisputa: CaixaDisputa[] = [];
  private readonly caixasDisputaAbertas = new Set<string>();
  private reserva = new ReservaItem();
  private itensRecebidos = 0;
  private epi: EstadoEPI = criarEPI();
  private controleCriaturas: ControleCriaturas | null = null;
  private nevoa: Phaser.GameObjects.Image | null = null;
  private texturaRomario = 'romario';
  private zAnterior = 0;
  private retomadoEm = Number.NEGATIVE_INFINITY;
  private limpar: (() => void)[] = [];
  /** Histórico de pausas (origem), exposto só no modo e2e para depuração. */
  private pausas: string[] = [];

  constructor(chave = 'Fase') {
    super(chave);
  }

  init(dados: DadosFase): void {
    this.faseId = dados.faseId ?? 'teste-001';
    const daUrl = new URLSearchParams(window.location.search).get('semente');
    this.semente =
      dados.semente ?? (daUrl && /^\d+$/.test(daUrl) ? Number(daUrl) : Math.floor(Math.random() * 2 ** 31));
    this.modo = dados.modo ?? 'treinamento';
    this.dificuldade = dados.dificuldade ?? 'facil';
    this.retomada = dados.retomada ?? null;
    this.disputa = dados.disputa ?? null;
    this.personagem = this.disputa?.personagem ?? 'romario';
    this.nivelamento = null;
    this.frente = null;
    this.colapso = null;
    this.avisouColapso = false;
    this.tempoS = this.retomada?.tempoS ?? 0;
    this.piquetes = [];
    this.coletados.clear();
    for (const id of this.retomada?.piquetesColetados ?? []) this.coletados.add(id);
    this.spritesPiquete.clear();
    this.derrotado = false;
    this.concluida = false;
    this.criaturas = [];
    this.obstaculosFase = null;
    this.caixas = [];
    this.caixasAbertas.clear();
    this.caixasDisputa = [];
    this.caixasDisputaAbertas.clear();
    this.reserva = new ReservaItem();
    this.itensRecebidos = 0;
    this.epi = criarEPI();
    this.controleCriaturas = null;
    this.nevoa = null;
    this.texturaRomario = this.personagem;
    this.controle = null;
    this.miniPerfil = null;
    this.resultado = null;
    this.encerrada = false;
    this.laco = new PassoFixo();
    this.passada = new Passada();
    this.quadros = 0;
    this.quadroAnimacao = 0;
    this.reaparecerEm = 0;
    this.fimAvisado = false;
    this.quadrosDeDano = 0;
    this.pausa = null;
    this.limpar = [];
    this.pausas = [];
    this.retomadoEm = Number.NEGATIVE_INFINITY;
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('fisica', `${base}data/fisica.json`);
    this.load.json('regras', `${base}data/regras.json`);
    this.load.json('bestiario', `${base}data/bestiario.json`);
    this.load.json(`fase:${this.faseId}`, `${base}data/fases/${this.faseId}.json`);
  }

  create(): void {
    this.ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    this.entrada = this.disputa?.entrada ?? this.ctx.entrada;
    const disp = this.disputa;
    if (disp) this.cameras.main.setViewport(disp.origem.x, disp.origem.y, LARGURA_PISTA, ALTURA_PISTA);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.encerrar());
    let regras: Regras;
    try {
      this.p = paraPontoFixo(validarParametrosFisica(this.cache.json.get('fisica')));
      this.fase = carregarFase(this.cache.json.get(`fase:${this.faseId}`));
      regras = resolverRegras(carregarRegras(this.cache.json.get('regras')), this.fase.def.regras);
      this.bestiario = carregarBestiario(this.cache.json.get('bestiario'));
    } catch (erro) {
      this.mostrarErro((erro as Error).message);
      return;
    }

    const { mundo, def } = this.fase;
    // Na disputa a pista não lê nem grava os saves (spec 009, FR-014, SC-001): o save é só um espaço em memória.
    this.partida = disp
      ? regrasDaDisputa(disp.modoDisputa, this.dificuldade, this.ctx.modos!)
      : regrasDaPartida(this.modo, this.dificuldade, this.ctx.modos!);
    this.save = disp ? carregarSave(null, 'treinamento', this.ctx.modos!) : this.ctx.saves.obter(this.modo);
    const larguraPx = mundo.xMax / SUB;
    const alturaPx = mundo.yDeZ(def.limites.zQueda) / SUB + 48;
    const objetos = desenharCenario(this, this.fase, larguraPx, alturaPx);

    // Seções do levantamento; depois de uma derrota, recomeça no checkpoint (spec 004, US4.1).
    if (def.nivelamento !== false)
      this.nivelamento = new NivelamentoFase({
        terreno: {
          perfil: this.fase.perfil,
          obstaculos: def.obstaculos ?? [],
          obstrucoes: def.obstrucoesVisada ?? [],
        },
        regras,
        rns: def.rns,
        abismos: def.abismos ?? [],
        semente: this.semente,
        vCorrerPxQ: this.p.correrVelMax / SUB,
        retomada: this.retomada?.nivelamento,
        erroPorLance: disp !== null,
      });
    const checkpoint = this.nivelamento?.checkpoint ?? null;
    if (checkpoint) for (const b of mundo.barreiras) if (mundo.metrosDeX(b.x) < checkpoint.x) b.ativa = false;

    this.jogador = criarEstado(mundo, this.xInicio());
    this.anterior = { x: this.jogador.x, y: this.jogador.y };
    this.sprite = this.add
      .sprite(this.jogador.x / SUB, this.jogador.y / SUB, this.personagem, 'parado')
      .setOrigin(0.5, ORIGEM_Y_PE)
      .setDepth(PROFUNDIDADE.jogador);
    this.camera = new CameraClassica({
      larguraTela: this.cameras.main.width,
      alturaTela: this.cameras.main.height,
      larguraMundo: larguraPx,
      alturaMundo: alturaPx,
    });
    this.centralizarCamera();
    this.desenharJogador(0);
    this.fundo = new Parallax(this, camadasCerrado(Math.round(this.jogador.y / SUB - this.rolagem.y)));
    this.fundo.referencia(this.rolagem.y);
    this.fundo.atualizar(this.rolagem.x, this.rolagem.y, 0);

    this.hud = new Hud(this.ctx, disp?.raizHtml ?? null);
    // Levantamento (specs 002 e 003) em toda fase com nivelamento; fases só de plataforma declaram "nivelamento": false.
    if (this.nivelamento) this.iniciarLevantamento(regras, this.nivelamento);
    if (!disp) this.criarPiquetes();
    this.criarCriaturas();
    // Frente de colapso (Speedrun): parte do xMin da fase ou atrás do checkpoint (FR-003). No modo e2e,
    // `&semColapso` a desliga para testar outras mecânicas do Speedrun sem pressa.
    const c = this.partida.colapso;
    const semColapso = this.ctx.e2e && new URLSearchParams(window.location.search).has('semColapso');
    if (c && !semColapso) {
      const x0 = xInicialFrente(def.limites.xMin, checkpoint?.x ?? null, this.ctx.modos!.recuoCheckpointM);
      this.frente = criarFrente(x0, c);
      this.colapso = new RenderColapso(this, objetos, topoDaFase(this.fase));
      for (const sp of this.spritesPiquete.values()) this.colapso.adicionar(sp);
      this.hud.avisar(
        disp
          ? t('disputa.colapso.aviso', { s: c.gracaS })
          : t('colapso.aviso', { dificuldade: t(`dificuldade.${this.dificuldade}`), s: c.gracaS }),
        Math.min(6000, c.gracaS * 1000),
      );
    }
    if (checkpoint) this.hud.avisar(t('derrota.recomeco', { rn: checkpoint.id }), 3000);
    this.atualizarStatus();
    this.entrada.descartarApertos();
    if (!disp) {
      this.ctx.toque.mostrar(true);
      this.ctx.audio.tocarFaixa(faixaDaFase(def.mundo));
    }

    // Pausa: tecla/botão, perda de foco, aba oculta, gamepad desconectado (FR-013).
    // Na disputa, quem pausa (foco, aba, controle desconectado, Esc/Start) é a cena da disputa, para as duas pistas.
    if (!disp) {
      const aoPerderFoco = () => this.pausar('', 'foco');
      const aoMudarVisibilidade = () => document.hidden && this.pausar('', 'visibilidade');
      window.addEventListener('blur', aoPerderFoco);
      document.addEventListener('visibilitychange', aoMudarVisibilidade);
      this.ctx.aoDesconectarGamepad = () => this.pausar(t('pausa.gamepadDesconectado'), 'gamepad');
      this.limpar.push(
        () => window.removeEventListener('blur', aoPerderFoco),
        () => document.removeEventListener('visibilitychange', aoMudarVisibilidade),
        () => (this.ctx.aoDesconectarGamepad = null),
      );
    }
    const sairApertos = this.entrada.aoApertar((acao) => {
      if (acao === 'pausa' && !this.pausa && performance.now() - this.retomadoEm > 200)
        this.pausar('', 'acao');
    });
    this.limpar.push(sairApertos);

    if (this.ctx.e2e) {
      const hook = {
        cena: () => 'Fase',
        levantamento: () => this.controle?.diagnostico() ?? null,
        sessao: () => ({
          modo: this.modo,
          dificuldade: this.dificuldade,
          tempoS: this.tempoS,
          vidas: this.modo === 'speedrun' ? this.save.vidas : null,
          piquetes: this.save.piquetes,
          coletados: [...this.coletados],
          frente: this.frente ? { x: this.frente.x, emGraca: emGraca(this.frente) } : null,
          derrotado: this.derrotado,
          concluida: this.concluida,
          checkpoint: this.nivelamento?.checkpoint?.id ?? null,
          mostrarMotivos: this.save.mostrarMotivos,
          epi: { ...this.epi },
          caixasAbertas: [...this.caixasAbertas],
          item: {
            emMaos: this.reserva.item,
            recargaS: this.reserva.recargaRestanteS(this.tempoS),
            recebidos: this.itensRecebidos,
            caixas: this.caixasDisputa.map((c) => ({
              id: c.id,
              x: c.x,
              z: c.z,
              aberta: this.caixasDisputaAbertas.has(c.id),
            })),
          },
          criaturas: this.criaturas.map((c) => ({
            id: c.id,
            tipo: c.tipo,
            estado: c.estado,
            x: c.x,
            z: c.z,
          })),
        }),
        resultadoAberto: () => this.resultado !== null,
        /** Só no e2e: põe o jogador num x (m) do chão, para testar caixas e itens sem andar a fase toda. */
        irPara: (xM: number) => reposicionar(this.jogador, mundo, xM),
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
      const janela = window as unknown as Record<string, unknown>;
      if (disp) {
        const pistas = (janela.__STR_PISTAS__ ??= []) as unknown[];
        pistas[disp.indice] = hook;
      } else janela.__STR__ = hook;
    }
  }

  override update(_tempo: number, delta: number): void {
    if (!this.jogador || this.pausa || this.encerrada || this.derrotado) return;
    // Disputa: as pistas esperam a contagem de largada e param quando a sessão termina.
    const estadoDisputa = this.disputa?.sessao.estado;
    if (estadoDisputa === 'contagem' || estadoDisputa === 'resultado') {
      this.entrada.descartarApertos();
      this.atualizarStatus();
      return;
    }
    const alfa = this.laco.avancar(delta, () => {
      this.camAnterior = { x: this.camera.scrollX, y: this.camera.scrollY };
      this.passoFixo();
      // A câmera anda no mesmo passo fixo da física (suavização igual em 60, 120 ou 144 Hz).
      this.camera.atualizar(this.alvoCamera());
    });
    this.desenharJogador(alfa);
    this.sprite.setFlipX(this.jogador.direcao < 0);
    this.sprite.setFrame(this.quadroDoSprite());
    this.desenharEPI();
    this.controleCriaturas?.atualizar(this.criaturas, delta);
    this.etiquetarCaixa();
    this.fundo.atualizar(this.rolagem.x, this.rolagem.y, delta);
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
        xFrenteM: this.frente && !emGraca(this.frente) ? this.frente.x : null,
      });
    }
    if (this.frente && this.colapso)
      this.colapso.atualizar(this.fase.mundo.xDeMetros(this.frente.x) / SUB, !emGraca(this.frente), delta);
    this.atualizarStatus();
  }

  private atualizarStatus(): void {
    const f = this.frente;
    const protegido = this.controle?.xProtegido ?? null;
    const xR = this.fase.mundo.metrosDeX(this.jogador.x);
    const disp = this.disputa;
    this.hud.atualizarStatus({
      tempoS: disp ? disp.sessao.tempoFinalS(disp.indice) : this.tempoS,
      semPiquetes: disp !== null,
      extras: disp ? this.extrasDisputa(disp) : undefined,
      vidas: this.partida.vidas ? this.save.vidas : null,
      piquetes: this.save.piquetes,
      epi: this.criaturas.length || this.caixas.length ? this.linhaEPI() : null,
      colapso: !f
        ? null
        : emGraca(f)
          ? { gracaS: restanteGracaS(f) }
          : { distanciaM: this.terminou ? null : (protegido ?? xR) - f.x },
    });
  }

  /** Linhas extras do HUD na disputa: penalidades, janela final e a estimativa de pontos (FR-006, FR-007, FR-008). */
  private extrasDisputa(disp: DadosPistaDisputa): readonly (readonly [string, string])[] {
    const sessao = disp.sessao;
    const linhas: [string, string][] = [];
    const n = sessao.penalidades(disp.indice);
    if (n > 0) linhas.push(['hud-penalidade', t('hud.penalidades', { n, s: n * disp.params.penalidadeS })]);
    if (disp.modoDisputa === 'pontos' && !sessao.jaConcluiu(disp.indice))
      linhas.push([
        'hud-pontos',
        t('hud.pontosAte', {
          pts: Math.round(
            pontos(disp.params, {
              ecMm: 0,
              toleranciaMm: 1,
              tempoS: sessao.tempoFinalS(disp.indice),
              tRefS: disp.tRefS,
            }),
          ),
        }),
      ]);
    if (sessao.janelaRestanteS !== null && !sessao.jaConcluiu(disp.indice))
      linhas.push(['hud-colapso alerta', t('hud.janelaFinal', { s: Math.ceil(sessao.janelaRestanteS) })]);
    if (this.itensAtivos && !sessao.jaConcluiu(disp.indice)) linhas.push(['hud-item', this.linhaItem()]);
    if (sessao.jaConcluiu(disp.indice)) linhas.push(['hud-concluido', t('hud.concluido')]);
    return linhas;
  }

  /** Item em mãos (com a tecla de usar) ou recarga; nunca depende só de cor. */
  private linhaItem(): string {
    const item = this.reserva.item;
    if (item) return t('hud.item', { item: t(`item.${item}`), tecla: this.nomeTecla('item') });
    const r = this.reserva.recargaRestanteS(this.tempoS);
    return r > 0 ? t('hud.itemRecarga', { s: Math.ceil(r) }) : t('hud.itemVazio');
  }

  /** Fase encerrada (fechamento final ou chegada na RN final sem nivelamento): sem colapso nem derrota. */
  private get terminou(): boolean {
    return this.concluida || this.controle?.estado === 'fim';
  }

  /** Onde Romário começa: no início da fase ou no checkpoint, com o mesmo afastamento da RN (research §7). */
  private xInicio(): number {
    const { def, perfil } = this.fase;
    const cp = this.nivelamento?.checkpoint;
    if (!cp) return def.inicio.xRomario;
    const ini = def.rns.find((r) => r.tipo === 'inicial')!;
    const x = cp.x + (def.inicio.xRomario - ini.x);
    return perfil.z(x) !== null ? x : cp.x;
  }

  private passoFixo(): void {
    const entrada = this.entrada;
    this.anterior = { x: this.jogador.x, y: this.jogador.y };
    const apertos = entrada.consumirApertos();
    const c = this.controle;
    // Enquanto mira o arremesso (spec 003), Romário fica parado e cima/baixo ajustam o ângulo.
    const fisica = c?.mirando ? ENTRADA_NEUTRA : entrada.paraFisica(apertos);
    this.zAnterior = this.fase.mundo.zDeY(this.jogador.y);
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
    this.passada.avancar(this.jogador.estado, this.jogador.vx / SUB);
    if (this.quadrosDeDano > 0) this.quadrosDeDano--;
    if (!this.terminou) this.tempoS += DT;
    this.efeitos(eventos);
    this.recolherPiquetes();
    if (
      !this.terminou &&
      (this.criaturas.length || this.caixas.length || this.itensAtivos) &&
      this.passoBestiario(apertos)
    )
      return;

    // Frente de colapso (Speedrun): derrota se alcançar a mira protegida ou Romário (FR-004).
    const f = this.frente;
    if (f && !this.terminou) {
      const antes = emGraca(f);
      avancarFrente(f, DT);
      if (antes && !emGraca(f) && !this.avisouColapso) {
        this.avisouColapso = true;
        this.hud.avisar(t('colapso.comecou'), 2500);
      }
      if (!emGraca(f)) this.controle?.salvarDoColapso(f.x);
      const motivo = verificarDerrota({
        xFrente: f.x,
        xProtegido: this.controle?.xProtegido ?? null,
        xRomario: this.fase.mundo.metrosDeX(this.jogador.x),
      });
      if (motivo) return this.derrota(motivo);
    }

    if (eventos.includes('caiuNaLacuna')) {
      if (this.partida.quedaDerrota && !this.terminou) return this.derrota('queda');
      this.reaparecerEm = QUADROS_ATE_REAPARECER;
      this.hud.avisar(t('fase.caiu'));
      if (this.disputa && !this.terminou) this.penalizar('queda');
    }
    if (this.reaparecerEm > 0 && --this.reaparecerEm === 0) {
      // Com levantamento, reaparece sobre o último PM (a medição continua válida); senão, no início.
      reposicionar(this.jogador, this.fase.mundo, this.controle?.xRespawnM ?? this.fase.def.inicio.xRomario);
      this.anterior = { x: this.jogador.x, y: this.jogador.y };
      this.centralizarCamera();
    }

    const rnFinal = this.fase.def.rns.find((r) => r.tipo === 'final');
    if (this.controle) {
      this.fimAvisado = this.controle.estado === 'fim';
    } else if (!this.fimAvisado && rnFinal && this.jogador.noChao) {
      // Fase só de plataforma: chegar à RN final conclui (tempo como recorde, sem estrelas).
      if (Math.abs(this.fase.mundo.metrosDeX(this.jogador.x) - rnFinal.x) < 1) {
        this.fimAvisado = true;
        this.concluida = true;
        const r = this.gravarConclusao(0);
        this.hud.avisar(
          t('fase.fim', { tempo: formatarTempo(this.tempoS), recorde: r.novoTempo ? t('fase.recorde') : '' }),
          5000,
        );
        this.time.delayedCall(4000, () => this.scene.start('Mapa', { modo: this.modo }));
      }
    }
  }

  // ——— sessão da spec 004 ———

  private gravar(save: Save): void {
    this.save = save;
    if (!this.disputa) this.ctx.saves.gravar(save);
  }

  private gravarConclusao(estrelas: Estrelas): { novoTempo: boolean; novasEstrelas: boolean } {
    const chave = this.modo === 'treinamento' ? 'treinamento' : this.dificuldade;
    const saida = this.nivelamento?.saidaFase ?? 'final';
    const r = registrarConclusao(
      this.save,
      this.faseId,
      chave,
      { tempoS: this.tempoS, estrelas },
      hoje(),
      saida,
    );
    this.gravar(r.save);
    return r;
  }

  private criarPiquetes(): void {
    const { def, perfil, mundo } = this.fase;
    this.piquetes = piquetesDaFase(entidadesAtivas(def.entidades ?? [], this.partida), perfil);
    for (const pq of this.piquetes) {
      if (this.coletados.has(pq.id)) continue;
      const x = Math.round(mundo.xDeMetros(pq.x) / SUB);
      const y = Math.round(mundo.yDeZ(pq.z) / SUB);
      const sp = this.add.image(x, y, 'piquete').setOrigin(0.5, 0.5).setDepth(PROFUNDIDADE.marco);
      this.tweens.add({
        targets: sp,
        y: y - 2,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.spritesPiquete.set(pq.id, sp);
    }
  }

  // ——— Bestiário e EPIs (spec 005) ———

  private criarCriaturas(): void {
    const { def, perfil } = this.fase;
    const ativas = entidadesAtivas(def.entidades ?? [], this.partida);
    this.criaturas = criarCriaturas(ativas, perfil);
    this.caixas = caixasDaFase(ativas, perfil);
    const disp = this.disputa;
    if (this.itensAtivos && disp) {
      const rnFinal = def.rns.find((r) => r.tipo === 'final');
      this.caixasDisputa = caixasDeDisputa(
        perfil,
        def.inicio.xRomario,
        rnFinal?.x ?? def.limites.xMax,
        disp.params.caixasEspacamentoM,
        this.caixas.map((c) => c.x),
      );
    }
    if (this.criaturas.length === 0 && this.caixas.length === 0 && !this.itensAtivos) return;
    this.controleCriaturas = new ControleCriaturas(
      this,
      this.fase,
      this.criaturas,
      this.caixas,
      topoDaFase(this.fase),
      this.hud.camada,
    );
    for (const cx of this.caixasDisputa) this.controleCriaturas.adicionarCaixaDisputa(cx);
    this.nevoa = this.add
      .image(0, 0, 'nevoa')
      .setOrigin(0.5, 1)
      .setDepth(PROFUNDIDADE.jogador + 1)
      .setVisible(false);
  }

  /** Um passo das criaturas, das caixas e dos EPIs; devolve true se Romário foi derrotado. */
  private passoBestiario(apertos: ReadonlySet<string>): boolean {
    const { mundo, perfil, def } = this.fase;
    const j = this.jogador;
    const p = this.bestiario;
    const x = mundo.metrosDeX(j.x);
    const z = mundo.zDeY(j.y);
    avancarEPI(this.epi, DT);

    // Caixa de equipamento: botão de ação (correr) no chão, perto dela (FR-007).
    if (apertos.has('correr') && j.noChao) {
      const caixa = caixaAoAlcance(this.caixas, this.caixasAbertas, x, z, p);
      if (caixa) {
        this.caixasAbertas.add(caixa.id);
        receberEPI(this.epi, caixa.conteudo, p);
        this.controleCriaturas?.abrirCaixa(caixa.id, caixa.conteudo);
        this.hud.avisar(`${t(`epi.${caixa.conteudo}.nome`)}! ${t(`epi.${caixa.conteudo}.funcao`)}`, 6000);
      }
    }

    // Caixa de disputa (spec 009, US4): um item por vez em mãos, com recarga depois de lançar.
    if (this.itensAtivos) {
      if (apertos.has('correr') && j.noChao) this.abrirCaixaDisputa(x, z);
      if (apertos.has('item')) this.usarItem();
    }

    // Os animais fogem do desmoronamento (Speedrun).
    const f = this.frente;
    if (f && !emGraca(f))
      for (const c of this.criaturas)
        if (c.x < f.x + 1 && c.estado !== 'fugindo' && c.estado !== 'fora' && c.estado !== 'carregada')
          afugentar(c, f.x - 10);

    const disparada = j.estado === 'disparada';
    const eventosCriaturas = atualizarCriaturas(
      this.criaturas,
      {
        perfil,
        xMin: def.limites.xMin,
        xMax: def.limites.xMax,
        romario: { x, z, dir: j.direcao, disparada },
        repelente: this.epi.repelenteS > 0,
        xMiraEmEspera: this.controle?.xMiraEmEspera ?? null,
        obstaculos: this.obstaculos(),
      },
      p,
      DT,
    );
    for (const ev of eventosCriaturas) {
      if (ev.tipo === 'perturbou') this.perturbar(ev.x, ev.id.startsWith('saci'));
      else if (ev.tipo === 'sobreviveu') this.hud.avisar(t('mula.fugiu'), 4000);
    }

    // Lagartonho pula a bola do tatu que passa por ele.
    const lagarto = this.controle?.xLagartoM;
    if (lagarto !== undefined)
      for (const c of this.criaturas)
        if (c.tipo === 'tatu' && c.estado === 'rolando' && Math.abs(c.x - lagarto) < 0.6)
          this.controle!.pularNoLugar();

    const eventos = interagir(
      this.criaturas,
      {
        x,
        z,
        zAnterior: this.zAnterior,
        caindo: j.vy > 0 && !j.noChao,
        noChao: j.noChao,
        disparada,
        dir: j.direcao,
      },
      this.epi,
      this.entrada.ativa('correr'),
      perfil,
      p,
    );
    let quicou = false;
    for (const ev of eventos) {
      if (ev.tipo === 'pisou' && !quicou) {
        quicou = true;
        this.som('pisao');
        quicar(j, this.p, this.entrada.ativa('pular'), p.epi.quiqueSemPulo);
        this.poeira(j.x / SUB, j.y / SUB, 0);
      } else if (ev.tipo === 'dissipou') this.hud.avisar(t('saci.risada'), 3000);
      else if (ev.tipo === 'pegou')
        this.hud.avisar(t('tatu.carregando', { tecla: this.nomeTecla('correr') }), 4000);
      else if (ev.tipo === 'dano') {
        this.quadrosDeDano = 24;
        const r = sofrerDano(this.epi, p);
        if (r === 'perneira') this.hud.avisar(t('epi.perneiraPerdida'), 3000);
        else if (r === 'derrota') {
          this.derrota('dano');
          return true;
        }
      }
    }

    // Primeiro encontro com cada criatura: dica e registro no bestiário (FR-009).
    if (this.quadros % 15 === 0) {
      const vistos = encontradas(this.criaturas, { x, z }, 12);
      if (vistos.length) {
        // Na disputa nada é gravado (FR-014): o bestiário global só avança no jogo solo.
        const r = this.disputa
          ? { novos: [] as string[], registro: null }
          : registrarEncontros(lerBestiario(lerGlobal(CHAVE_BESTIARIO)), vistos);
        if (r.registro && r.novos.length) {
          gravarGlobal(CHAVE_BESTIARIO, JSON.stringify(r.registro));
          this.hud.avisar(t(`encontro.${r.novos[0]!}`), 6000);
        }
      }
    }
    return false;
  }

  /** Etiqueta "[tecla]: abrir" sobre a caixa de equipamento fechada ao alcance de Romário. */
  private etiquetarCaixa(): void {
    const cc = this.controleCriaturas;
    if (!cc || (this.caixas.length === 0 && this.caixasDisputa.length === 0)) return;
    const { mundo } = this.fase;
    const j = this.jogador;
    const caixa = caixaAoAlcance(
      this.caixas,
      this.caixasAbertas,
      mundo.metrosDeX(j.x),
      mundo.zDeY(j.y),
      this.bestiario,
    );
    const cam = this.cameras.main;
    if (caixa) {
      cc.etiquetarCaixa(
        caixa,
        t('caixa.abrir', { tecla: this.nomeTecla('correr') }),
        cam.scrollX,
        cam.scrollY,
      );
      return;
    }
    const deDisputa = this.caixaDisputaPerto();
    cc.etiquetarCaixa(deDisputa, deDisputa ? this.textoCaixaDisputa() : '', cam.scrollX, cam.scrollY);
  }

  /** Plataformas sólidas e barreiras ativas, em metros, que barram o tatu (retângulos do domínio). */
  private obstaculos(): readonly Obstaculo[] {
    if (!this.obstaculosFase) {
      const { mundo } = this.fase;
      this.obstaculosFase = mundo.plataformas
        .filter((pl) => !pl.atravessavel)
        .map((pl) => ({
          x0: mundo.metrosDeX(pl.x0),
          x1: mundo.metrosDeX(pl.x1),
          zBase: mundo.zDeY(pl.yBase),
          zTopo: mundo.zDeY(pl.yTopo),
        }));
    }
    const barreiras = this.fase.mundo.barreiras
      .filter((b) => b.ativa)
      .map((b) => ({
        x0: this.fase.mundo.metrosDeX(b.x),
        x1: this.fase.mundo.metrosDeX(b.x),
        zBase: -Infinity,
        zTopo: Infinity,
      }));
    return [...this.obstaculosFase, ...barreiras];
  }

  /** Bola do tatu ou Saci alcançou a mira de ré em espera (FR-004). */
  private perturbar(xMira: number, saci: boolean): void {
    const c = this.controle;
    if (!c || c.xMiraEmEspera === null || Math.abs(c.xMiraEmEspera - xMira) > 0.6) return;
    const r = c.lev.perturbarRe();
    if (r.ok) {
      c.balancarMiraRe();
      this.hud.avisar(t(saci ? 'perturbacao.saci' : 'perturbacao.tatu', { mm: fmt(r.mm, 1, true) }), 7000);
    } else if (r.motivo === 'rn') {
      c.balancarMiraRe();
      this.hud.avisar(t('perturbacao.rn'), 4000);
    }
  }

  /** Sprite de Romário com os EPIs complementares, piscando enquanto invulnerável; névoa do repelente. */
  private desenharEPI(): void {
    const e = this.epi;
    const sufixo = e.perneira && e.luvas ? '-pl' : e.perneira ? '-p' : e.luvas ? '-l' : '';
    const textura = `${this.personagem}${sufixo}`;
    if (textura !== this.texturaRomario) {
      this.texturaRomario = textura;
      this.sprite.setTexture(textura, this.quadroDoSprite());
    }
    this.sprite.setAlpha(e.invulneravelS > 0 && Math.floor(e.invulneravelS * 12) % 2 === 0 ? 0.35 : 1);
    this.nevoa
      ?.setVisible(e.repelenteS > 0)
      .setPosition(this.sprite.x, this.sprite.y + 3)
      .setAlpha(0.5 + 0.3 * Math.sin(this.quadros / 6));
  }

  private linhaEPI(): string | null {
    const e = this.epi;
    const itens = [
      ...(e.perneira ? [t('hud.epiPerneira')] : []),
      ...(e.luvas ? [t('hud.epiLuvas')] : []),
      ...(e.repelenteS > 0 ? [t('hud.epiRepelente', { s: Math.ceil(e.repelenteS) })] : []),
    ];
    return itens.length ? t('hud.epi', { lista: itens.join(' · ') }) : null;
  }

  /** Coleta piquetes ao toque; a cada 100, +1 vida no Speedrun (US4.3). */
  private recolherPiquetes(): void {
    if (this.piquetes.length === 0) return;
    const { mundo } = this.fase;
    const novos = tocarPiquetes(
      this.piquetes,
      this.coletados,
      mundo.metrosDeX(this.jogador.x),
      mundo.zDeY(this.jogador.y),
    );
    if (novos.length === 0) return;
    this.som('piquete');
    for (const id of novos) {
      this.coletados.add(id);
      const sp = this.spritesPiquete.get(id);
      if (!sp) continue;
      this.tweens.killTweensOf(sp);
      this.tweens.add({
        targets: sp,
        y: sp.y - 14,
        alpha: 0,
        duration: 300,
        onComplete: () => sp.destroy(),
      });
    }
    const r = coletarPiquetes(this.save, novos.length, this.ctx.modos!);
    this.gravar(r.save);
    if (r.vidasGanhas > 0) this.hud.avisar(t('piquete.vida', { n: this.ctx.modos!.piquetesPorVida }), 3000);
  }

  private retomadaAtual(): Retomada {
    return {
      nivelamento: this.nivelamento?.retomada() ?? { fechadas: [], tentativa: 1 },
      tempoS: this.tempoS,
      piquetesColetados: [...this.coletados],
    };
  }

  /** Recomeça no checkpoint (ou no início) com as seções fechadas preservadas. */
  private reiniciarNoCheckpoint(): void {
    this.scene.restart({
      faseId: this.faseId,
      modo: this.modo,
      dificuldade: this.dificuldade,
      semente: this.semente,
      retomada: this.retomadaAtual(),
      disputa: this.disputa ?? undefined,
    } satisfies DadosFase);
  }

  /** Derrota no Speedrun (FR-004): −1 vida, Romário cai; checkpoint ou fim de jogo (US4). */
  private derrota(motivo: MotivoDerrota, texto?: string): void {
    if (this.derrotado) return;
    this.derrotado = true;
    // Disputa (FR-007): sem vidas; penalidade de tempo e volta ao último ponto seguro.
    const r = this.disputa
      ? { save: this.save, fimDeGame: false, fimDeJogo: false }
      : perderVida(this.save, this.ctx.modos!);
    if (this.disputa) this.penalizar(motivo);
    else {
      this.ctx.audio.tocarFaixa('derrota');
      this.gravar(r.save);
    }
    this.sprite.setFrame('cair');
    this.tweens.add({
      targets: this.sprite,
      y: this.sprite.y - 24,
      duration: 260,
      ease: 'Quad.easeOut',
      yoyo: false,
      onComplete: () =>
        this.tweens.add({ targets: this.sprite, y: this.sprite.y + 260, duration: 900, ease: 'Quad.easeIn' }),
    });
    const msg = texto ?? t(this.disputa ? `disputa.derrota.${motivo}` : `derrota.${motivo}`);
    if (this.disputa) this.hud.avisar(`${msg} ${this.textoPenalidade()}`, 4000);
    else this.hud.avisar(r.fimDeJogo ? msg : `${msg} ${t('derrota.vida', { vidas: r.save.vidas })}`, 4000);
    this.atualizarStatus();
    this.time.delayedCall(1800, () => (r.fimDeJogo ? this.fimDeJogo() : this.reiniciarNoCheckpoint()));
  }

  /** 0 vidas: aviso e volta ao mapa com as vidas restauradas (US4.2). */
  private fimDeJogo(): void {
    this.encerrada = true;
    this.ctx.toque.mostrar(false);
    const camada = this.ctx.overlay.camada('tela tela-pausa tela-fim-de-jogo');
    const vidas = this.save.vidas;
    const sair = () => this.scene.start('Mapa', { modo: this.modo, aviso: t('mapa.fimDeJogo', { vidas }) });
    const menu = new Menu(this.ctx, camada, [{ rotulo: () => t('fimDeJogo.voltar'), acao: sair }], {
      titulo: () => t('fimDeJogo.titulo'),
      subtitulo: () => t('fimDeJogo.texto', { vidas }),
      aoVoltar: sair,
    });
    this.limpar.push(() => {
      menu.destruir();
      camada.remove();
    });
  }

  /** Seção rejeitada (002 FR-017c): Speedrun = derrota; Treinamento = recomeça a seção sem custo (US1.4). */
  private aoRejeitar(r: ResultadoFechamento, lev: Levantamento): void {
    const lim = this.controle!.lev.cfg.regras.limiteErroGrosseiroM;
    const ec = fmt(Math.abs(r.ecMm) / 1000, 3);
    if (this.partida.vidas) {
      this.derrota('rejeitado', t('derrota.rejeitado', { ec, lim: fmt(lim, 2) }));
      return;
    }
    this.derrotado = true;
    if (this.disputa) this.penalizar('rejeitado');
    else this.ctx.audio.tocarFaixa('derrota');
    const aviso = t('nivel.rejeitadoTreino', { ec, lim: fmt(lim, 2), rn: lev.cfg.rnInicial.id });
    this.hud.avisar(this.disputa ? `${aviso} ${this.textoPenalidade()}` : aviso, 5000);
    this.time.delayedCall(2500, () => this.reiniciarNoCheckpoint());
  }

  private iniciarLevantamento(regras: Regras, nivelamento: NivelamentoFase): void {
    this.controle = new ControleLevantamento(this, this.fase, {
      regras,
      nivelamento,
      topoDe: topoDaFase(this.fase),
      hud: this.hud,
      camadaEtiquetas: this.hud.camada,
      nomeTeclaInstalar: () => this.nomeTecla('instalar'),
      mostrarMotivos: () => this.save.mostrarMotivos,
      som: (nome) => this.som(nome),
      auxiliar: this.disputa?.auxiliar,
      aoRejeitar: (r, lev) => this.aoRejeitar(r, lev),
      aoFechar: (nf) => {
        if (this.disputa) return this.concluirNaDisputa(nf);
        this.encerrada = true;
        this.concluida = true;
        this.ctx.audio.efeito('conclusao');
        this.time.delayedCall(900, () => this.ctx.audio.tocarFaixa('vitoria'));
        const recorde = this.gravarConclusao(nf.estrelas);
        this.ctx.toque.mostrar(false);
        this.resultado = new TelaResultado(
          this.ctx,
          {
            fase: this.fase,
            nivelamento: nf,
            semente: this.semente,
            modo: () =>
              this.modo === 'treinamento'
                ? t('modo.treinamento')
                : t('modo.speedrun', { dificuldade: t(`dificuldade.${this.dificuldade}`) }),
            tempoS: this.tempoS,
            novoRecorde: recorde.novoTempo || recorde.novasEstrelas,
          },
          {
            jogarDeNovo: () =>
              this.scene.restart({ faseId: this.faseId, modo: this.modo, dificuldade: this.dificuldade }),
            sair: () => this.scene.start('Mapa', { modo: this.modo }),
          },
        );
      },
    });
    this.miniPerfil = new MiniPerfil(this.hud.camada, this.fase);
  }

  // ——— disputa em tela dividida (spec 009) ———

  /** Efeito sonoro com o pan da pista na disputa (FR-015). */
  private som(nome: string): void {
    this.ctx.audio.efeito(nome, this.disputa?.pan ?? 0);
  }

  /** Tecla (ou botão) de uma ação nas dicas: a do jogador na disputa, a do mapa de teclas no jogo solo. */
  private nomeTecla(acao: 'correr' | 'instalar' | 'item'): string {
    if (this.disputa) return this.disputa.nomeTecla(acao);
    return acao === 'item' ? '' : this.ctx.config.teclado[acao].map(nomeDaTecla).join('/');
  }

  // ——— itens de disputa (spec 009, FR-010, US4) ———

  /** Há caixas e itens nesta pista: só na disputa e sem a opção "sem atrapalhar". */
  private get itensAtivos(): boolean {
    return this.disputa !== null && !this.disputa.semAtrapalhar;
  }

  private caixaDisputaPerto(): CaixaDisputa | null {
    if (this.caixasDisputa.length === 0) return null;
    const { mundo } = this.fase;
    return caixaDisputaAoAlcance(
      this.caixasDisputa,
      this.caixasDisputaAbertas,
      mundo.metrosDeX(this.jogador.x),
      mundo.zDeY(this.jogador.y),
      this.bestiario.epi.alcanceCaixaM,
    );
  }

  /** Texto da etiqueta sobre a caixa de disputa: abrir, ou por que ainda não dá (mão cheia / recarga). */
  private textoCaixaDisputa(): string {
    if (this.reserva.podeAbrir(this.tempoS)) return t('caixa.abrir', { tecla: this.nomeTecla('correr') });
    if (this.reserva.item) return t('disputa.caixa.maoCheia', { tecla: this.nomeTecla('item') });
    return t('disputa.caixa.recarga', { s: Math.ceil(this.reserva.recargaRestanteS(this.tempoS)) });
  }

  private abrirCaixaDisputa(x: number, z: number): void {
    const disp = this.disputa!;
    const caixa = caixaDisputaAoAlcance(
      this.caixasDisputa,
      this.caixasDisputaAbertas,
      x,
      z,
      this.bestiario.epi.alcanceCaixaM,
    );
    if (!caixa || !this.reserva.podeAbrir(this.tempoS)) return;
    const item = itemDaCaixa(this.semente, caixa.indice, disp.params.itens);
    this.reserva.abrir(item, this.tempoS);
    this.caixasDisputaAbertas.add(caixa.id);
    this.controleCriaturas?.abrirCaixaDisputa(caixa.id, item);
    this.som('piquete');
    this.hud.avisar(
      t('disputa.item.recebeu', { item: t(`item.${item}`), tecla: this.nomeTecla('item') }),
      4000,
    );
  }

  /** "Usar item": lança o item da mão na pista do rival; se ele não puder recebê-lo agora, o item fica na mão. */
  private usarItem(): void {
    const disp = this.disputa!;
    const item = this.reserva.item;
    if (!item) return;
    if (!disp.lancarNoRival(item)) {
      this.hud.avisar(t('disputa.item.semAlvo'), 2500);
      return;
    }
    this.reserva.usar(this.tempoS, disp.params.recargaItemS);
    this.som('fita');
    this.hud.avisar(t('disputa.item.lancado', { item: t(`item.${item}`) }), 3000);
  }

  /**
   * Item lançado pelo rival: vira uma criatura da spec 005 à frente de quem joga, indo para a mira de ré dele.
   * Devolve false se a pista não pode recebê-lo (terminou, derrotada, sem chão à frente ou sem itens).
   */
  receberItemDoRival(tipo: TipoItem): boolean {
    const disp = this.disputa;
    const cc = this.controleCriaturas;
    if (
      !disp ||
      !cc ||
      !this.itensAtivos ||
      !this.jogador ||
      this.terminou ||
      this.derrotado ||
      this.encerrada
    )
      return false;
    const { mundo, perfil, def } = this.fase;
    const c = criaturaDoItem(
      tipo,
      {
        xRival: mundo.metrosDeX(this.jogador.x),
        dirRival: this.jogador.direcao,
        xMiraEmEspera: this.controle?.xMiraEmEspera ?? null,
        xMin: def.limites.xMin,
        xMax: def.limites.xMax,
      },
      perfil,
      disp.params.lancamentoAFrenteM,
      `item-${++this.itensRecebidos}`,
    );
    if (!c) return false;
    this.criaturas.push(c);
    cc.adicionar(c);
    return true;
  }

  private penalizar(motivo: string): void {
    if (!this.disputa) return;
    this.disputa.sessao.penalizar(this.disputa.indice);
    this.disputa.aoPenalizar(motivo);
  }

  private textoPenalidade(): string {
    return t('disputa.penalidade', { s: this.disputa?.params.penalidadeS ?? 0 });
  }

  /** Última seção fechada na disputa: a pista congela comemorando e a sessão decide o fim (FR-008). */
  private concluirNaDisputa(nf: NivelamentoFase): void {
    const disp = this.disputa!;
    this.encerrada = true;
    this.concluida = true;
    this.fimAvisado = true;
    this.som('conclusao');
    this.sprite.setFrame('comemorar');
    this.hud.avisar(t('disputa.concluiu'), 6000);
    disp.sessao.concluir(
      disp.indice,
      fechamentoDaDisputa(nf.fechadas.map((f) => ({ ecMm: f.resultado.ecMm, tMm: f.resultado.tMm }))),
    );
    disp.aoConcluir(nf);
  }

  private quadroDoSprite(): string {
    const j = this.jogador;
    if (this.quadrosDeDano > 0) return 'dano';
    // Poses do levantamento (FR-002): arremessando o bastão e fincando a mira (parado, durante o lance).
    const estado = this.controle?.estado;
    if (estado === 'mirando' || estado === 'voando') return 'arremessar';
    if (j.estado === 'parado' && (estado === 'indo' || estado === 'lendoRe')) return 'instalar';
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
        return this.passada.quadroDisparada;
      default:
        return this.passada.quadroAndar;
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

  /** Centraliza a câmera no alvo (início, reaparecimento) sem interpolar a partir da posição antiga. */
  private centralizarCamera(): void {
    this.camera.centralizar(this.alvoCamera());
    this.camAnterior = { x: this.camera.scrollX, y: this.camera.scrollY };
  }

  /**
   * Posiciona Romário e a câmera interpolados com o mesmo fator do passo fixo. A câmera é arredondada para o
   * pixel e Romário é posto a partir dela pela diferença arredondada: assim, quando a câmera o acompanha, ele
   * fica parado na tela e o cenário rola em pixels inteiros, sem o vaivém de 1 px de arredondamentos separados.
   */
  private desenharJogador(alfa: number): void {
    const x = (this.anterior.x + (this.jogador.x - this.anterior.x) * alfa) / SUB;
    const y = (this.anterior.y + (this.jogador.y - this.anterior.y) * alfa) / SUB;
    const cx = this.camAnterior.x + (this.camera.scrollX - this.camAnterior.x) * alfa;
    const cy = this.camAnterior.y + (this.camera.scrollY - this.camAnterior.y) * alfa;
    const rx = Math.round(cx);
    const ry = Math.round(cy);
    this.rolagem = { x: rx, y: ry };
    this.cameras.main.setScroll(rx, ry);
    this.sprite.setPosition(rx + Math.round(x - cx), ry + Math.round(y - cy));
  }

  private pausar(motivo = '', origem = 'acao'): void {
    if (this.pausa || !this.jogador) return;
    if (this.disputa) return this.disputa.pedirPausa(motivo, origem);
    this.pausas.push(origem);
    this.scene.pause();
    this.ctx.toque.mostrar(false);
    this.pausa = new TelaPausa(
      this.ctx,
      {
        continuar: () => this.retomar(),
        reiniciar: () => {
          this.fecharPausa();
          this.scene.restart({ faseId: this.faseId, modo: this.modo, dificuldade: this.dificuldade });
        },
        sair: () => {
          this.fecharPausa();
          this.scene.start('Mapa', { modo: this.modo });
        },
        caderneta: this.nivelamento ? () => tabelaCaderneta(this.nivelamento!.linhasCaderneta()) : undefined,
        motivos: this.controle
          ? {
              ligado: () => this.save.mostrarMotivos,
              alternar: () => this.gravar(alternarMotivos(this.save)),
            }
          : undefined,
      },
      motivo,
    );
  }

  private fecharPausa(): void {
    this.pausa?.fechar();
    this.pausa = null;
  }

  /** Disputa: a cena da disputa retoma a pista depois da pausa; zera o acúmulo de tempo e os apertos. */
  retomarDisputa(): void {
    this.retomadoEm = performance.now();
    this.entrada.descartarApertos();
    this.laco.reiniciar();
  }

  /** Caderneta da pista (resultado da disputa): lances fechados e o da seção aberta. */
  linhasCaderneta(): LinhaCaderneta[] {
    return this.nivelamento?.linhasCaderneta() ?? [];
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
    this.controleCriaturas?.destruir();
    this.miniPerfil?.destruir();
    this.hud?.destruir();
    for (const fn of this.limpar) fn();
    this.limpar = [];
  }
}
