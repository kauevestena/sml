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
import type { RegraFaixa } from '../../domain/nivelamento/faixaValida.ts';
import type { ResultadoFechamento } from '../../domain/nivelamento/fechamento.ts';
import type { IdMira, Lance } from '../../domain/nivelamento/lance.ts';
import { Levantamento, TOLERANCIA_RN_M, type MotivoRecusa } from '../../domain/nivelamento/levantamento.ts';
import type { Regras } from '../../domain/nivelamento/regras.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { pintarFaixa } from '../arte/faixa.ts';
import { substituir } from '../arte/texturas.ts';
import type { TopoDe } from '../arte/terreno.ts';
import { PROFUNDIDADE } from '../render/terrenoRenderer.ts';
import type { Hud } from '../scenes/Hud.ts';
import { el } from '../ui/overlay.ts';

export type EstadoLevantamento = 'livre' | 'indo' | 'lendoRe' | 'lendoVante' | 'devolvendo' | 'fim';

export interface OpcoesControle {
  readonly regras: Regras;
  readonly semente: number;
  readonly tentativa: number;
  readonly vCorrerPxQ: number;
  readonly topoDe: TopoDe;
  readonly hud: Hud;
  /** Camada HTML para as etiquetas de leitura (posicionadas em px do jogo). */
  readonly camadaEtiquetas: HTMLElement;
  readonly aoFechar: (resultado: ResultadoFechamento, lev: Levantamento) => void;
  readonly nomeTeclaInstalar: () => string;
}

const LUNETA_PX = 24;
const VEL_LAGARTO_PX_S = 520;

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
  readonly lev: Levantamento;
  estado: EstadoLevantamento = 'livre';
  private readonly cena: Phaser.Scene;
  private readonly fase: FaseCarregada;
  private readonly op: OpcoesControle;
  private readonly miras = new Map<IdMira, Phaser.GameObjects.Image>();
  private readonly aljava: Phaser.GameObjects.Image;
  private readonly lagarto: Phaser.GameObjects.Sprite;
  private readonly linha: Phaser.GameObjects.Graphics;
  private faixa: Phaser.GameObjects.Image | null = null;
  private tripe: Phaser.GameObjects.Image | null = null;
  private readonly etiquetas: { el: HTMLElement; x: number; y: number }[] = [];
  private avisouRn = false;
  private motivo: { el: HTMLElement; regra: string } | null = null;
  private versaoFaixa = 0;

  constructor(cena: Phaser.Scene, fase: FaseCarregada, op: OpcoesControle) {
    this.cena = cena;
    this.fase = fase;
    this.op = op;
    const { def, perfil } = fase;
    const ini = def.rns.find((r) => r.tipo === 'inicial')!;
    const fim = def.rns.find((r) => r.tipo === 'final')!;
    this.lev = new Levantamento({
      terreno: { perfil, obstaculos: def.obstaculos ?? [], obstrucoes: def.obstrucoesVisada ?? [] },
      regras: op.regras,
      rnInicial: ini,
      rnFinal: fim,
      semente: op.semente,
      vCorrerPxQ: op.vCorrerPxQ,
      tentativa: op.tentativa,
    });
    this.linha = cena.add.graphics().setDepth(PROFUNDIDADE.jogador + 1);
    this.aljava = cena.add.image(0, 0, 'mira-aljava').setDepth(PROFUNDIDADE.jogador - 1);
    const xL = this.xPx(ini.x) - 24;
    this.lagarto = cena.add
      .sprite(xL, this.yChao(xL), 'lagartonho', 'correr1')
      .setOrigin(0.5, 1)
      .setDepth(PROFUNDIDADE.jogador - 2);
    this.plantarMira(this.lev.re.miraId, this.lev.re.x, 0);
    this.desenharFaixa();
    this.atualizarHud();
    op.hud.avisar(t('nivel.instrucao', { tecla: op.nomeTeclaInstalar() }), 6000);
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

  // ——— ação "instalar" ———
  instalar(j: EstadoJogador): void {
    if (this.estado === 'fim') return;
    if (this.estado !== 'livre') return this.recusar('semMira');
    const x = this.fase.mundo.metrosDeX(j.x);
    const r = this.lev.instalar(x, j.vx / SUB, j.noChao);
    if (!r.ok) return this.recusar(r.regra);
    this.executarLance(r.lance, r.fechamento);
  }

  private recusar(regra: MotivoRecusa): void {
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
      }),
      4500,
    );
  }

  // ——— animação do lance ———
  private executarLance(lance: Lance, fechamento: ResultadoFechamento | null): void {
    const cena = this.cena;
    const miraRe = lance.pontoRe.miraId;
    this.plantarMira(lance.pontoVante.miraId, lance.pontoVante.x, lance.pontoVante.inclinacaoGraus);
    if (lance.pontoVante.inclinacaoGraus > 0) this.op.hud.avisar(t('nivel.dica.cantoneira'), 6000);
    this.faixa?.setVisible(false);
    this.estado = 'indo';
    this.atualizarHud();

    const xn = this.xPx(lance.xNivel);
    const destino = xn - 9;
    const dist = Math.abs(destino - this.lagarto.x);
    this.lagarto.setFlipX(destino < this.lagarto.x).play('lagartonho-correr');
    cena.tweens.add({
      targets: this.lagarto,
      x: destino,
      duration: Phaser.Math.Clamp((dist / VEL_LAGARTO_PX_S) * 1000, 250, 1800),
      onUpdate: () => this.lagarto.setY(this.yChao(this.lagarto.x)),
      onComplete: () => {
        this.lagarto.stop().setFrame('lendo').setFlipX(true);
        this.tripe?.destroy();
        this.tripe = cena.add
          .image(xn, this.yChao(xn) + 1, 'nivel')
          .setOrigin(0.5, 1)
          .setDepth(PROFUNDIDADE.jogador - 3);
        this.estado = 'lendoRe';
        cena.time.delayedCall(250, () => this.ler(lance, 're'));
        cena.time.delayedCall(1150, () => {
          this.lagarto.setFlipX(false);
          this.estado = 'lendoVante';
          this.ler(lance, 'vante');
        });
        cena.time.delayedCall(2100, () => {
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
          if (fechamento) {
            this.estado = 'fim';
            cena.time.delayedCall(900, () => this.op.aoFechar(fechamento, this.lev));
          } else {
            this.devolverMira(miraRe);
          }
        });
      },
    });
  }

  /** Linha de visada horizontal (a hi = 1,50 m) até a mira e etiqueta com o fio médio. */
  private ler(lance: Lance, lado: 're' | 'vante'): void {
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
      duration: 650,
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
    const chave = `faixa-${++this.versaoFaixa % 2}`;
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
    this.op.hud.levantamento(() => [
      t('hud.desnivel', { valor: fmt(l.desnivelAcumuladoM, 3, true) }),
      t('hud.cota', { valor: fmt(l.cotaAtualM, 3) }),
      t('hud.lances', {
        n,
        paridade: t(n % 2 === 0 ? 'hud.par' : 'hud.impar'),
        extensao: fmt(l.extensaoKm * 1000, 1),
      }),
      t('hud.precisao', { sigma: fmt(l.sigmaPropagadoMm, 1), t: fmt(t0, 1) }),
      this.estado === 'livre' && l.aljava !== null
        ? t('hud.aljava', { id: l.aljava })
        : this.estado === 'fim'
          ? t('nivel.motivo.encerrado')
          : t('hud.aljavaVazia'),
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
    // Mira na aljava, nas costas de Romário.
    const dir = j.direcao;
    const naAljava = this.estado === 'livre' && this.lev.aljava !== null;
    this.aljava
      .setVisible(naAljava)
      .setPosition(xJogPx - dir * 6, yJogPx - 16)
      .setRotation(dir * -0.45);

    if (this.estado === 'livre') this.seguir(xJogPx, dir, deltaMs);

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

  /** Etiqueta curta com o motivo quando Romário está num trecho inválido da faixa (T024; sempre ligada até a spec 004). */
  private mostrarMotivo(xM: number, sx: number, sy: number): void {
    const trecho =
      this.estado === 'livre'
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

  /** Lagartonho acompanha Romário a alguns passos atrás. */
  private seguir(xJog: number, dir: number, deltaMs: number): void {
    const alvo = xJog - dir * 26;
    const dx = alvo - this.lagarto.x;
    if (Math.abs(dx) > 600) this.lagarto.x = alvo;
    else if (Math.abs(dx) > 3) {
      const passo =
        Math.sign(dx) * Math.min(Math.abs(dx), Math.max(1.5, Math.abs(dx) * 0.08) * (deltaMs / 16.67));
      this.lagarto.x += passo;
      this.lagarto.setFlipX(dx < 0);
      if (!this.lagarto.anims.isPlaying) this.lagarto.play('lagartonho-correr');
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
    };
  }

  destruir(): void {
    this.limparEtiquetas();
    this.motivo?.el.remove();
  }
}
