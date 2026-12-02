/**
 * Camada Phaser para criaturas do bestiário, caixas de equipamento e EPIs complementares (spec 005).
 * Só é instanciada quando `partida.inimigos === true` (Speedrun Difícil).
 */
import type Phaser from 'phaser';
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import { entidadesAtivas } from '../../domain/fase/piquetes.ts';
import type { EstadoJogador } from '../../domain/fisica/controlador.ts';
import { SUB, type ParametrosFixos } from '../../domain/fisica/parametros.ts';
import type { TipoCriatura } from '../../domain/inimigos/catalogo.ts';
import {
  criaturasDaFase,
  passoCriaturas,
  type Criatura,
  type EventoInimigos,
} from '../../domain/inimigos/criaturas.ts';
import {
  abrirCaixaProxima,
  aplicarEpi,
  avancarEpi,
  caixaProxima,
  caixasDaFase,
  criarEstadoEpi,
  type CaixaEquipamento,
  type EstadoEpi,
} from '../../domain/inimigos/epi.ts';
import type { ParametrosInimigos } from '../../domain/inimigos/parametros.ts';
import { t } from '../../i18n/i18n.ts';
import type { ControleLevantamento } from '../nivelamento/ControleLevantamento.ts';
import type { RenderColapso } from '../render/colapso.ts';
import { PROFUNDIDADE } from '../render/terrenoRenderer.ts';
import type { Hud } from '../scenes/Hud.ts';
import { el } from '../ui/overlay.ts';

export interface OpcoesControleInimigos {
  readonly params: ParametrosInimigos;
  readonly hud: Hud;
  readonly camadaEtiquetas: HTMLElement;
  readonly nomeTeclaAcao: () => string;
  readonly aoEncontrar: (especie: TipoCriatura) => void;
  readonly aoDerrotaDano: () => void;
  readonly aoPisar: (xPx: number, yPx: number) => void;
}

export class ControleInimigos {
  readonly criaturas: Criatura[];
  readonly caixas: CaixaEquipamento[];
  readonly epi: EstadoEpi = criarEstadoEpi();
  private readonly cena: Phaser.Scene;
  private readonly fase: FaseCarregada;
  private readonly op: OpcoesControleInimigos;
  private readonly spritesCriatura = new Map<string, Phaser.GameObjects.Sprite>();
  private readonly spritesCaixa = new Map<string, Phaser.GameObjects.Sprite>();
  private readonly casasMarimbondo: Phaser.GameObjects.Image[] = [];
  private readonly auraRepelente: Phaser.GameObjects.Graphics;
  private etiquetaCaixa: HTMLElement | null = null;
  private relogioS = 0;
  private avisouBoitata = false;

  constructor(cena: Phaser.Scene, fase: FaseCarregada, op: OpcoesControleInimigos) {
    this.cena = cena;
    this.fase = fase;
    this.op = op;
    const ativas = entidadesAtivas(fase.def.entidades ?? [], { inimigos: true });
    this.criaturas = criaturasDaFase(ativas, fase.perfil, op.params);
    this.caixas = caixasDaFase(ativas, fase.perfil);
    this.auraRepelente = cena.add.graphics().setDepth(PROFUNDIDADE.jogador + 1);

    for (const cx of this.caixas) {
      const sp = cena.add
        .sprite(this.xPx(cx.x), this.yPx(cx.z) + 1, 'caixa-epi', 'fechada')
        .setOrigin(0.5, 1)
        .setDepth(PROFUNDIDADE.marco);
      this.spritesCaixa.set(cx.id, sp);
    }

    for (const c of this.criaturas) {
      if (c.tipo === 'marimbondos') {
        const yCasa = this.yPx(c.zOrigem + op.params.criaturas.marimbondos.alturaCasaM);
        this.casasMarimbondo.push(
          cena.add
            .image(this.xPx(c.xOrigem), yCasa, 'casa-marimbondos')
            .setOrigin(0.5, 0)
            .setDepth(PROFUNDIDADE.marco),
        );
      }
      const aereo = c.tipo === 'pernilongos' || c.tipo === 'marimbondos' || c.tipo === 'boitata';
      const sp = cena.add
        .sprite(this.xPx(c.x), this.yPx(c.z) + (aereo ? -6 : 1), c.tipo)
        .setOrigin(0.5, aereo ? 0.5 : 1)
        .setDepth(PROFUNDIDADE.jogador - 1);
      this.iniciarAnimacao(c, sp);
      this.spritesCriatura.set(c.id, sp);
    }
  }

  /** Registra objetos apoiados no terreno para caírem caso o colapso passe por eles. */
  registrarNoColapso(colapso: RenderColapso): void {
    for (const sp of this.spritesCaixa.values()) colapso.adicionar(sp);
    for (const casa of this.casasMarimbondo) colapso.adicionar(casa);
    for (const c of this.criaturas) {
      if (c.tipo === 'formigueiro') {
        const sp = this.spritesCriatura.get(c.id);
        if (sp) colapso.adicionar(sp);
      }
    }
  }

  private xPx(xM: number): number {
    return Math.round(this.fase.mundo.xDeMetros(xM) / SUB);
  }

  private yPx(zM: number): number {
    return Math.round(this.fase.mundo.yDeZ(zM) / SUB);
  }

  private iniciarAnimacao(c: Criatura, sp: Phaser.GameObjects.Sprite): void {
    switch (c.tipo) {
      case 'tatu-bola':
        sp.play('tatu-andar');
        break;
      case 'quero-quero':
        sp.setFrame('pousado');
        break;
      case 'pernilongos':
        sp.play('pernilongos-voar');
        break;
      case 'marimbondos':
        sp.play('marimbondos-voar');
        break;
      case 'saci':
        sp.play('saci-girar');
        break;
      case 'boitata':
        sp.play('boitata-ondular');
        break;
      case 'mula-sem-cabeca':
        sp.play('mula-galopar');
        break;
      case 'formigueiro':
        break;
    }
  }

  /**
   * Tenta abrir uma caixa de equipamento próxima ao apertar o botão de ação (FR-007).
   * Devolve true se uma caixa foi aberta neste quadro.
   */
  tentarAbrirCaixa(jogador: EstadoJogador): boolean {
    const { mundo } = this.fase;
    const xR = mundo.metrosDeX(jogador.x);
    const zR = mundo.zDeY(jogador.y);
    const aberta = abrirCaixaProxima(this.caixas, xR, zR, this.op.params.epi.alcanceCaixaM);
    if (!aberta) return false;

    aplicarEpi(this.epi, aberta.epi, this.op.params);
    const sp = this.spritesCaixa.get(aberta.id);
    if (sp) {
      sp.setFrame('aberta');
      const icone = this.cena.add.image(sp.x, sp.y - 12, `epi-${aberta.epi}`).setDepth(PROFUNDIDADE.poeira);
      this.cena.tweens.add({
        targets: icone,
        y: sp.y - 28,
        alpha: 0,
        duration: 900,
        ease: 'Quad.easeOut',
        onComplete: () => icone.destroy(),
      });
    }
    this.op.hud.avisar(
      t('caixa.abriu', {
        nome: t(`epi.${aberta.epi}.nome`),
        desc: t(`epi.${aberta.epi}.desc`),
      }),
      5500,
    );
    return true;
  }

  /** Passo fixo de 60 Hz: avança temporizadores de EPI, criaturas e aplica efeitos na cena. */
  passoFixo(
    dtS: number,
    jogador: EstadoJogador,
    paramFisica: ParametrosFixos,
    pularAtivo: boolean,
    correrAtivo: boolean,
    controle: ControleLevantamento | null,
    xFrenteColapso: number | null,
  ): EventoInimigos[] {
    this.relogioS += dtS;
    avancarEpi(this.epi, dtS);

    const { mundo, perfil } = this.fase;
    const xR = mundo.metrosDeX(jogador.x);
    const zR = mundo.zDeY(jogador.y);
    const emDisparada = jogador.estado === 'disparada' || Math.abs(jogador.vx) > paramFisica.correrVelMax;

    const eventos = passoCriaturas(
      this.criaturas,
      {
        dtS,
        mundo,
        perfil,
        jogador: {
          xM: xR,
          zM: zR,
          vyPxQ: jogador.vy / SUB,
          noChao: jogador.noChao,
          direcao: jogador.direcao,
          correndo: correrAtivo,
          emDisparada,
        },
        epi: this.epi,
        xMiraRe: controle?.xMiraReAtiva ?? null,
        xFrenteColapso,
      },
      this.op.params,
    );

    // Se algum tatu está rolando perto de Lagartonho, ele salta por cima sem interromper a leitura (edge case 3).
    if (controle) {
      for (const c of this.criaturas) {
        if (c.tipo === 'tatu-bola' && c.estado === 'rolando') controle.pularSobreTatu(c.x);
      }
    }

    for (const ev of eventos) {
      switch (ev.tipo) {
        case 'pisao': {
          jogador.vy = Math.round(this.op.params.pisaoVyPxQ * SUB);
          jogador.pulando = pularAtivo;
          jogador.noChao = false;
          jogador.apoio = null;
          this.op.aoPisar(jogador.x / SUB, jogador.y / SUB);
          break;
        }
        case 'pegouTatu':
          this.op.hud.avisar(t('tatu.carregando', { tecla: this.op.nomeTeclaAcao() }), 3500);
          break;
        case 'afugentou':
          if (ev.especie === 'saci' && ev.causa === 'disparada') {
            this.op.hud.avisar(t('saci.dissipou'), 4000);
          }
          break;
        case 'perturbouPm':
          controle?.perturbarMira(ev.causa);
          break;
        case 'encontro':
          this.op.aoEncontrar(ev.especie);
          if (ev.especie === 'boitata' && !this.avisouBoitata) {
            this.avisouBoitata = true;
            this.op.hud.avisar(t('criatura.boitata.dica'), 5000);
          }
          break;
        case 'dano':
          if (ev.resultado === 'absorvido') {
            this.op.hud.avisar(t('epi.perneiraAbsorveu'), 4000);
          } else {
            this.op.aoDerrotaDano();
          }
          break;
      }
    }
    return eventos;
  }

  /** Textos curtos dos EPIs complementares ativos para o HUD. */
  episHud(): string[] {
    const itens: string[] = [];
    if (this.epi.perneira) itens.push(`🛡 ${t('epi.perneira.curto')}`);
    if (this.epi.luvas) itens.push(`🧤 ${t('epi.luvas.curto')}`);
    if (this.epi.repelenteRestanteS > 0) {
      itens.push(`🌿 ${t('epi.repelente.curto', { s: Math.ceil(this.epi.repelenteRestanteS) })}`);
    }
    return itens;
  }

  /** Atualiza posição/quadros dos sprites, pisca de invulnerabilidade, aura de repelente e dica da caixa. */
  atualizarRender(
    spriteRomario: Phaser.GameObjects.Sprite,
    jogador: EstadoJogador,
    camX: number,
    camY: number,
  ): void {
    // Invulnerabilidade pós-perneira: pisca sem remover nenhum EPI básico do sprite (edge case 4).
    if (this.epi.invulneravelRestanteS > 0) {
      spriteRomario.setAlpha(Math.floor(this.relogioS * 16) % 2 === 0 ? 0.35 : 1);
    } else {
      spriteRomario.setAlpha(1);
    }

    // Aura sutil do repelente em volta de Romário.
    this.auraRepelente.clear();
    if (this.epi.repelenteRestanteS > 0) {
      this.auraRepelente.fillStyle(0x7be88e, 0.85);
      for (let i = 0; i < 4; i++) {
        const ang = this.relogioS * 4 + (i * Math.PI) / 2;
        const px = Math.round(spriteRomario.x + Math.cos(ang) * 11);
        const py = Math.round(spriteRomario.y - 14 + Math.sin(ang) * 9);
        this.auraRepelente.fillRect(px, py, 2, 2);
      }
    }

    // Sprites das criaturas.
    for (const c of this.criaturas) {
      const sp = this.spritesCriatura.get(c.id);
      if (!sp) continue;
      if (c.estado === 'inativa') {
        sp.setVisible(false);
        continue;
      }
      const aereo = c.tipo === 'pernilongos' || c.tipo === 'marimbondos' || c.tipo === 'boitata';
      sp.setVisible(true)
        .setPosition(this.xPx(c.x), this.yPx(c.z) + (aereo ? -6 : 1))
        .setFlipX(c.direcao < 0);

      if (c.estado === 'fugindo') {
        sp.setAlpha(Math.max(0, 1 - c.tempoEstadoS / 1.2));
      } else {
        sp.setAlpha(1);
      }

      if (c.tipo === 'tatu-bola') {
        if (c.estado === 'enrolada' || c.estado === 'carregada') {
          if (sp.anims.isPlaying) sp.stop();
          sp.setFrame('bola1');
          if (c.estado === 'carregada') {
            sp.setPosition(spriteRomario.x + jogador.direcao * 8, spriteRomario.y - 10);
          }
        } else if (c.estado === 'rolando') {
          if (sp.anims.currentAnim?.key !== 'tatu-rolar') sp.play('tatu-rolar');
        } else if (sp.anims.currentAnim?.key !== 'tatu-andar') {
          sp.play('tatu-andar');
        }
      } else if (c.tipo === 'quero-quero') {
        const voando = c.estado === 'fugindo' || c.subestado === 'rasante' || c.subestado === 'voltando';
        if (voando) {
          if (sp.anims.currentAnim?.key !== 'quero-voar') sp.play('quero-voar');
        } else {
          if (sp.anims.isPlaying) sp.stop();
          sp.setFrame('pousado');
        }
      }
    }

    // Etiqueta de ação sobre a caixa fechada próxima.
    const { mundo } = this.fase;
    const prox = caixaProxima(
      this.caixas,
      mundo.metrosDeX(jogador.x),
      mundo.zDeY(jogador.y),
      this.op.params.epi.alcanceCaixaM,
    );
    if (!prox) {
      this.etiquetaCaixa?.remove();
      this.etiquetaCaixa = null;
      return;
    }
    if (!this.etiquetaCaixa) {
      this.etiquetaCaixa = el('div', 'etiqueta-leitura etiqueta-caixa');
      this.op.camadaEtiquetas.appendChild(this.etiquetaCaixa);
    }
    this.etiquetaCaixa.textContent = t('caixa.dica', { tecla: this.op.nomeTeclaAcao() });
    this.etiquetaCaixa.style.left = `calc(var(--u) * ${this.xPx(prox.x) - camX})`;
    this.etiquetaCaixa.style.top = `calc(var(--u) * ${this.yPx(prox.z) - 20 - camY})`;
  }

  diagnostico() {
    return {
      epi: { ...this.epi },
      caixas: this.caixas.map((c) => ({ id: c.id, x: c.x, z: c.z, epi: c.epi, aberta: c.aberta })),
      criaturas: this.criaturas.map((c) => ({
        id: c.id,
        tipo: c.tipo,
        x: c.x,
        z: c.z,
        estado: c.estado,
        subestado: c.subestado,
        direcao: c.direcao,
      })),
    };
  }

  destruir(): void {
    this.etiquetaCaixa?.remove();
    this.etiquetaCaixa = null;
    this.auraRepelente.destroy();
  }
}
