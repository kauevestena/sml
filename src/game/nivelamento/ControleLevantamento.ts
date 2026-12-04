/**
 * Liga o levantamento do domínio (src/domain/nivelamento) à cena: tecla "instalar", miras fincadas, Lagartonho
 * correndo ao ponto médio e montando o nível, linha de visada com as leituras, retorno da mira à aljava, faixa
 * válida, HUD de levantamento e fechamento na RN final (spec 002, US1–US4 e US6).
 *
 * O movimento de Romário nunca é travado; enquanto um lance está sendo lido, a aljava fica vazia.
 */
import Phaser from 'phaser';
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import type { EstadoJogador } from '../../domain/fisica/controlador.ts';
import { SUB } from '../../domain/fisica/parametros.ts';
import {
  ARREMESSO_PADRAO,
  trajetoria,
  velocidadeDoTempo,
  type Trajetoria,
} from '../../domain/nivelamento/arremesso.ts';
import { naFaixa, type RegraFaixa } from '../../domain/nivelamento/faixaValida.ts';
import type { ResultadoFechamento } from '../../domain/nivelamento/fechamento.ts';
import type { IdMira, LanceGeometrico } from '../../domain/nivelamento/lance.ts';
import {
  TOLERANCIA_RN_M,
  type Levantamento,
  type MotivoRecusa,
} from '../../domain/nivelamento/levantamento.ts';
import type { RNSecao } from '../../domain/nivelamento/levantamento.ts';
import type { NivelamentoFase } from '../../domain/nivelamento/secoes.ts';
import { pontoProtegido } from '../../domain/modos/colapso.ts';
import { duracaoLagartoS, TEMPOS_LANCE } from '../../domain/modos/tempos.ts';
import type { Regras } from '../../domain/nivelamento/regras.ts';
import { formatarDms, type LanceTrigonometrico } from '../../domain/nivelamento/trigonometrico.ts';
import type { RegraZona } from '../../domain/nivelamento/zonaAlvo.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { COR_ZONA, pintarFaixa } from '../arte/faixa.ts';
import { PRISMA_PX } from '../arte/topografia.ts';
import { substituir } from '../arte/texturas.ts';
import type { TopoDe } from '../arte/terreno.ts';
import { PROFUNDIDADE } from '../render/terrenoRenderer.ts';
import { seguirAlvo, type EstadoSeguidor } from '../render/seguidor.ts';
import type { Hud } from '../scenes/Hud.ts';
import { el } from '../ui/overlay.ts';
import { estrelasTexto } from '../ui/tempo.ts';

export type EstadoLevantamento =
  | 'livre'
  | 'indo'
  | 'lendoRe'
  | 'lendoVante'
  | 'devolvendo'
  | 'fim'
  // Nivelamento trigonométrico (spec 003):
  | 'prisma'
  | 'mirando'
  | 'voando'
  | 'retornando'
  | 'medindo';

/** Segurar "instalar" por mais que isto (ms) no modo prisma começa a mirar; menos é um toque (volta à mira). */
const TOQUE_MS = 250;

export interface OpcoesControle {
  readonly regras: Regras;
  /** Seções da fase (spec 004): o levantamento atual é sempre `nivelamento.atual`. */
  readonly nivelamento: NivelamentoFase;
  readonly topoDe: TopoDe;
  readonly hud: Hud;
  /** Camada HTML para as etiquetas de leitura (posicionadas em px do jogo). */
  readonly camadaEtiquetas: HTMLElement;
  /** Fase concluída (última seção fechada, aprovada ou fora da tolerância). */
  readonly aoFechar: (nivelamento: NivelamentoFase) => void;
  /** Seção rejeitada por erro grosseiro (002 FR-017c): a cena decide o custo (spec 004). */
  readonly aoRejeitar: (resultado: ResultadoFechamento, lev: Levantamento) => void;
  /** Seção intermediária concluída: a RN vira checkpoint (spec 004 FR-007). */
  readonly aoCheckpoint?: (rn: RNSecao) => void;
  /** Etiquetas de motivo perto dos trechos inválidos (002 US3; opção do save na spec 004). */
  readonly mostrarMotivos: () => boolean;
  readonly nomeTeclaInstalar: () => string;
  /** Efeito sonoro (spec 008, FR-016): instalar, recusada, fita, secao. */
  readonly som?: (nome: string) => void;
  /** Auxiliar da pista (spec 009, FR-012): Lagartonho (padrão) ou Teiúzito, com a mesma função e animações. */
  readonly auxiliar?: 'lagartonho' | 'teiuzito';
}

const LUNETA_PX = 24;
const P = ARREMESSO_PADRAO;
const TL = TEMPOS_LANCE;

/** Formata número no idioma atual com casas fixas. */
export function fmt(valor: number, casas: number, sinal = false): string {
  const texto = valor.toLocaleString(idiomaAtual(), {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
  const limpo = /^-0[.,]?0*$/.test(texto) ? texto.slice(1) : texto;
  return sinal && valor > 0 && Number(limpo.replace(',', '.')) !== 0 ? `+${limpo}` : limpo;
}

export class ControleLevantamento {
  estado: EstadoLevantamento = 'livre';
  private readonly cena: Phaser.Scene;
  private readonly fase: FaseCarregada;
  private readonly op: OpcoesControle;
  private readonly miras = new Map<IdMira, Phaser.GameObjects.Image>();
  private readonly aljava: Phaser.GameObjects.Image;
  private readonly lagarto: Phaser.GameObjects.Sprite;
  private readonly auxiliar: 'lagartonho' | 'teiuzito';
  private readonly linha: Phaser.GameObjects.Graphics;
  private faixa: Phaser.GameObjects.Image | null = null;
  private tripe: Phaser.GameObjects.Image | null = null;
  private readonly etiquetas: { el: HTMLElement; x: number; y: number }[] = [];
  private avisouRn = false;
  private motivo: { el: HTMLElement; regra: string } | null = null;
  private versaoFaixa = 0;
  // Trigonométrico.
  private readonly trajeto: Phaser.GameObjects.Graphics;
  private readonly bastaoVoo: Phaser.GameObjects.Image;
  private readonly fitas = new Map<string, Phaser.GameObjects.Image>();
  private avisouFitaEm = -Infinity;
  private estacao: Phaser.GameObjects.Image | null = null;
  private estacaoPronta = false;
  private medicaoPendente = false;
  private miraGuardada: IdMira | null = null;
  private zona: Phaser.GameObjects.Image | null = null;
  private relogio = 0;
  private segurandoDesde: number | null = null;
  private tempoMira = 0;
  /** Ângulo de arremesso (graus); exposto para o e2e. */
  angulo = P.anguloInicialGraus;
  private previsto: Trajetoria | null = null;
  private voo: { t: Trajetoria; i: number } | null = null;
  private pulando = false;
  /** Velocidade do auxiliar ao acompanhar o topógrafo (aceleração e frenagem suaves). */
  private readonly seguidor: EstadoSeguidor = { x: 0, v: 0, andando: false };
  private ultimoJogador: EstadoJogador | null = null;
  /** Onde está a estação total no trigonométrico (ponto protegido enquanto mede — spec 004). */
  private xEstacaoM = 0;

  constructor(cena: Phaser.Scene, fase: FaseCarregada, op: OpcoesControle) {
    this.cena = cena;
    this.fase = fase;
    this.op = op;
    this.auxiliar = op.auxiliar ?? 'lagartonho';
    const ini = this.lev.cfg.rnInicial;
    this.linha = cena.add.graphics().setDepth(PROFUNDIDADE.jogador + 1);
    this.trajeto = cena.add.graphics().setDepth(PROFUNDIDADE.jogador + 1);
    this.bastaoVoo = cena.add
      .image(0, 0, 'bastao')
      .setOrigin(0.5, 1)
      .setDepth(PROFUNDIDADE.marco + 1)
      .setVisible(false);
    // Fita zebrada na borda de cada abismo (barreira ativa até a medição — FR-002); as de abismos já medidos
    // (antes do checkpoint) ficam recolhidas.
    for (const b of fase.mundo.barreiras.filter((x) => x.ativa)) {
      const x = b.x / SUB;
      this.fitas.set(
        b.id,
        cena.add
          .image(x, this.yChao(x - 4) + 1, 'fita')
          .setOrigin(0.5, 1)
          .setDepth(PROFUNDIDADE.marco + 1),
      );
    }
    this.aljava = cena.add.image(0, 0, 'mira-aljava').setDepth(PROFUNDIDADE.jogador - 1);
    const xL = this.xPx(ini.x) - 24;
    this.lagarto = cena.add
      .sprite(xL, this.yChao(xL), this.auxiliar, 'correr1')
      .setOrigin(0.5, 1)
      .setDepth(PROFUNDIDADE.jogador - 2);
    this.plantarMira(this.lev.re.miraId, this.lev.re.x, 0);
    this.desenharFaixa();
    this.atualizarHud();
    op.hud.avisar(t('nivel.instrucao', { tecla: op.nomeTeclaInstalar() }), 6000);
  }

  /** Levantamento da seção atual (spec 004: a fase pode ter várias seções). */
  get lev(): Levantamento {
    return this.op.nivelamento.atual;
  }

  // ——— conversões ———
  private xPx(xM: number): number {
    return this.fase.mundo.xDeMetros(xM) / SUB;
  }

  private xM(xPx: number): number {
    return this.fase.mundo.metrosDeX(xPx * SUB);
  }

  private yChao(xPx: number): number {
    return Math.round(this.op.topoDe(Math.round(xPx)) ?? 0);
  }

  // ——— ação "instalar/trocar" (contextual — research §5 da 003) ———
  /** Mira em andamento: a cena zera o movimento de Romário. */
  get mirando(): boolean {
    return this.estado === 'mirando';
  }

  apertarInstalar(j: EstadoJogador): void {
    if (this.estado === 'fim') return;
    if (this.estado === 'prisma') {
      this.segurandoDesde = this.relogio;
      return;
    }
    if (this.estado !== 'livre') return this.recusar('semMira');
    const x = this.fase.mundo.metrosDeX(j.x);
    const naRn = Math.abs(x - this.lev.cfg.rnFinal.x) <= TOLERANCIA_RN_M;
    if (!naRn && !naFaixa(this.lev.faixa, x) && j.noChao && this.lev.podeTrocar(x))
      return this.trocarParaPrisma(x);
    const r = this.lev.instalar(x, j.vx / SUB, j.noChao);
    if (!r.ok) return this.recusar(r.regra);
    if (r.lance.tipo === 'geometrico') this.executarLance(r.lance, r.fechamento);
  }

  soltarInstalar(): void {
    if (this.segurandoDesde === null) return;
    const duracao = this.relogio - this.segurandoDesde;
    this.segurandoDesde = null;
    if (this.estado === 'mirando') this.arremessar();
    else if (this.estado === 'prisma' && duracao < TOQUE_MS) this.voltarParaMira();
  }

  /** Cima/baixo ajustam o ângulo do arremesso enquanto mira (chamado a cada passo fixo). */
  ajustarMira(cima: boolean, baixo: boolean, dtS: number): void {
    if (this.estado !== 'mirando') return;
    const passo = 40 * dtS * ((cima ? 1 : 0) - (baixo ? 1 : 0));
    this.angulo = Phaser.Math.Clamp(this.angulo + passo, P.anguloMinGraus, P.anguloMaxGraus);
  }

  /** Mensagem quando o bastão não crava na zona-alvo (FR-004, US2). */
  private recusarZona(regra: RegraZona | 'parede'): void {
    this.op.som?.('recusada');
    this.op.hud.avisar(
      t(`nivel.zona.${regra}`, {
        rn: this.lev.cfg.rnFinal.id,
        fonte: this.op.regras.fontes.distTrigMaxM ?? '',
      }),
      4500,
    );
  }

  private recusar(regra: MotivoRecusa): void {
    this.op.som?.('recusada');
    const { regras } = this.op;
    const fontes: Partial<Record<RegraFaixa, string>> = {
      visadaMax: regras.fontes.visadaMaxM,
      soloNivel: regras.fontes.difVisadasMaxM,
      difVisadas: regras.fontes.difVisadasMaxM,
      alturaMinVisada: regras.fontes.alturaMinVisadaM,
      obstrucao: regras.fontes.alturaMinVisadaM,
    };
    this.op.hud.avisar(
      t(`nivel.motivo.${regra}`, {
        max: regras.visadaMaxM,
        min: regras.lanceMinM,
        mira: fmt(regras.comprimentoMiraM, 2),
        rn: this.lev.cfg.rnFinal.id,
        fonte: fontes[regra as RegraFaixa] ?? '',
        tecla: this.op.nomeTeclaInstalar(),
        auxiliar: t(`personagem.${this.auxiliar}`),
      }),
      4500,
    );
  }

  // ——— Nivelamento trigonométrico (spec 003) ———
  private trocarParaPrisma(x: number): void {
    const r = this.lev.trocarEquipamento(x);
    if (!r.ok) return this.recusar('semMira');
    this.estado = 'prisma';
    this.estacaoPronta = false;
    this.medicaoPendente = false;
    this.angulo = P.anguloInicialGraus;
    this.faixa?.setVisible(false);
    this.desenharZona();
    this.op.hud.avisar(
      t('nivel.trocaPrisma', {
        tecla: this.op.nomeTeclaInstalar(),
        auxiliar: t(`personagem.${this.auxiliar}`),
      }),
      7000,
    );
    // Lagartonho leva a estação total ao último PM (a mira de lá fica guardada até o fim da medição).
    this.xEstacaoM = this.lev.re.x;
    const xPm = this.xPx(this.lev.re.x);
    this.correrLagarto(xPm - 9, () => {
      this.miraGuardada = this.lev.re.miraId;
      this.miras.get(this.miraGuardada)?.setVisible(false);
      this.estacao?.destroy();
      this.estacao = this.cena.add
        .image(xPm, this.yChao(xPm) + 1, 'estacao')
        .setOrigin(0.5, 1)
        .setDepth(PROFUNDIDADE.jogador - 3);
      this.lagarto.stop().setFrame('estacao').setFlipX(false);
      this.estacaoPronta = true;
      this.atualizarHud();
      if (this.medicaoPendente) this.medir();
    });
    this.atualizarHud();
  }

  private voltarParaMira(): void {
    this.lev.trocarEquipamento(0);
    this.cena.tweens.killTweensOf(this.lagarto);
    this.recolherEstacao();
    this.zona?.destroy();
    this.zona = null;
    this.trajeto.clear();
    this.estado = 'livre';
    this.desenharFaixa();
    this.op.hud.avisar(t('nivel.trocaMira'), 2500);
    this.atualizarHud();
  }

  private recolherEstacao(): void {
    this.estacao?.destroy();
    this.estacao = null;
    this.estacaoPronta = false;
    if (this.miraGuardada !== null) this.miras.get(this.miraGuardada)?.setVisible(true);
    this.miraGuardada = null;
  }

  private posicaoMao(): { xM: number; zM: number; dir: 1 | -1 } {
    const j = this.ultimoJogador!;
    return {
      xM: this.fase.mundo.metrosDeX(j.x),
      zM: this.fase.mundo.zDeY(j.y),
      dir: j.direcao,
    };
  }

  private calcularTrajetoria(): Trajetoria {
    const m = this.posicaoMao();
    return trajetoria(
      this.fase.perfil,
      m.xM,
      m.zM,
      this.angulo,
      velocidadeDoTempo(this.tempoMira, P),
      m.dir,
      P,
    );
  }

  private desenharPrevisao(): void {
    this.previsto = this.calcularTrajetoria();
    const g = this.trajeto.clear();
    const valido = this.previsto.pouso !== null && this.lev.avaliarPrisma(this.previsto.pouso.x) === null;
    // Arco pontilhado (2 px com sombra escura) para ser legível sobre o céu e o terreno.
    this.previsto.pontos.forEach(([x, z], i) => {
      if (i % 3 !== 0 || i === 0) return;
      const px = Math.round(this.xPx(x));
      const py = Math.round(this.yPx(z));
      g.fillStyle(0x1c1426, 0.8).fillRect(px, py + 1, 2, 2);
      g.fillStyle(valido ? COR_ZONA.base : 0xffffff, 1).fillRect(px, py, 2, 2);
    });
    if (this.previsto.pouso) {
      const px = Math.round(this.xPx(this.previsto.pouso.x));
      const py = Math.round(this.yPx(this.previsto.pouso.z));
      g.fillStyle(valido ? COR_ZONA.base : 0xff4d6d, 1).fillRect(px - 2, py - 1, 5, 1);
    }
  }

  private yPx(zM: number): number {
    return this.fase.mundo.yDeZ(zM) / SUB;
  }

  private arremessar(): void {
    const t0 = this.previsto ?? this.calcularTrajetoria();
    this.trajeto.clear();
    this.voo = { t: t0, i: 0 };
    this.estado = 'voando';
    this.bastaoVoo.setTexture('bastao').setVisible(true).setScale(1);
    this.atualizarHud();
  }

  private avancarVoo(deltaMs: number): void {
    if (!this.voo) return;
    const { t: traj } = this.voo;
    this.voo.i = Math.min(traj.pontos.length - 1, this.voo.i + deltaMs / (1000 / 60));
    const [x, z] = traj.pontos[Math.floor(this.voo.i)]!;
    this.bastaoVoo
      .setOrigin(0.5, 0.5)
      .setPosition(this.xPx(x), this.yPx(z))
      .setRotation(this.voo.i * 0.35);
    if (this.voo.i >= traj.pontos.length - 1) this.fimDoVoo();
  }

  private fimDoVoo(): void {
    const traj = this.voo!.t;
    this.voo = null;
    if (!traj.pouso) {
      this.bastaoVoo.setVisible(false);
      this.recusarZona(traj.motivo === 'parede' ? 'parede' : 'abismo');
      return this.retornarBastao(true);
    }
    // Crava a prumo onde pousou (ou sobre a RN final, se perto dela).
    const fim = this.lev.cfg.rnFinal;
    const xPouso = Math.abs(traj.pouso.x - fim.x) <= TOLERANCIA_RN_M ? fim.x : traj.pouso.x;
    const xp = this.xPx(xPouso);
    this.bastaoVoo
      .setOrigin(0.5, 1)
      .setRotation(0)
      .setPosition(xp, this.yChao(xp) + 1);
    const regra = this.lev.avaliarPrisma(xPouso);
    if (regra) {
      this.recusarZona(regra);
      return this.retornarBastao(false);
    }
    this.pousoM = xPouso;
    this.estado = 'medindo';
    if (this.estacaoPronta) this.medir();
    else this.medicaoPendente = true;
  }

  private pousoM = 0;

  /** Fora da zona-alvo: o bastão volta "magicamente" à mão depois de 1 s (FR-004). */
  private retornarBastao(caiu: boolean): void {
    this.estado = 'retornando';
    this.cena.time.delayedCall(caiu ? 400 : 1000, () => {
      const x0 = this.bastaoVoo.x;
      const y0 = this.bastaoVoo.y;
      const prog = { t: 0 };
      this.bastaoVoo.setVisible(true).setOrigin(0.5, 0.5);
      this.cena.tweens.add({
        targets: prog,
        t: 1,
        duration: 500,
        onUpdate: () => {
          this.bastaoVoo
            .setPosition(
              x0 + (this.aljava.x - x0) * prog.t,
              y0 + (this.aljava.y - y0) * prog.t - Math.sin(prog.t * Math.PI) * 40,
            )
            .setRotation(prog.t * Math.PI * 2);
        },
        onComplete: () => {
          this.bastaoVoo.setVisible(false);
          this.estado = 'prisma';
          this.atualizarHud();
        },
      });
    });
  }

  /** Lagartonho mede Z e Di com a estação sobre o PM; Δh pela eq. 12.32; a fita é recolhida (FR-006, FR-008). */
  private medir(): void {
    this.medicaoPendente = false;
    const ab = this.lev.abismoAFrente();
    const r = this.lev.medirTrigonometrico(this.pousoM);
    if (!r.ok || r.lance.tipo !== 'trigonometrico') {
      if (!r.ok && r.regra !== 'semPrisma' && r.regra !== 'encerrado') this.recusarZona(r.regra);
      return this.retornarBastao(false);
    }
    const lance = r.lance;
    const cena = this.cena;
    const xE = this.xPx(lance.pontoRe.x);
    const xA = this.xPx(lance.pontoVante.x);
    const yE = this.yChao(xE) - LUNETA_PX;
    const yA = this.yChao(xA) + 1 - PRISMA_PX;
    // Visada inclinada da estação ao prisma, tracejada.
    const g = this.linha.clear().fillStyle(COR_ZONA.base, 1);
    const n = Math.max(Math.abs(xA - xE), Math.abs(yA - yE));
    for (let i = 6; i < n; i++) {
      if (i % 6 < 4)
        g.fillRect(Math.round(xE + ((xA - xE) * i) / n), Math.round(yE + ((yA - yE) * i) / n), 1, 1);
    }
    this.limparEtiquetas();
    this.etiqueta(
      t('nivel.trig.medida', { z: formatarDms(lance.zenitalGraus), di: fmt(lance.diM, 3) }),
      xA,
      yA - 6,
    );
    cena.time.delayedCall(TL.medicaoS * 1000, () => {
      this.linha.clear();
      this.limparEtiquetas();
      if (ab) this.recolherFita(ab.id);
      this.mostrarFormula(lance);
      // O bastão vira a mira de ré do próximo lance; a mira guardada no PM antigo volta à aljava.
      this.zona?.destroy();
      this.zona = null;
      this.bastaoVoo.setVisible(false);
      this.plantarMira(this.lev.re.miraId, lance.pontoVante.x, 0);
      this.estacao?.destroy();
      this.estacao = null;
      this.estacaoPronta = false;
      const guardada = this.miraGuardada;
      this.miraGuardada = null;
      if (guardada !== null) this.miras.get(guardada)?.setVisible(true);
      if (r.fechamento && this.fecharSecao(r.fechamento)) return;
      if (guardada !== null) this.devolverMira(guardada);
      else this.aposDevolver();
    });
    this.atualizarHud();
  }

  private mostrarFormula(l: LanceTrigonometrico): void {
    this.op.hud.avisar(
      t('nivel.trig.formula', {
        hi: fmt(l.hiM, 2),
        hs: fmt(l.hsM, 2),
        di: fmt(l.diM, 3),
        z: formatarDms(l.zenitalGraus),
        c: fmt(l.correcaoCrMm, 2),
        dh: fmt(l.desnivelM, 3, true),
      }),
      6000,
    );
  }

  private recolherFita(id: string): void {
    const b = this.fase.mundo.barreiras.find((x) => x.id === id);
    if (b) b.ativa = false;
    const fita = this.fitas.get(id);
    if (fita)
      this.cena.tweens.add({
        targets: fita,
        y: fita.y + 12,
        alpha: 0,
        angle: 30,
        duration: 600,
        onComplete: () => fita.destroy(),
      });
    this.fitas.delete(id);
  }

  private desenharZona(): void {
    const zona = this.lev.zonaAlvo;
    this.zona?.destroy();
    this.zona = null;
    if (!zona) return;
    const px = (i: { x0: number; x1: number }) => ({ x0: this.xPx(i.x0), x1: this.xPx(i.x1) });
    const recorte = pintarFaixa(this.op.topoDe, zona.intervalos.map(px), zona.motivos.map(px), COR_ZONA);
    if (!recorte) return;
    const chave = `${this.cena.scene.key}:zona-alvo`;
    substituir(this.cena, chave, recorte.img);
    this.zona = this.cena.add
      .image(recorte.x, recorte.y, chave)
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDADE.terreno + 1);
  }

  private correrLagarto(destino: number, aoChegar: () => void): void {
    const dist = Math.abs(destino - this.lagarto.x);
    this.correrAnimado().setFlipX(destino < this.lagarto.x);
    this.cena.tweens.add({
      targets: this.lagarto,
      x: destino,
      duration: duracaoLagartoS(dist) * 1000,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.lagarto.setY(this.yChao(this.lagarto.x) + 1),
      onComplete: aoChegar,
    });
  }

  // ——— animação do lance ———
  private executarLance(lance: LanceGeometrico, fechamento: ResultadoFechamento | null): void {
    const cena = this.cena;
    this.op.som?.('instalar');
    const miraRe = lance.pontoRe.miraId;
    this.plantarMira(lance.pontoVante.miraId, lance.pontoVante.x, lance.pontoVante.inclinacaoGraus);
    if (lance.pontoVante.inclinacaoGraus > 0) this.op.hud.avisar(t('nivel.dica.cantoneira'), 6000);
    this.faixa?.setVisible(false);
    this.estado = 'indo';
    this.atualizarHud();

    const xn = this.xPx(lance.xNivel);
    const destino = xn - 9;
    const dist = Math.abs(destino - this.lagarto.x);
    this.correrAnimado().setFlipX(destino < this.lagarto.x);
    cena.tweens.add({
      targets: this.lagarto,
      x: destino,
      duration: duracaoLagartoS(dist) * 1000,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.lagarto.setY(this.yChao(this.lagarto.x)),
      onComplete: () => {
        // Monta o nível (agachado, com o tripé à frente) e então se levanta para ler a mira.
        this.lagarto.stop().setFrame('montar').setFlipX(true);
        cena.time.delayedCall(350, () => {
          if (this.estado === 'lendoRe' || this.estado === 'lendoVante') this.lagarto.setFrame('lendo');
        });
        this.tripe?.destroy();
        this.tripe = cena.add
          .image(xn, this.yChao(xn) + 1, 'nivel')
          .setOrigin(0.5, 1)
          .setDepth(PROFUNDIDADE.jogador - 3);
        this.estado = 'lendoRe';
        cena.time.delayedCall(TL.leituraReS * 1000, () => this.ler(lance, 're'));
        cena.time.delayedCall(TL.leituraVanteS * 1000, () => {
          this.lagarto.setFlipX(false);
          this.estado = 'lendoVante';
          this.ler(lance, 'vante');
        });
        cena.time.delayedCall(TL.fimLeituraS * 1000, () => {
          this.linha.clear();
          this.limparEtiquetas();
          this.atualizarHud();
          this.op.hud.avisar(
            t('nivel.leituras', {
              re: fmt(lance.re.fmM, 3),
              vante: fmt(lance.vante.fmM, 3),
              dh: fmt(lance.desnivelM, 3, true),
            }),
            3500,
          );
          if (fechamento && this.fecharSecao(fechamento)) return;
          this.devolverMira(miraRe);
        });
      },
    });
  }

  /** Linha de visada horizontal (a hi = 1,50 m) até a mira e etiqueta com o fio médio. */
  private ler(lance: LanceGeometrico, lado: 're' | 'vante'): void {
    const xn = this.xPx(lance.xNivel);
    const yLinha = this.yChao(xn) - LUNETA_PX;
    const ponto = lado === 're' ? lance.pontoRe : lance.pontoVante;
    const leitura = lado === 're' ? lance.re : lance.vante;
    const xm = this.xPx(ponto.x);
    this.linha.clear();
    this.linha.fillStyle(lado === 're' ? 0xff4d6d : 0x3ce0ff, 1);
    const passo = xm > xn ? 1 : -1;
    for (let x = xn + passo * 6, i = 0; passo > 0 ? x < xm : x > xm; x += passo, i++) {
      if (i % 6 < 4) this.linha.fillRect(x, yLinha, 1, 1);
    }
    this.linha.fillRect(xm - 3, yLinha, 7, 1);
    this.limparEtiquetas();
    this.etiqueta(
      `${lado === 're' ? 'R' : 'V'} ${fmt(leitura.fmM, 3)}`,
      xm + (passo > 0 ? 5 : -5),
      yLinha - 4,
    );
  }

  private devolverMira(id: IdMira): void {
    const sprite = this.miras.get(id);
    this.estado = 'devolvendo';
    if (!sprite) return this.aposDevolver();
    const x0 = sprite.x;
    const y0 = sprite.y;
    const alvo = { x: this.aljava.x, y: this.aljava.y };
    const prog = { t: 0 };
    this.cena.tweens.add({
      targets: prog,
      t: 1,
      duration: TL.devolverS * 1000,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        // Arco "mágico" da ré antiga até a aljava (alvo atualizado: Romário pode estar andando).
        alvo.x = this.aljava.x;
        alvo.y = this.aljava.y;
        sprite.setPosition(
          x0 + (alvo.x - x0) * prog.t,
          y0 + (alvo.y - y0) * prog.t - Math.sin(prog.t * Math.PI) * 40,
        );
        sprite.setRotation(prog.t * Math.PI * 2).setScale(1 - 0.6 * prog.t);
      },
      onComplete: () => {
        sprite.destroy();
        this.miras.delete(id);
        this.aposDevolver();
      },
    });
  }

  /**
   * Seção fechada numa RN (spec 004): rejeitada → a cena decide o custo; última → fim da fase; intermediária →
   * checkpoint, e a próxima seção começa nela. Devolve false só no último caso (o chamador segue devolvendo a mira
   * de ré à aljava, como num lance comum).
   */
  private fecharSecao(f: ResultadoFechamento): boolean {
    const nf = this.op.nivelamento;
    const lev = this.lev;
    if (f.situacao === 'rejeitado') {
      this.estado = 'fim';
      this.atualizarHud();
      this.cena.time.delayedCall(TL.fechamentoS * 1000, () => this.op.aoRejeitar(f, lev));
      return true;
    }
    if (nf.terminaAoFechar) {
      nf.concluirSecao();
      this.estado = 'fim';
      this.atualizarHud();
      this.cena.time.delayedCall(TL.fechamentoS * 1000, () => this.op.aoFechar(nf));
      return true;
    }
    const de = lev.cfg.rnInicial.id;
    const rn = lev.cfg.rnFinal;
    nf.concluirSecao();
    this.avisouRn = false;
    this.op.hud.avisar(
      t('nivel.checkpoint', {
        de,
        ate: rn.id,
        ec: fmt(f.ecMm, 1, true),
        t: fmt(f.tMm, 1),
        estrelas: estrelasTexto(f.estrelas),
      }),
      6000,
    );
    this.op.som?.('secao');
    this.op.aoCheckpoint?.(rn);
    return false;
  }

  /** Mira (ou estação) de que o levantamento ainda depende, em m (spec 004, research §5); null no fim. */
  get xProtegido(): number | null {
    const l = this.lev;
    const xReLance = this.estado === 'medindo' ? this.xEstacaoM : (l.lances.at(-1)?.pontoRe.x ?? null);
    return pontoProtegido(this.estado, { xReAtual: l.re.x, xReLance });
  }

  /**
   * Mira de ré que espera a próxima leitura (spec 005): alvo do Saci e perturbável pela bola do tatu. Só nos
   * estados em que a leitura de ré ainda não foi calculada; no modo prisma, a estação com Lagartonho não cai.
   */
  get xMiraEmEspera(): number | null {
    return this.estado === 'livre' || this.estado === 'lendoVante' || this.estado === 'devolvendo'
      ? this.lev.re.x
      : null;
  }

  /** x do Lagartonho (m). */
  get xLagartoM(): number {
    return this.xM(this.lagarto.x);
  }

  /** A bola do tatu passa: Lagartonho pula por cima sem largar o que está fazendo (edge case da 005). */
  pularNoLugar(): void {
    if (this.pulando) return;
    this.pulando = true;
    const y0 = this.lagarto.y;
    this.cena.tweens.add({
      targets: this.lagarto,
      y: y0 - 18,
      duration: 220,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.lagarto.setY(y0);
        this.pulando = false;
      },
    });
  }

  /** Ressalta a mira de ré perturbada (balança e volta). */
  balancarMiraRe(): void {
    const s = this.miras.get(this.lev.re.miraId);
    if (s)
      this.cena.tweens.add({
        targets: s,
        angle: { from: -14, to: 0 },
        duration: 600,
        ease: 'Elastic.easeOut',
      });
  }

  /** Lagartonho nunca é derrotado: se a frente de colapso chega a ele, salta para a frente dela (edge case 004). */
  salvarDoColapso(xFrenteM: number): void {
    if (this.pulando || !this.ultimoJogador) return;
    const xF = this.xPx(xFrenteM);
    if (this.lagarto.x > xF + 6) return;
    this.cena.tweens.killTweensOf(this.lagarto);
    this.saltar(Math.max(xF + 24, this.ultimoJogador.x / SUB - 20));
  }

  private aposDevolver(): void {
    this.estado = 'livre';
    this.tripe?.destroy();
    this.tripe = null;
    this.desenharFaixa();
    this.atualizarHud();
  }

  private plantarMira(id: IdMira, xM: number, inclinacaoGraus: number): void {
    this.miras.get(id)?.destroy();
    const x = this.xPx(xM);
    const img = this.cena.add
      .image(x, this.yChao(x) + 1, 'mira')
      .setOrigin(0.5, 1)
      .setDepth(PROFUNDIDADE.marco + 1)
      .setRotation((inclinacaoGraus * Math.PI) / 180);
    this.miras.set(id, img);
  }

  private desenharFaixa(): void {
    const { faixa } = this.lev;
    const px = (i: { x0: number; x1: number }) => ({ x0: this.xPx(i.x0), x1: this.xPx(i.x1) });
    const recorte = pintarFaixa(this.op.topoDe, faixa.intervalos.map(px), faixa.motivos.map(px));
    this.faixa?.destroy();
    this.faixa = null;
    if (!recorte) return;
    const chave = `${this.cena.scene.key}:faixa-${++this.versaoFaixa % 2}`;
    substituir(this.cena, chave, recorte.img);
    this.faixa = this.cena.add
      .image(recorte.x, recorte.y, chave)
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDADE.terreno + 1);
  }

  // ——— HUD e etiquetas ———
  atualizarHud(): void {
    const l = this.lev;
    const { regras } = this.op;
    const n = l.lances.length;
    const t0 = regras.tolFechamentoNmm * Math.sqrt(l.extensaoKm);
    const nf = this.op.nivelamento;
    this.op.hud.levantamento(() => [
      ...(nf.secoes.length > 1
        ? [
            t('hud.secao', {
              de: l.cfg.rnInicial.id,
              ate: l.cfg.rnFinal.id,
              i: nf.indice + 1,
              n: nf.secoes.length,
            }),
          ]
        : []),
      t('hud.desnivel', { valor: fmt(l.desnivelAcumuladoM, 3, true) }),
      t('hud.cota', { valor: fmt(l.cotaAtualM, 3) }),
      t('hud.lances', {
        n,
        paridade: t(l.paridadeOk ? 'hud.par' : 'hud.impar'),
        extensao: fmt(l.extensaoKm * 1000, 1),
      }),
      t('hud.precisao', { sigma: fmt(l.sigmaPropagadoMm, 1), t: fmt(t0, 1) }),
      ...(l.modo === 'prisma' || this.estado === 'medindo'
        ? [
            t('hud.prisma', { hs: fmt(regras.alturaPrismaM, 2) }),
            this.estacaoPronta
              ? t('hud.estacao', { hi: fmt(regras.alturaEstacaoM, 2) })
              : t('hud.estacaoIndo'),
          ]
        : [
            this.estado === 'livre' && l.aljava !== null
              ? t('hud.aljava', { id: l.aljava })
              : this.estado === 'fim'
                ? t('nivel.motivo.encerrado')
                : t('hud.aljavaVazia'),
          ]),
    ]);
  }

  private etiqueta(texto: string, x: number, y: number): void {
    const e = el('div', 'etiqueta-leitura', texto);
    this.op.camadaEtiquetas.appendChild(e);
    this.etiquetas.push({ el: e, x, y });
  }

  private limparEtiquetas(): void {
    for (const e of this.etiquetas) e.el.remove();
    this.etiquetas.length = 0;
  }

  /** Chamado a cada quadro de renderização. */
  atualizar(
    j: EstadoJogador,
    xJogPx: number,
    yJogPx: number,
    deltaMs: number,
    camX: number,
    camY: number,
  ): void {
    this.ultimoJogador = j;
    this.relogio += deltaMs;
    // Mira na aljava (ou bastão com prisma), nas costas de Romário.
    const dir = j.direcao;
    const comPrisma = this.estado === 'prisma' || this.estado === 'mirando';
    const naAljava = (this.estado === 'livre' && this.lev.aljava !== null) || comPrisma;
    this.aljava
      .setTexture(comPrisma ? 'bastao' : 'mira-aljava')
      .setVisible(naAljava)
      .setPosition(xJogPx - dir * 6, yJogPx - (comPrisma ? 10 : 16))
      .setRotation(dir * -0.45);

    if (
      this.estado === 'prisma' &&
      this.segurandoDesde !== null &&
      this.relogio - this.segurandoDesde >= TOQUE_MS
    ) {
      this.estado = 'mirando';
      this.tempoMira = 0;
    }
    if (this.estado === 'mirando') {
      this.tempoMira += deltaMs / 1000;
      this.desenharPrevisao();
    }
    if (this.estado === 'voando') this.avancarVoo(deltaMs);

    const livreParaSeguir = this.estado === 'livre' || this.estado === 'devolvendo' || this.estado === 'fim';
    if (livreParaSeguir && !this.pulando) this.seguir(xJogPx, dir, deltaMs);
    // Fase concluída: Lagartonho comemora quando para de acompanhar Romário (FR-003).
    if (this.estado === 'fim' && !this.pulando && !this.lagarto.anims.isPlaying)
      this.lagarto.setFrame('comemorar');
    this.avisarFita(this.xM(xJogPx));

    for (const e of this.etiquetas) {
      e.el.style.left = `calc(var(--u) * ${e.x - camX})`;
      e.el.style.top = `calc(var(--u) * ${e.y - camY})`;
    }

    this.mostrarMotivo(this.xM(xJogPx), xJogPx - camX, yJogPx - camY);

    // Lembrete ao chegar perto da RN final.
    const fim = this.lev.cfg.rnFinal;
    if (
      !this.avisouRn &&
      this.estado === 'livre' &&
      Math.abs(this.xM(xJogPx) - fim.x) < 6 + TOLERANCIA_RN_M
    ) {
      this.avisouRn = true;
      this.op.hud.avisar(t('nivel.rnFinalPerto', { rn: fim.id }), 4000);
    }
  }

  /** Etiqueta curta com o motivo quando Romário está num trecho inválido da faixa (002 T024; opção do save — 004). */
  private mostrarMotivo(xM: number, sx: number, sy: number): void {
    const trecho =
      this.estado === 'livre' && this.op.mostrarMotivos()
        ? this.lev.faixa.motivos.find((m) => xM >= m.x0 - 0.125 && xM <= m.x1 + 0.125)
        : undefined;
    if (!trecho) {
      this.motivo?.el.remove();
      this.motivo = null;
      return;
    }
    if (this.motivo?.regra !== trecho.regra) {
      this.motivo?.el.remove();
      const e = el('div', 'etiqueta-leitura etiqueta-motivo', `⚠ ${t(`nivel.curto.${trecho.regra}`)}`);
      this.op.camadaEtiquetas.appendChild(e);
      this.motivo = { el: e, regra: trecho.regra };
    }
    this.motivo.el.style.left = `calc(var(--u) * ${sx})`;
    this.motivo.el.style.top = `calc(var(--u) * ${sy - 34})`;
  }

  /** Balão ao encostar na fita zebrada (FR-002 / US1 cenário 2), no máximo a cada 5 s. */
  private avisarFita(xM: number): void {
    if (this.estado !== 'livre' || this.relogio - this.avisouFitaEm < 5000) return;
    for (const b of this.fase.mundo.barreiras) {
      const xb = this.fase.mundo.metrosDeX(b.x);
      if (b.ativa && xM < xb && xb - xM < 0.6) {
        this.avisouFitaEm = this.relogio;
        this.op.som?.('fita');
        this.op.hud.avisar(t('nivel.fita', { tecla: this.op.nomeTeclaInstalar() }), 6000);
      }
    }
  }

  /** Lacuna (em m) entre dois x, se houver. */
  private lacunaEntre(a: number, b: number) {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    return this.fase.perfil.lacunas().find((l) => l.x0 < hi && l.x1 > lo) ?? null;
  }

  /** Lagartonho acompanha Romário a alguns passos atrás; salta abismos já medidos (FR-009). */
  private seguir(xJog: number, dir: number, deltaMs: number): void {
    let alvo = xJog - dir * 26;
    const lacuna = this.lacunaEntre(this.xM(this.lagarto.x), this.xM(alvo));
    if (lacuna) {
      const indo = alvo > this.lagarto.x;
      const barrada = this.fase.mundo.barreiras.some(
        (b) => b.ativa && b.x / SUB < this.xPx(lacuna.x1) && b.x / SUB > this.xPx(lacuna.x0) - 32,
      );
      const outroLado = indo ? this.xPx(lacuna.x1) + 16 : this.xPx(lacuna.x0) - 16;
      const ladoDeCa = indo ? this.xPx(lacuna.x0) - 8 : this.xPx(lacuna.x1) + 8;
      const romarioDoOutroLado = indo ? this.xM(xJog) > lacuna.x1 : this.xM(xJog) < lacuna.x0;
      if (!barrada && romarioDoOutroLado && Math.abs(this.lagarto.x - ladoDeCa) < 24)
        return this.saltar(outroLado);
      alvo = ladoDeCa;
    }
    this.andarLagarto(alvo, deltaMs);
  }

  private saltar(destino: number): void {
    this.pulando = true;
    this.seguidor.v = 0;
    this.seguidor.andando = false;
    const x0 = this.lagarto.x;
    const y0 = this.lagarto.y;
    const y1 = this.yChao(destino) + 1;
    const prog = { t: 0 };
    this.lagarto
      .setFlipX(destino < x0)
      .stop()
      .setFrame('saltar');
    this.cena.tweens.add({
      targets: prog,
      t: 1,
      duration: 700,
      onUpdate: () =>
        this.lagarto.setPosition(
          x0 + (destino - x0) * prog.t,
          y0 + (y1 - y0) * prog.t - Math.sin(prog.t * Math.PI) * 36,
        ),
      onComplete: () => {
        this.pulando = false;
      },
    });
  }

  /** Inicia a corrida animada em ritmo normal (trajetos com tween); zera a velocidade de acompanhamento. */
  private correrAnimado(): Phaser.GameObjects.Sprite {
    this.seguidor.v = 0;
    this.seguidor.andando = false;
    this.lagarto.anims.timeScale = 1;
    return this.lagarto.play(`${this.auxiliar}-correr`, true);
  }

  /** Acompanha o alvo com aceleração e frenagem suaves; o ritmo das patas segue a velocidade. */
  private andarLagarto(alvo: number, deltaMs: number): void {
    const s = this.seguidor;
    if (Math.abs(alvo - this.lagarto.x) > 600) {
      this.lagarto.x = alvo;
      s.v = 0;
      s.andando = false;
    }
    s.x = this.lagarto.x;
    seguirAlvo(s, alvo, deltaMs / (1000 / 60));
    this.lagarto.x = s.x;
    const vel = Math.abs(s.v);
    if (vel > 0.1) {
      if (vel > 0.3) this.lagarto.setFlipX(s.v < 0);
      if (!this.lagarto.anims.isPlaying) this.lagarto.play(`${this.auxiliar}-correr`);
      this.lagarto.anims.timeScale = Math.min(2.2, Math.max(0.45, vel / 1.6));
    } else if (this.lagarto.anims.isPlaying) {
      this.lagarto.stop().setFrame('correr1');
    }
    this.lagarto.setY(this.yChao(this.lagarto.x) + 1);
  }

  /** Estado para o modo e2e. */
  diagnostico() {
    return {
      estado: this.estado,
      lances: this.lev.lances.length,
      aljava: this.lev.aljava,
      xRe: this.lev.re.x,
      rnFinal: this.lev.cfg.rnFinal.x,
      faixa: this.lev.faixa.intervalos.map((i) => [i.x0, i.x1]),
      resultado: this.lev.resultado,
      modo: this.lev.modo,
      estacaoPronta: this.estacaoPronta,
      angulo: this.angulo,
      zona: this.lev.zonaAlvo?.intervalos.map((i) => [i.x0, i.x1]) ?? [],
      fitasAtivas: this.fase.mundo.barreiras.filter((b) => b.ativa).map((b) => b.id),
      xLagarto: this.xM(this.lagarto.x),
      secao: this.op.nivelamento.indice,
      lancesFase: this.op.nivelamento.lancesTodos.length,
      checkpoint: this.op.nivelamento.checkpoint?.id ?? null,
      xProtegido: this.xProtegido,
      previsao: this.estado === 'mirando' ? (this.previsto?.pouso?.x ?? null) : null,
    };
  }

  /** Onde Romário reaparece ao cair: sobre a ré atual (decisão 8 do docs/decisoes.md). */
  get xRespawnM(): number {
    return this.lev.re.x;
  }

  destruir(): void {
    this.limparEtiquetas();
    this.motivo?.el.remove();
  }
}
