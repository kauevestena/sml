/**
 * Desmoronamento do Speedrun (spec 004, FR-003, research §4): atrás da frente de colapso as colunas de terreno
 * somem (recorte das texturas pelo x da frente), blocos de grama e de solo caem na borda e os objetos soltos
 * (decoração, plataformas, marcos, piquetes) despencam. O recorte depende só do x atual da frente.
 */
import type Phaser from 'phaser';
import { COR_TERRENO } from '../arte/terreno.ts';
import type { TopoDe } from '../arte/terreno.ts';
import { PROFUNDIDADE, type ObjetosCenario } from './terrenoRenderer.ts';

type Solto = { readonly obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite; readonly x: number };

const CORES_GRAMA = [COR_TERRENO.gramaClara, COR_TERRENO.grama, COR_TERRENO.gramaEscura];
const CORES_SOLO = [COR_TERRENO.solo, COR_TERRENO.soloEscuro, COR_TERRENO.soloSombra, COR_TERRENO.seixo];
const MAX_BLOCOS = 90;
const COR_VAZIO = 0x140e1c;
/** Intervalo entre blocos soltos na borda (ms). */
const INTERVALO_BLOCO_MS = 25;

export class RenderColapso {
  private readonly cena: Phaser.Scene;
  private readonly topoDe: TopoDe;
  private readonly recortes: Phaser.GameObjects.Image[];
  private soltos: Solto[];
  private xAnterior = -Infinity;
  private acumulado = 0;
  private blocos = 0;
  private topoBorda = 0;
  /** Escuridão do abismo atrás da frente (na frente do fundo, atrás do terreno). */
  private readonly vazio: Phaser.GameObjects.Graphics;

  constructor(cena: Phaser.Scene, objetos: ObjetosCenario, topoDe: TopoDe) {
    this.cena = cena;
    this.topoDe = topoDe;
    this.recortes = [...objetos.recortes];
    this.soltos = [...objetos.soltos];
    this.vazio = cena.add.graphics().setDepth(PROFUNDIDADE.terreno - 1);
  }

  /** Objetos criados depois do cenário (ex.: piquetes) que também caem. */
  adicionar(obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite): void {
    this.soltos.push({ obj, x: obj.x });
  }

  /** `xFrente` em px de mundo; `avancando` = a frente já saiu do tempo de graça. */
  atualizar(xFrente: number, avancando: boolean, deltaMs: number): void {
    const x = Math.floor(xFrente);
    if (x !== this.xAnterior) {
      this.xAnterior = x;
      for (const img of this.recortes) {
        const corte = x - img.x;
        if (corte <= 0) {
          if (img.isCropped) img.setCrop();
          continue;
        }
        if (corte >= img.width) img.setVisible(false);
        else img.setVisible(true).setCrop(corte, 0, img.width - corte, img.height);
      }
      this.desenharVazio(x);
      this.soltos = this.soltos.filter((s) => {
        if (s.x > x || !s.obj.active) return true;
        this.derrubar(s.obj);
        return false;
      });
    }
    if (!avancando) return;
    this.acumulado += deltaMs;
    while (this.acumulado >= INTERVALO_BLOCO_MS) {
      this.acumulado -= INTERVALO_BLOCO_MS;
      this.soltarBloco(x);
    }
  }

  /** Abismo escuro atrás da frente, com borda pontilhada em faixas (como os degradês de 16 bits). */
  private desenharVazio(x: number): void {
    const g = this.vazio.clear();
    const topo = this.topoDe(x) ?? this.topoBorda;
    this.topoBorda = topo;
    const y0 = Math.round(topo) + 2;
    const largura = 4096;
    for (let k = 0; k < 3; k++)
      g.fillStyle(COR_VAZIO, 0.35 + 0.2 * k).fillRect(x - largura, y0 + 3 * k, largura, 3);
    g.fillStyle(COR_VAZIO, 1).fillRect(x - largura, y0 + 9, largura, 4096);
  }

  private derrubar(obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite): void {
    this.cena.tweens.add({
      targets: obj,
      y: obj.y + 140 + Math.random() * 60,
      angle: (Math.random() - 0.5) * 70,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => obj.setVisible(false),
    });
  }

  /** Bloco de grama ou de solo que se solta na borda e cai. */
  private soltarBloco(x: number): void {
    if (this.blocos >= MAX_BLOCOS) return;
    const topo = this.topoDe(x);
    if (topo === null) return;
    const profundidade = Math.random() < 0.4 ? Math.random() * 6 : 6 + Math.random() * 70;
    const cores = profundidade < 6 ? CORES_GRAMA : CORES_SOLO;
    const tamanho = 2 + Math.floor(Math.random() * 5);
    const bloco = this.cena.add
      .rectangle(
        x - Math.random() * 5,
        Math.round(topo + profundidade),
        tamanho,
        tamanho,
        cores[Math.floor(Math.random() * cores.length)]!,
      )
      .setOrigin(0, 0)
      .setDepth(PROFUNDIDADE.terreno + 1);
    this.blocos++;
    this.cena.tweens.add({
      targets: bloco,
      y: bloco.y + 120 + Math.random() * 100,
      x: bloco.x - 4 - Math.random() * 10,
      alpha: 0.2,
      duration: 650 + Math.random() * 400,
      ease: 'Quad.easeIn',
      onComplete: () => {
        bloco.destroy();
        this.blocos--;
      },
    });
  }
}
