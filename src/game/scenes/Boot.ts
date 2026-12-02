/**
 * Gera as texturas provisórias e segue para o título (ou direto para uma fase com ?fase=<id>).
 */
import Phaser from 'phaser';
import { gerarTexturas } from '../arte/placeholders.ts';

export class CenaBoot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    gerarTexturas(this);
    const fase = new URLSearchParams(window.location.search).get('fase');
    if (fase && /^[\w-]+$/.test(fase)) this.scene.start('Fase', { faseId: fase });
    else this.scene.start('Titulo');
  }
}
