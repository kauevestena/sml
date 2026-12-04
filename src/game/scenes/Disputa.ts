/**
 * Cena da disputa em tela dividida (spec 009): lobby (fase, modo, dificuldade, layout e dispositivos), as duas pistas
 * (uma `CenaFase` por jogador, cada uma na sua metade da tela), a contagem de largada, a pausa das duas pistas, o
 * resultado, a revanche e o placar da sessão. Esta cena é dona do relógio da sessão e de todo o estado da disputa; as
 * pistas só jogam. Nada é lido nem gravado nos saves (FR-014): as preferências ficam em chave própria.
 */
import Phaser from 'phaser';
import { validarParametrosFisica } from '../../domain/fisica/parametros.ts';
import { carregarFase, type FaseCarregada, type FaseDef } from '../../domain/fase/carregarFase.ts';
import { DIFICULDADES, type Dificuldade } from '../../domain/modos/modos.ts';
import { carregarRegras, resolverRegras, type Regras } from '../../domain/nivelamento/regras.ts';
import type { NivelamentoFase } from '../../domain/nivelamento/secoes.ts';
import { Atribuicao, dicasDoLobby, type Jogador } from '../../domain/versus/atribuicao.ts';
import { MODOS_DISPUTA, type ModoDisputa } from '../../domain/versus/decisao.ts';
import { fechamentoDaDisputa } from '../../domain/versus/fechamento.ts';
import { carregarVersus, type ParametrosVersus } from '../../domain/versus/parametros.ts';
import { Placar } from '../../domain/versus/placar.ts';
import { tempoReferenciaS } from '../../domain/versus/referencia.ts';
import { sementeDaRevanche } from '../../domain/versus/semente.ts';
import { Disputa, type IndicePista } from '../../domain/versus/sessao.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { faixaDaFase } from '../audio/faixas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { FASES_CAMPANHA } from '../fases.ts';
import {
  alternarLayout,
  caixaDaPista,
  origemDaPista,
  panDaPista,
  tamanhoDaTela,
  type Layout,
} from '../disputa/layout.ts';
import {
  AUXILIARES,
  nomeComPersonagem,
  nomeDaAcao,
  nomeDoDispositivo,
  nomeDoJogador,
  PERSONAGENS,
} from '../disputa/dispositivos.ts';
import { conteudoResultado, type PistaResultado } from '../disputa/resultado.ts';
import { ALTURA_PISTA, LARGURA_PISTA, type DadosPistaDisputa } from '../disputa/tipos.ts';
import { FonteGamepadIndice, primeiroGamepadComBotao } from '../input/gamepad.ts';
import { PassoFixo } from '../loop/passoFixo.ts';
import { tabelaCaderneta } from '../ui/caderneta.ts';
import { baixarCsvCaderneta } from '../ui/csvCaderneta.ts';
import { Menu, type ItemMenu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';
import { TelaTeclasDisputa } from '../ui/teclasDisputa.ts';
import type { CenaFase, DadosFase } from './FaseTeste.ts';
import { cenarioDeFundo } from './Titulo.ts';
import type { Parallax } from '../render/parallax.ts';

/** Pausa entre o fim da sessão e a tela de resultado, para ver o último instante nas pistas. */
const ATRASO_RESULTADO_MS = 1400;
/** Quanto tempo o "Já!" fica na tela depois da largada (s). */
const DURACAO_JA_S = 0.8;
/** Depois de retomar, ignora a tecla de pausa por um instante (o mesmo aperto não vale duas vezes). */
const TRAVA_PAUSA_MS = 250;
const PASSO_S = 1 / 60;
const CHAVES_PISTA = ['Pista1', 'Pista2'] as const;

type Etapa = 'lobby' | 'partida';

export class CenaDisputa extends Phaser.Scene {
  private ctx!: Contexto;
  private etapa: Etapa = 'lobby';
  private params!: ParametrosVersus;
  private regrasBase!: ReturnType<typeof carregarRegras>;
  private vCorrerMS = 0;
  private erro = false;

  private atribuicao = new Atribuicao();
  private placar = new Placar();
  private faseId: string = FASES_CAMPANHA[0];
  private mensagem = '';
  private fundo: Parallax | null = null;
  private rolagem = 0;
  private camada: HTMLElement | null = null;
  private menu: Menu | null = null;
  private limpar: (() => void)[] = [];

  // Partida
  private sessao: Disputa | null = null;
  private fase: FaseCarregada | null = null;
  private tRefS = 0;
  private semente0 = 0;
  private revanches = 0;
  private relogio = new PassoFixo();
  private pistasProntas = 0;
  private pausada = false;
  private motivoPausa = '';
  private retomadoEm = Number.NEGATIVE_INFINITY;
  private resultadoAgendado = false;
  private raizPistas: HTMLElement | null = null;
  private caixas: HTMLElement[] = [];
  private contagem: HTMLElement | null = null;
  private textoContagem = '';
  private camadaPausa: HTMLElement | null = null;
  private camadaResultado: HTMLElement | null = null;
  private gamepads: FonteGamepadIndice[] = [];
  private concluidas: (NivelamentoFase | null)[] = [null, null];
  private readonly refPorFase = new Map<string, number>();
  /** Histórico exposto só no modo e2e. */
  private pausas: string[] = [];
  private penalidades: { pista: number; motivo: string }[] = [];

  constructor() {
    super('Disputa');
  }

  init(): void {
    this.etapa = 'lobby';
    this.erro = false;
    this.atribuicao = new Atribuicao();
    this.placar = new Placar();
    this.mensagem = '';
    this.fundo = null;
    this.rolagem = 0;
    this.camada = null;
    this.menu = null;
    this.limpar = [];
    this.sessao = null;
    this.fase = null;
    this.revanches = 0;
    this.pistasProntas = 0;
    this.pausada = false;
    this.motivoPausa = '';
    this.retomadoEm = Number.NEGATIVE_INFINITY;
    this.resultadoAgendado = false;
    this.raizPistas = null;
    this.caixas = [];
    this.contagem = null;
    this.textoContagem = '';
    this.camadaPausa = null;
    this.camadaResultado = null;
    this.gamepads = [];
    this.concluidas = [null, null];
    this.pausas = [];
    this.penalidades = [];
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('versus', `${base}data/versus.json`);
    this.load.json('fisica', `${base}data/fisica.json`);
    this.load.json('regras', `${base}data/regras.json`);
    this.load.json('bestiario', `${base}data/bestiario.json`);
    for (const id of FASES_CAMPANHA) this.load.json(`fase:${id}`, `${base}data/fases/${id}.json`);
  }

  create(): void {
    this.ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    const ctx = this.ctx;
    ctx.toque.mostrar(false);
    ctx.entrada.descartarApertos();
    ctx.aoDesconectarGamepad = null;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.encerrar());
    try {
      this.params = carregarVersus(this.cache.json.get('versus'));
      this.regrasBase = carregarRegras(this.cache.json.get('regras'));
      // t_ref usa a velocidade de corrida de referência: px/quadro a 60 Hz e 16 px/m → m/s (como no `validar-fases`).
      this.vCorrerMS = (validarParametrosFisica(this.cache.json.get('fisica')).correrVelMax * 60) / 16;
    } catch (erro) {
      this.erro = true;
      this.mostrarErro((erro as Error).message);
      return;
    }
    const prefs = ctx.prefsDisputa;
    this.faseId = (FASES_CAMPANHA as readonly string[]).includes(prefs.fase ?? '')
      ? prefs.fase!
      : FASES_CAMPANHA[0];

    this.fundo = cenarioDeFundo(this, false);
    ctx.audio.tocarFaixa('mapa');
    ctx.tecladoDisputa.ativar(true);
    this.registrarEntradas();
    this.abrirLobby();
    if (ctx.e2e) (window as unknown as Record<string, unknown>).__STR__ = this.ganchoE2e();
  }

  override update(_tempo: number, delta: number): void {
    if (this.erro) return;
    if (this.etapa === 'lobby') {
      this.rolagem += delta * 0.02;
      this.fundo?.atualizar(this.rolagem, 0, delta);
      this.atribuirGamepads();
      return;
    }
    if (this.pausada) {
      this.atribuirGamepads();
      return;
    }
    const sessao = this.sessao;
    if (!sessao || this.pistasProntas < 2) return;
    this.relogio.avancar(delta, () => sessao.avancar(PASSO_S));
    this.atualizarContagem();
    if (sessao.estado === 'resultado' && !this.resultadoAgendado) {
      this.resultadoAgendado = true;
      this.time.delayedCall(ATRASO_RESULTADO_MS, () => {
        if (this.sessao === sessao && this.etapa === 'partida') this.mostrarResultado();
      });
    }
  }

  // ——— entradas, dispositivos e pausa automática ———

  private registrarEntradas(): void {
    const ctx = this.ctx;
    const aoPreStep = () => {
      if (this.etapa === 'partida') for (const g of this.gamepads) g.atualizar();
    };
    this.game.events.on(Phaser.Core.Events.PRE_STEP, aoPreStep);
    const aoDesconectar = (e: GamepadEvent) => this.aoDesconectarControle(e.gamepad.index);
    window.addEventListener('gamepaddisconnected', aoDesconectar);
    const aoPerderFoco = () => this.pausar('', 'foco');
    const aoMudarVisibilidade = () => document.hidden && this.pausar('', 'visibilidade');
    window.addEventListener('blur', aoPerderFoco);
    document.addEventListener('visibilitychange', aoMudarVisibilidade);
    this.limpar.push(
      () => this.game.events.off(Phaser.Core.Events.PRE_STEP, aoPreStep),
      () => window.removeEventListener('gamepaddisconnected', aoDesconectar),
      () => window.removeEventListener('blur', aoPerderFoco),
      () => document.removeEventListener('visibilitychange', aoMudarVisibilidade),
      // Teclado: a tecla de correr de um jogador o põe no lugar (as setas só navegam o menu).
      ctx.tecladoDisputa.aoTecla((jogador, acao) => {
        // Sem menu aberto (tela de teclas) ou com a partida rolando, a tecla de correr não atribui nada.
        if (acao !== 'correr' || !this.menu || (this.etapa === 'partida' && !this.pausada)) return;
        if (this.atribuicao.apertarTeclado(jogador) !== null) this.aoAtribuir();
      }),
      // Esc e Enter pausam a partida (o controle de cada jogador pausa pelo Start, dentro da pista).
      ctx.entrada.aoApertar((acao, origem) => {
        if (acao === 'pausa' && origem === 'teclado' && performance.now() - this.retomadoEm > TRAVA_PAUSA_MS)
          this.pausar('', 'acao');
      }),
    );
  }

  /** Primeiro controle sem dono com um botão apertado ocupa o primeiro lugar vazio. Devolve true se atribuiu. */
  private atribuirGamepads(): boolean {
    if (typeof navigator.getGamepads !== 'function') return false;
    const donos = new Set<number>();
    for (const j of [0, 1] as const) {
      const f = this.atribuicao.fonte(j);
      if (f?.tipo === 'gamepad') donos.add(f.indice);
    }
    const indice = primeiroGamepadComBotao(navigator.getGamepads(), donos);
    if (indice === null || this.atribuicao.apertarGamepad(indice) === null) return false;
    this.aoAtribuir();
    return true;
  }

  private aoAtribuir(): void {
    if (this.etapa === 'partida') this.configurarDispositivos();
    this.mensagem = '';
    this.menu?.desenhar();
  }

  private aoDesconectarControle(indice: number): void {
    const jogador = this.atribuicao.desconectarGamepad(indice);
    if (jogador === null) return;
    if (this.etapa === 'partida') {
      this.configurarDispositivos();
      this.pausar(t('disputa.pausa.desconectado', { jogador: nomeDoJogador(jogador) }), 'gamepad');
      this.motivoPausa = t('disputa.pausa.desconectado', { jogador: nomeDoJogador(jogador) });
    }
    this.menu?.desenhar();
  }

  /** Liga o teclado e o controle de cada jogador conforme a atribuição. */
  private configurarDispositivos(): void {
    for (const j of [0, 1] as const) {
      const fonte = this.atribuicao.fonte(j);
      this.ctx.tecladoDisputa.habilitar(j, fonte?.tipo === 'teclado');
      this.gamepads[j]?.definirIndice(fonte?.tipo === 'gamepad' ? fonte.indice : null);
    }
  }

  // ——— lobby ———

  private salvarPrefs(
    patch: Partial<
      Pick<Contexto['prefsDisputa'], 'modo' | 'fase' | 'dificuldade' | 'layout' | 'semAtrapalhar'>
    >,
  ): void {
    this.ctx.salvarPrefsDisputa({ ...this.ctx.prefsDisputa, ...patch });
  }

  private nomeDaFase(id: string): string {
    const def = this.cache.json.get(`fase:${id}`) as FaseDef | undefined;
    return `${id} — ${def?.nome[idiomaAtual()] ?? id}`;
  }

  private abrirLobby(inicial = 9): void {
    const ctx = this.ctx;
    this.etapa = 'lobby';
    this.menu?.destruir();
    this.camada ??= ctx.overlay.camada('tela tela-disputa');
    const prefs = () => ctx.prefsDisputa;
    const proximo = <T>(lista: readonly T[], atual: T): T =>
      lista[(lista.indexOf(atual) + 1) % lista.length]!;
    const linhaJogador = (j: Jogador): ItemMenu => ({
      rotulo: () =>
        t('disputa.lobby.jogador', {
          jogador: nomeComPersonagem(j),
          dispositivo: nomeDoDispositivo(this.atribuicao.fonte(j), prefs().teclas, j),
        }),
      detalhe: () => (this.atribuicao.fonte(j) ? t('disputa.lobby.liberarDica') : ''),
      acao: () => {
        this.atribuicao.liberar(j);
        this.menu?.desenhar();
      },
    });
    const itens: ItemMenu[] = [
      {
        rotulo: () => t('disputa.lobby.fase', { fase: this.nomeDaFase(this.faseId) }),
        acao: () => {
          this.faseId = proximo(FASES_CAMPANHA, this.faseId as (typeof FASES_CAMPANHA)[number]);
          this.salvarPrefs({ fase: this.faseId });
          this.menu?.desenhar();
        },
      },
      {
        rotulo: () => t('disputa.lobby.modo', { modo: t(`disputa.modo.${prefs().modo}`) }),
        detalhe: () => t(`disputa.modo.${prefs().modo}.desc`),
        acao: () => {
          this.salvarPrefs({ modo: proximo<ModoDisputa>(MODOS_DISPUTA, prefs().modo) });
          this.menu?.desenhar();
        },
      },
      {
        rotulo: () => t('disputa.lobby.dificuldade', { nome: t(`dificuldade.${prefs().dificuldade}`) }),
        acao: () => {
          this.salvarPrefs({ dificuldade: proximo<Dificuldade>(DIFICULDADES, prefs().dificuldade) });
          this.menu?.desenhar();
        },
      },
      {
        rotulo: () => t('disputa.lobby.layout', { layout: t(`disputa.layout.${prefs().layout}`) }),
        acao: () => {
          this.salvarPrefs({ layout: alternarLayout(prefs().layout) });
          this.menu?.desenhar();
        },
      },
      {
        rotulo: () =>
          t('disputa.lobby.atrapalhar', {
            estado: t(prefs().semAtrapalhar ? 'disputa.lobby.nao' : 'disputa.lobby.sim'),
          }),
        detalhe: () => t('disputa.lobby.atrapalhar.desc'),
        acao: () => {
          this.salvarPrefs({ semAtrapalhar: !prefs().semAtrapalhar });
          this.menu?.desenhar();
        },
      },
      linhaJogador(0),
      linhaJogador(1),
      {
        rotulo: () => t('disputa.lobby.trocar'),
        acao: () => {
          this.atribuicao.trocar();
          this.menu?.desenhar();
        },
      },
      { rotulo: () => t('opcoes.teclasDisputa'), acao: () => this.abrirTeclas() },
      { rotulo: () => t('disputa.lobby.comecar'), acao: () => this.iniciarPartida() },
      { rotulo: () => t('disputa.voltarTitulo'), acao: () => this.voltarAoTitulo() },
    ];
    this.menu = new Menu(ctx, this.camada, itens, {
      titulo: () => t('disputa.lobby.titulo'),
      subtitulo: () => t('disputa.lobby.subtitulo'),
      rodape: () => this.rodapeDoLobby(),
      aoVoltar: () => this.voltarAoTitulo(),
      classe: 'menu-disputa',
      inicial,
      consumirAperto: () => this.atribuirGamepads(),
    });
  }

  private rodapeDoLobby(): string {
    const pads =
      typeof navigator.getGamepads === 'function'
        ? Array.from(navigator.getGamepads()).filter((p) => p !== null).length
        : 0;
    const dicas = dicasDoLobby(pads, this.atribuicao);
    return [
      this.mensagem,
      dicas.recomendarControle ? t('disputa.lobby.dicaControle') : '',
      dicas.avisoTeclado ? t('disputa.lobby.dicaTeclado') : '',
    ]
      .filter((s) => s !== '')
      .join(' ');
  }

  private abrirTeclas(): void {
    this.menu?.destruir();
    this.menu = null;
    this.camada?.remove();
    this.camada = null;
    // As teclas da disputa são remapeadas aqui sem as ações de jogo ligadas: só o menu usa o teclado.
    new TelaTeclasDisputa(this.ctx, () => this.abrirLobby(8));
  }

  // ——— partida ———

  private iniciarPartida(): void {
    if (!this.atribuicao.pronta()) {
      this.mensagem = t('disputa.lobby.faltaJogador');
      this.menu?.desenhar();
      return;
    }
    const prefs = this.ctx.prefsDisputa;
    this.salvarPrefs({ fase: this.faseId });
    try {
      this.fase = carregarFase(this.cache.json.get(`fase:${this.faseId}`));
      const chave = `${this.faseId}|${prefs.dificuldade}`;
      let tRef = this.refPorFase.get(chave);
      if (tRef === undefined) {
        const regras: Regras = resolverRegras(this.regrasBase, this.fase.def.regras);
        tRef = tempoReferenciaS(this.fase, regras, prefs.dificuldade, this.ctx.modos!, this.vCorrerMS);
        this.refPorFase.set(chave, tRef);
      }
      this.tRefS = tRef;
    } catch (erro) {
      this.mensagem = (erro as Error).message;
      this.menu?.desenhar();
      return;
    }
    const daUrl = new URLSearchParams(window.location.search).get('semente');
    this.semente0 = daUrl && /^\d+$/.test(daUrl) ? Number(daUrl) : Math.floor(Math.random() * 2 ** 31);
    this.revanches = 0;
    this.menu?.destruir();
    this.menu = null;
    this.camada?.remove();
    this.camada = null;
    this.prepararTela(prefs.layout);
    this.novaRodada(this.semente0);
  }

  /** Tela dividida: tamanho do jogo, uma caixa HTML por pista, dispositivos e leitura dos controles. */
  private prepararTela(layout: Layout): void {
    const ctx = this.ctx;
    this.etapa = 'partida';
    this.cameras.main.setVisible(false);
    const tela = tamanhoDaTela(layout);
    ctx.redimensionar(tela.largura, tela.altura);
    this.raizPistas = ctx.overlay.camada('pistas');
    this.caixas = [];
    for (const i of [0, 1] as const) {
      const q = caixaDaPista(layout, i);
      const caixa = el('div', `pista pista-${i + 1}`);
      caixa.style.left = `calc(var(--u) * ${q.left})`;
      caixa.style.top = `calc(var(--u) * ${q.top})`;
      caixa.style.width = `calc(var(--u) * ${q.width})`;
      caixa.style.height = `calc(var(--u) * ${q.height})`;
      caixa.appendChild(
        el('div', 'pista-selo', `${t('disputa.pista', { n: i + 1 })} · ${t(`personagem.${PERSONAGENS[i]}`)}`),
      );
      this.raizPistas.appendChild(caixa);
      this.caixas.push(caixa);
    }
    this.gamepads = [0, 1].map((i) => new FonteGamepadIndice(ctx.entradasDisputa[i]!, () => undefined));
    this.configurarDispositivos();
    this.contagem = ctx.overlay.camada('tela tela-contagem');
    this.contagem.setAttribute('aria-live', 'assertive');
    this.textoContagem = '';
  }

  /** Cria a sessão e (re)lança as duas pistas com a semente da rodada. */
  private novaRodada(semente: number): void {
    const prefs = this.ctx.prefsDisputa;
    const fase = this.fase!;
    this.sessao = new Disputa({ modo: prefs.modo, params: this.params, tRefS: this.tRefS });
    this.relogio = new PassoFixo();
    this.pistasProntas = 0;
    this.pausada = false;
    this.resultadoAgendado = false;
    this.retomadoEm = performance.now();
    this.concluidas = [null, null];
    this.penalidades = [];
    this.ctx.audio.tocarFaixa(faixaDaFase(fase.def.mundo));
    for (const i of [0, 1] as const) {
      const chave = CHAVES_PISTA[i];
      this.scene.get(chave).events.once(Phaser.Scenes.Events.CREATE, () => this.pistasProntas++);
      this.scene.launch(chave, {
        faseId: this.faseId,
        modo: 'treinamento',
        dificuldade: prefs.dificuldade,
        semente,
        disputa: this.dadosDaPista(i),
      } satisfies DadosFase);
    }
  }

  private dadosDaPista(i: IndicePista): DadosPistaDisputa {
    const prefs = this.ctx.prefsDisputa;
    return {
      indice: i,
      modoDisputa: prefs.modo,
      params: this.params,
      tRefS: this.tRefS,
      sessao: this.sessao!,
      entrada: this.ctx.entradasDisputa[i],
      personagem: PERSONAGENS[i],
      auxiliar: AUXILIARES[i],
      origem: origemDaPista(prefs.layout, i),
      raizHtml: this.caixas[i]!,
      rotulo: t('disputa.pista', { n: i + 1 }),
      pan: panDaPista(i),
      nomeTecla: (acao) => nomeDaAcao(this.atribuicao.fonte(i), prefs.teclas, i, acao),
      pedirPausa: (motivo, origem) => this.pausar(motivo, origem),
      aoConcluir: (nf) => (this.concluidas[i] = nf),
      aoPenalizar: (motivo) => this.penalidades.push({ pista: i, motivo }),
      semAtrapalhar: prefs.semAtrapalhar,
      // O item vai para a pista do outro jogador (US4); a pista dele decide se pode recebê-lo.
      lancarNoRival: (item) => {
        const rival: IndicePista = i === 0 ? 1 : 0;
        return (this.scene.get(CHAVES_PISTA[rival]) as CenaFase).receberItemDoRival(item);
      },
    };
  }

  /** Contagem de largada (3, 2, 1) e "Já!" no centro da tela. */
  private atualizarContagem(): void {
    const s = this.sessao;
    if (!s || !this.contagem) return;
    let texto = '';
    if (s.estado === 'contagem') texto = String(Math.max(1, Math.ceil(s.contagemRestanteS)));
    else if (s.relogioS < DURACAO_JA_S) texto = t('disputa.ja');
    if (texto === this.textoContagem) return;
    this.textoContagem = texto;
    this.contagem.replaceChildren(...(texto ? [el('div', 'contagem-numero', texto)] : []));
  }

  // ——— pausa ———

  private pausar(motivo: string, origem: string): void {
    const s = this.sessao;
    if (this.etapa !== 'partida' || this.pausada || !s || s.estado === 'resultado' || this.pistasProntas < 2)
      return;
    this.pausada = true;
    this.motivoPausa = motivo;
    this.pausas.push(origem);
    for (const chave of CHAVES_PISTA) this.scene.pause(chave);
    this.camadaPausa = this.ctx.overlay.camada('tela tela-pausa');
    this.mensagem = '';
    this.menu = new Menu(
      this.ctx,
      this.camadaPausa,
      [
        { rotulo: () => t('pausa.continuar'), acao: () => this.retomar() },
        { rotulo: () => t('disputa.trocarConfig'), acao: () => this.trocarConfiguracao() },
        { rotulo: () => t('disputa.voltarTitulo'), acao: () => this.voltarAoTitulo() },
      ],
      {
        titulo: () => t('pausa.titulo'),
        subtitulo: () => this.motivoPausa,
        rodape: () => this.mensagem,
        aoVoltar: () => this.retomar(),
        consumirAperto: () => this.atribuirGamepads(),
      },
    );
  }

  private retomar(): void {
    if (!this.atribuicao.pronta()) {
      this.mensagem = t('disputa.pausa.faltaDispositivo');
      this.menu?.desenhar();
      return;
    }
    this.menu?.destruir();
    this.menu = null;
    this.camadaPausa?.remove();
    this.camadaPausa = null;
    this.configurarDispositivos();
    this.pausada = false;
    this.retomadoEm = performance.now();
    this.relogio = new PassoFixo();
    for (const chave of CHAVES_PISTA) {
      this.scene.resume(chave);
      (this.scene.get(chave) as CenaFase).retomarDisputa();
    }
  }

  // ——— resultado ———

  private pistaResultado(i: IndicePista): PistaResultado {
    const s = this.sessao!;
    const nf = this.concluidas[i];
    const f = nf
      ? fechamentoDaDisputa(nf.fechadas.map((x) => ({ ecMm: x.resultado.ecMm, tMm: x.resultado.tMm })))
      : null;
    return {
      nome: nomeComPersonagem(i),
      concluiu: s.jaConcluiu(i),
      tempoS: s.tempoFinalS(i),
      penalidades: s.penalidades(i),
      ecMm: f?.ecMm ?? null,
      toleranciaMm: f?.toleranciaMm ?? null,
      estrelas: nf ? nf.estrelas : null,
    };
  }

  private mostrarResultado(): void {
    const s = this.sessao!;
    const r = s.resultado!;
    this.placar.registrar(r.vencedor);
    this.ctx.audio.tocarFaixa(r.vencedor === 'semVencedor' ? 'derrota' : 'vitoria');
    this.camadaResultado = this.ctx.overlay.camada('tela tela-resultado');
    this.abrirMenuResultado();
  }

  private abrirMenuResultado(): void {
    const s = this.sessao!;
    const r = s.resultado!;
    this.menu?.destruir();
    const itens: ItemMenu[] = [
      { rotulo: () => t('disputa.resultado.revanche'), acao: () => this.revanche() },
      ...([0, 1] as const).map((i): ItemMenu => ({
        rotulo: () => t('disputa.resultado.caderneta', { jogador: nomeDoJogador(i) }),
        acao: () => this.abrirCaderneta(i),
      })),
      { rotulo: () => t('disputa.trocarConfig'), acao: () => this.trocarConfiguracao() },
      { rotulo: () => t('disputa.voltarTitulo'), acao: () => this.voltarAoTitulo() },
    ];
    this.menu = new Menu(this.ctx, this.camadaResultado!, itens, {
      cabecalho: () =>
        conteudoResultado(r, [this.pistaResultado(0), this.pistaResultado(1)], this.placar.resumo()),
      aoVoltar: () => this.trocarConfiguracao(),
      classe: 'menu-resultado',
    });
  }

  private linhasDaPista(i: IndicePista) {
    return (this.scene.get(CHAVES_PISTA[i]) as CenaFase).linhasCaderneta();
  }

  /** Caderneta de uma pista, com exportação em CSV; "Voltar" retorna ao resultado. */
  private abrirCaderneta(i: IndicePista): void {
    this.menu?.destruir();
    const voltar = () => this.abrirMenuResultado();
    this.menu = new Menu(
      this.ctx,
      this.camadaResultado!,
      [
        {
          rotulo: () => t('disputa.resultado.csv', { jogador: nomeDoJogador(i) }),
          acao: () =>
            baixarCsvCaderneta(
              this.linhasDaPista(i),
              `caderneta-${this.faseId}-${this.semente0}-j${i + 1}.csv`,
            ),
        },
        { rotulo: () => t('menu.voltar'), acao: voltar },
      ],
      {
        cabecalho: () => {
          const caixa = el('div', 'resultado');
          caixa.append(
            el('h1', 'menu-titulo', t('disputa.resultado.caderneta', { jogador: nomeDoJogador(i) })),
            tabelaCaderneta(this.linhasDaPista(i)),
          );
          return caixa;
        },
        aoVoltar: voltar,
        classe: 'menu-resultado',
      },
    );
  }

  /** Nova rodada com a mesma configuração e novos erros de leitura (FR-009). */
  private revanche(): void {
    this.menu?.destruir();
    this.menu = null;
    this.camadaResultado?.remove();
    this.camadaResultado = null;
    this.revanches++;
    this.textoContagem = '';
    this.novaRodada(sementeDaRevanche(this.semente0, this.revanches));
  }

  // ——— saídas ———

  /** Desmonta a partida (pistas, caixas, contagem, menus) e devolve o jogo ao tamanho normal. */
  private desmontarPartida(saindo = false): void {
    this.menu?.destruir();
    this.menu = null;
    this.camadaPausa?.remove();
    this.camadaPausa = null;
    this.camadaResultado?.remove();
    this.camadaResultado = null;
    this.contagem?.remove();
    this.contagem = null;
    this.raizPistas?.remove();
    this.raizPistas = null;
    this.caixas = [];
    for (const chave of CHAVES_PISTA)
      if (this.scene.isActive(chave) || this.scene.isPaused(chave)) this.scene.stop(chave);
    for (const g of this.gamepads) g.destruir();
    this.gamepads = [];
    for (const j of [0, 1] as const) this.ctx.tecladoDisputa.habilitar(j, false);
    this.sessao = null;
    this.pausada = false;
    // Ao sair, as câmeras da cena já foram desmontadas pelo Phaser (evento SHUTDOWN).
    if (!saindo) this.cameras.main.setVisible(true);
    this.ctx.redimensionar(LARGURA_PISTA, ALTURA_PISTA);
  }

  private trocarConfiguracao(): void {
    this.desmontarPartida();
    this.mensagem = '';
    this.camada = null;
    this.abrirLobby();
  }

  private voltarAoTitulo(): void {
    this.scene.start('Titulo');
  }

  private encerrar(): void {
    if (this.etapa === 'partida' || this.sessao) this.desmontarPartida(true);
    this.menu?.destruir();
    this.menu = null;
    this.camada?.remove();
    this.camada = null;
    for (const fn of this.limpar) fn();
    this.limpar = [];
    if (this.ctx) {
      this.ctx.tecladoDisputa.ativar(false);
      this.ctx.entrada.descartarApertos();
    }
    this.fundo = null;
  }

  private mostrarErro(mensagem: string): void {
    const camada = this.ctx.overlay.camada('tela tela-erro');
    camada.appendChild(el('p', 'erro', t('erro.carregar', { mensagem })));
    this.limpar.push(() => camada.remove());
  }

  /** Gancho de testes e2e (`?e2e`): estado da disputa e dos dispositivos. */
  private ganchoE2e() {
    const dispositivo = (j: Jogador) => {
      const f = this.atribuicao.fonte(j);
      return f ? (f.tipo === 'teclado' ? 'teclado' : `controle${f.indice}`) : null;
    };
    return {
      cena: () => 'Disputa',
      etapa: () => this.etapa,
      idioma: idiomaAtual,
      dispositivos: () => [dispositivo(0), dispositivo(1)],
      pausada: () => this.pausada,
      pausas: () => this.pausas,
      placar: () => this.placar.resumo(),
      penalidades: () => this.penalidades,
      semente: () =>
        this.revanches === 0 ? this.semente0 : sementeDaRevanche(this.semente0, this.revanches),
      revanches: () => this.revanches,
      tRefS: () => this.tRefS,
      sessao: () => {
        const s = this.sessao;
        if (!s) return null;
        return {
          estado: s.estado,
          relogioS: s.relogioS,
          contagemRestanteS: s.contagemRestanteS,
          janelaRestanteS: s.janelaRestanteS,
          concluiu: [s.jaConcluiu(0), s.jaConcluiu(1)],
          penalidades: [s.penalidades(0), s.penalidades(1)],
          tempoFinalS: [s.tempoFinalS(0), s.tempoFinalS(1)],
          resultado: s.resultado,
        };
      },
    };
  }
}
