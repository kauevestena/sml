/**
 * Liga as criaturas do domínio (src/domain/inimigos) à cena (spec 005): sprites, animações por estado, trilha de
 * saúvas, casa de marimbondos num mourão e caixas de equipamento. Quem é afugentado foge e some — sem quadro de
 * morte (SC-001).
 */
import type Phaser from 'phaser';
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import { SUB } from '../../domain/fisica/parametros.ts';
import type { Criatura } from '../../domain/inimigos/criaturas.ts';
import type { CaixaEquipamento } from '../../domain/inimigos/epi.ts';
import type { ConteudoCaixa } from '../../domain/inimigos/parametros.ts';
import type { CaixaDisputa } from '../../domain/versus/caixas.ts';
import type { TipoItem } from '../../domain/versus/parametros.ts';
import type { TopoDe } from '../arte/terreno.ts';
import { PROFUNDIDADE } from '../render/terrenoRenderer.ts';
import { el } from '../ui/overlay.ts';

const LARGURA_SEGMENTO_TRILHA = 8;

export class ControleCriaturas {
  private readonly cena: Phaser.Scene;
  private readonly fase: FaseCarregada;
  private readonly sprites = new Map<string, Phaser.GameObjects.Sprite>();
  private readonly trilhas: Phaser.GameObjects.TileSprite[] = [];
  private readonly spritesCaixa = new Map<string, Phaser.GameObjects.Sprite>();
  private relogio = 0;
  private readonly camada: HTMLElement;
  private readonly topoDe: TopoDe;
  private etiquetaCaixa: HTMLElement | null = null;

  constructor(
    cena: Phaser.Scene,
    fase: FaseCarregada,
    criaturas: readonly Criatura[],
    caixas: readonly CaixaEquipamento[],
    topoDe: TopoDe,
    camada: HTMLElement,
  ) {
    this.cena = cena;
    this.camada = camada;
    this.fase = fase;
    this.topoDe = topoDe;
    for (const c of criaturas) {
      const x = this.xPx(c.x);
      switch (c.tipo) {
        case 'tatu':
          this.sprites.set(c.id, this.sprite(x, c, 'tatu', 'andar1').play('tatu-andar'));
          break;
        case 'queroquero':
          this.sprites.set(c.id, this.sprite(x, c, 'queroquero', 'parado'));
          break;
        case 'pernilongos':
          this.sprites.set(c.id, this.sprite(x, c, 'pernilongos', '0').play('pernilongos-zumbir'));
          break;
        case 'marimbondos': {
          // Casa num mourão de cerca, e o enxame na frente dela.
          const yChao = Math.round(topoDe(Math.round(x)) ?? 0);
          const yCasa = Math.round(this.yPx(c.z0));
          cena.add
            .graphics()
            .fillStyle(0x5a3a22, 1)
            .fillRect(Math.round(x) + 5, yCasa - 4, 3, yChao - yCasa + 6)
            .fillStyle(0x7a5232, 1)
            .fillRect(Math.round(x) + 5, yCasa - 4, 1, yChao - yCasa + 6)
            .fillRect(Math.round(x) - 2, yCasa - 4, 10, 2)
            .setDepth(PROFUNDIDADE.decoracao + 1);
          cena.add
            .image(Math.round(x), yCasa + 6, 'casa-marimbondos')
            .setOrigin(0.5, 1)
            .setDepth(PROFUNDIDADE.marco);
          this.sprites.set(c.id, this.sprite(x, c, 'marimbondos', '0').play('marimbondos-zumbir'));
          break;
        }
        case 'saci':
          this.sprites.set(c.id, this.sprite(x, c, 'saci', '0').play('saci-girar').setVisible(false));
          break;
        case 'boitata':
          this.sprites.set(c.id, this.sprite(x, c, 'boitata', '0').play('boitata-ondular'));
          break;
        case 'mula':
          this.sprites.set(c.id, this.sprite(x, c, 'mula', '0').play('mula-galopar'));
          break;
        case 'formigueiro': {
          cena.add
            .image(Math.round(x) - 4, Math.round(topoDe(Math.round(x) - 4) ?? 0) + 2, 'formigueiro')
            .setOrigin(0.5, 1)
            .setDepth(PROFUNDIDADE.marco);
          for (let xs = Math.round(x); xs < this.xPx(c.x1); xs += LARGURA_SEGMENTO_TRILHA) {
            const y = Math.round(topoDe(xs + LARGURA_SEGMENTO_TRILHA / 2) ?? 0);
            this.trilhas.push(
              cena.add
                .tileSprite(xs, y + 1, LARGURA_SEGMENTO_TRILHA, 4, 'trilha-formigas')
                .setOrigin(0, 1)
                .setDepth(PROFUNDIDADE.terreno + 2),
            );
          }
          break;
        }
      }
    }
    for (const cx of caixas) {
      const x = this.xPx(cx.x);
      this.spritesCaixa.set(
        cx.id,
        cena.add
          .sprite(Math.round(x), Math.round(topoDe(Math.round(x)) ?? 0) + 1, 'caixa', 'fechada')
          .setOrigin(0.5, 1)
          .setDepth(PROFUNDIDADE.marco),
      );
    }
  }

  private xPx(xM: number): number {
    return this.fase.mundo.xDeMetros(xM) / SUB;
  }

  private yPx(zM: number): number {
    return this.fase.mundo.yDeZ(zM) / SUB;
  }

  private sprite(x: number, c: Criatura, textura: string, quadro: string): Phaser.GameObjects.Sprite {
    return this.cena.add
      .sprite(Math.round(x), Math.round(this.yPx(c.z)) + 1, textura, quadro)
      .setOrigin(0.5, 1)
      .setDepth(PROFUNDIDADE.jogador - 1);
  }

  /** Item lançado pelo rival (spec 009): a tatu-bola ou o redemoinho do Saci passam a existir nesta pista. */
  adicionar(c: Criatura): void {
    const x = this.xPx(c.x);
    if (c.tipo === 'tatu') this.sprites.set(c.id, this.sprite(x, c, 'tatu', 'andar1').play('tatu-andar'));
    else if (c.tipo === 'saci')
      this.sprites.set(c.id, this.sprite(x, c, 'saci', '0').play('saci-girar').setVisible(false));
  }

  /** Caixa de disputa (spec 009, US4): mesma maleta, faixa ciano com anel. */
  adicionarCaixaDisputa(cx: CaixaDisputa): void {
    const x = Math.round(this.xPx(cx.x));
    this.spritesCaixa.set(
      cx.id,
      this.cena.add
        .sprite(x, Math.round(this.topoDe(x) ?? 0) + 1, 'caixa-disputa', 'fechada')
        .setOrigin(0.5, 1)
        .setDepth(PROFUNDIDADE.marco),
    );
  }

  /** Abre a caixa de disputa: o ícone do item (a bola ou o redemoinho) sobe e some. */
  abrirCaixaDisputa(id: string, item: TipoItem): void {
    this.abrirQuadro(id, item === 'tatu-bola' ? ['tatu', 'bola'] : ['saci', '0']);
  }

  abrirCaixa(id: string, conteudo: ConteudoCaixa): void {
    this.abrirQuadro(id, [`epi-${conteudo}`]);
  }

  private abrirQuadro(id: string, icone: readonly [string, string?]): void {
    const s = this.spritesCaixa.get(id);
    if (!s) return;
    s.setFrame('aberta');
    this.cena.tweens.add({ targets: s, y: s.y - 3, duration: 90, yoyo: true });
    // O ícone sobe da caixa e some.
    const img = this.cena.add.image(s.x, s.y - 12, icone[0], icone[1]).setDepth(PROFUNDIDADE.jogador + 2);
    this.cena.tweens.add({
      targets: img,
      y: img.y - 18,
      alpha: 0,
      duration: 900,
      onComplete: () => img.destroy(),
    });
  }

  /** Etiqueta de ação sobre a caixa fechada ao alcance (`caixa` null a esconde); camX/camY em px do jogo. */
  etiquetarCaixa(caixa: { readonly id: string } | null, texto: string, camX: number, camY: number): void {
    const s = caixa ? this.spritesCaixa.get(caixa.id) : undefined;
    if (!caixa || !s) {
      if (this.etiquetaCaixa) this.etiquetaCaixa.style.display = 'none';
      return;
    }
    if (!this.etiquetaCaixa) {
      this.etiquetaCaixa = el('div', 'etiqueta-leitura etiqueta-caixa');
      this.camada.appendChild(this.etiquetaCaixa);
    }
    const e = this.etiquetaCaixa;
    e.style.display = '';
    if (e.textContent !== texto) e.textContent = texto;
    e.style.left = `calc(var(--u) * ${s.x - camX})`;
    e.style.top = `calc(var(--u) * ${s.y - 18 - camY})`;
  }

  /** Chamado a cada quadro de renderização. */
  atualizar(criaturas: readonly Criatura[], deltaMs: number): void {
    this.relogio += deltaMs;
    for (const t of this.trilhas) t.tilePositionX -= deltaMs * 0.012;
    for (const c of criaturas) {
      const s = this.sprites.get(c.id);
      if (!s) continue;
      if (c.estado === 'fora' || c.estado === 'oculta') {
        s.setVisible(false);
        continue;
      }
      s.setVisible(true).setPosition(Math.round(this.xPx(c.x)), Math.round(this.yPx(c.z)) + 1);
      switch (c.tipo) {
        case 'tatu':
          this.tatu(s, c, deltaMs);
          break;
        case 'queroquero':
          if (c.estado === 'ativa') s.stop().setFrame('parado').setFlipX(false);
          else {
            if (!s.anims.isPlaying) s.play('queroquero-voar');
            s.setFlipX(c.dir === 1);
          }
          break;
        case 'boitata':
          s.setFlipX(c.dir === 1);
          break;
        case 'mula':
          // Parada (espreita ou pausa) ou em fuga fica no primeiro quadro; só galopa ao investir.
          if (c.estado === 'investindo') {
            if (!s.anims.isPlaying) s.play('mula-galopar');
          } else s.stop().setFrame('0');
          s.setFlipX(c.dir === 1);
          break;
        case 'saci':
          if (c.estado === 'dissipada') s.setAlpha(Math.max(0, 1 - c.t / 1.5)).setScale(1 + c.t * 0.6, 1);
          break;
      }
      // Fugindo: some aos poucos, sem nenhuma animação de morte.
      if (c.estado === 'fugindo') s.setAlpha(Math.max(0, 1 - c.t / 3));
    }
  }

  private tatu(s: Phaser.GameObjects.Sprite, c: Criatura, deltaMs: number): void {
    if (c.estado === 'ativa' || c.estado === 'fugindo') {
      if (!s.anims.isPlaying) s.play('tatu-andar');
      s.anims.timeScale = c.estado === 'fugindo' ? 2.5 : 1;
      s.setRotation(0).setFlipX(c.dir === 1);
      return;
    }
    s.stop().setFrame('bola');
    if (c.estado === 'rolando') {
      // A bola gira em torno do centro: origem no meio enquanto rola.
      s.setOrigin(0.5, 0.75).setRotation(s.rotation + c.dir * deltaMs * 0.03);
    } else {
      s.setOrigin(0.5, 1).setRotation(0);
      if (c.estado === 'enrolada' && c.t > 6) s.setX(s.x + (Math.floor(this.relogio / 60) % 2 ? 1 : 0));
    }
  }

  destruir(): void {
    this.etiquetaCaixa?.remove();
    this.etiquetaCaixa = null;
    this.sprites.clear();
    this.spritesCaixa.clear();
  }
}
