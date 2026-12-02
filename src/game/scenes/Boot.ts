/**
 * Gera as texturas, carrega os parâmetros dos modos (spec 004) e segue para o título — ou direto para uma fase com
 * ?fase=<id> (e2e e professor), em Treinamento ou com &modo=speedrun&dificuldade=<facil|medio|dificil>.
 */
import Phaser from 'phaser';
import { carregarParametrosInimigos } from '../../domain/inimigos/parametros.ts';
import { carregarParametrosModos, ehDificuldade, ehModo } from '../../domain/modos/modos.ts';
import { gerarTexturas } from '../arte/texturas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';

export class CenaBoot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('modos', `${base}data/modos.json`);
    this.load.json('inimigos', `${base}data/inimigos.json`);
  }

  create(): void {
    const ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    ctx.modos = carregarParametrosModos(this.cache.json.get('modos'));
    ctx.inimigos = carregarParametrosInimigos(this.cache.json.get('inimigos'));
    gerarTexturas(this);
    const url = new URLSearchParams(window.location.search);
    const fase = url.get('fase');
    const modo = url.get('modo');
    const dificuldade = url.get('dificuldade');
    if (fase && /^[\w-]+$/.test(fase))
      this.scene.start('Fase', {
        faseId: fase,
        modo: ehModo(modo) ? modo : 'treinamento',
        dificuldade: ehDificuldade(dificuldade) ? dificuldade : 'facil',
      });
    else this.scene.start('Titulo');
  }
}
