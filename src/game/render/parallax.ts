/**
 * Fundo em camadas (parallax): TileSprites presos à tela, rolando a uma fração do deslocamento da câmera.
 */
import type Phaser from 'phaser';

export interface DefCamada {
  chave: string;
  /** Fração do deslocamento horizontal da câmera (0 = fixa, 1 = acompanha o mundo). */
  fx: number;
  /** Fração do deslocamento vertical. */
  fy: number;
  /** Posição vertical na tela quando a câmera está na posição de referência. */
  y: number;
  /** Deriva própria em px/s (nuvens). */
  deriva?: number;
}

/** Composição padrão do Mundo 1, relativa à linha do chão na tela (`yChao`). */
export function camadasCerrado(yChao: number): DefCamada[] {
  return [
    { chave: 'ceu', fx: 0, fy: 0, y: 0 },
    { chave: 'nuvens', fx: 0.08, fy: 0.02, y: 4, deriva: 3 },
    { chave: 'chapadas', fx: 0.15, fy: 0.08, y: yChao - 112 },
    { chave: 'morros', fx: 0.3, fy: 0.15, y: yChao - 74 },
    { chave: 'arbustos', fx: 0.55, fy: 0.3, y: yChao - 34 },
  ];
}

export class Parallax {
  private readonly camadas: { sprite: Phaser.GameObjects.TileSprite; def: DefCamada }[];
  private tempo = 0;
  private refY = 0;

  constructor(cena: Phaser.Scene, defs: readonly DefCamada[], profundidade = -100) {
    const largura = cena.cameras.main.width;
    this.camadas = defs.map((def, i) => {
      const textura = cena.textures.get(def.chave).getSourceImage() as { height: number };
      const sprite = cena.add
        .tileSprite(0, def.y, largura, textura.height, def.chave)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(profundidade + i);
      return { sprite, def };
    });
  }

  /** Define a rolagem vertical de referência (a composição usa `y` das camadas nessa posição). */
  referencia(scrollY: number): void {
    this.refY = scrollY;
  }

  atualizar(scrollX: number, scrollY: number, deltaMs: number): void {
    this.tempo += deltaMs / 1000;
    for (const { sprite, def } of this.camadas) {
      sprite.tilePositionX = Math.round(scrollX * def.fx + this.tempo * (def.deriva ?? 0));
      sprite.y = Math.round(def.y - (scrollY - this.refY) * def.fy);
    }
  }
}
