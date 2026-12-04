/**
 * Gera as texturas, carrega os parâmetros dos modos (spec 004) e segue para o título — ou direto para uma fase com
 * ?fase=<id> (e2e e professor) ou ?disputa (lobby da disputa, spec 009), em Treinamento ou com &modo=speedrun&dificuldade=<facil|medio|dificil>.
 */
import Phaser from 'phaser';
import { carregarParametrosModos, ehDificuldade, ehModo } from '../../domain/modos/modos.ts';
import { carregarEfeitos } from '../../domain/audio/efeitos.ts';
import { carregarPartitura } from '../../domain/audio/partitura.ts';
import { FAIXAS } from '../audio/faixas.ts';
import { gerarTexturas } from '../arte/texturas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';

export class CenaBoot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('modos', `${base}data/modos.json`);
    for (const id of FAIXAS) this.load.json(`musica:${id}`, `${base}data/musica/${id}.json`);
    this.load.json('musica:efeitos', `${base}data/musica/efeitos.json`);
  }

  create(): void {
    const ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    ctx.modos = carregarParametrosModos(this.cache.json.get('modos'));
    ctx.audio.carregar(
      FAIXAS.map((id) => carregarPartitura(this.cache.json.get(`musica:${id}`))),
      carregarEfeitos(this.cache.json.get('musica:efeitos')),
    );
    gerarTexturas(this);
    const url = new URLSearchParams(window.location.search);
    const fase = url.get('fase');
    const modo = url.get('modo');
    const dificuldade = url.get('dificuldade');
    if (url.has('disputa')) this.scene.start('Disputa');
    else if (fase && /^[\w-]+$/.test(fase))
      this.scene.start('Fase', {
        faseId: fase,
        modo: ehModo(modo) ? modo : 'treinamento',
        dificuldade: ehDificuldade(dificuldade) ? dificuldade : 'facil',
      });
    else this.scene.start('Abertura');
  }
}
