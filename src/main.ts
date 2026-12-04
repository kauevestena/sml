/**
 * Ponto de entrada: cria os serviços (entrada, i18n, configurações, interface HTML) e o jogo Phaser.
 * Resolução interna 384×216 (1 m = 16 px), escala inteira quando cabe ≥ 2× (FR-007).
 */
import Phaser from 'phaser';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/pixelify-sans/latin-ext-400.css';
import '@fontsource/pixelify-sans/latin-ext-700.css';
import './estilo.css';
import { definirIdioma, detectarIdioma } from './i18n/i18n.ts';
import { carregarConfig, salvarConfig, type Armazenamento } from './persistencia/config.ts';
import { carregarSave, gravarSave } from './persistencia/saves.ts';
import { ServicoAudio } from './game/audio/servico.ts';
import { CHAVE_CONTEXTO, type Contexto } from './game/contexto.ts';
import { ControladorEntrada } from './game/input/acoes.ts';
import { FonteGamepad } from './game/input/gamepad.ts';
import { FonteTeclado } from './game/input/teclado.ts';
import { FonteTecladoDisputa } from './game/input/tecladoDisputa.ts';
import { carregarPrefsDisputa, salvarPrefsDisputa } from './persistencia/prefsDisputa.ts';
import { FonteToque } from './game/input/toque.ts';
import { CenaAbertura } from './game/scenes/Abertura.ts';
import { CenaBoot } from './game/scenes/Boot.ts';
import { CenaDisputa } from './game/scenes/Disputa.ts';
import { CenaFase } from './game/scenes/FaseTeste.ts';
import { CenaMapa } from './game/scenes/Mapa.ts';
import { CenaTitulo } from './game/scenes/Titulo.ts';
import { Overlay } from './game/ui/overlay.ts';

export const LARGURA = 384;
export const ALTURA = 216;

function armazenamentoLocal(): Armazenamento | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const armazenamento = armazenamentoLocal();
const configInicial = carregarConfig(armazenamento);
definirIdioma(configInicial.idioma ?? detectarIdioma(navigator.languages ?? [navigator.language]));

const entrada = new ControladorEntrada();
const entradasDisputa = [new ControladorEntrada(), new ControladorEntrada()] as const;
const prefsDisputaInicial = carregarPrefsDisputa(armazenamento);
const overlay = new Overlay(document.getElementById('ui')!);
const contexto: Contexto = {
  entrada,
  overlay,
  audio: new ServicoAudio(() => contexto.config.volumes),
  teclado: new FonteTeclado(entrada, configInicial.teclado),
  gamepad: new FonteGamepad(entrada, () => contexto.aoDesconectarGamepad?.()),
  toque: new FonteToque(entrada, overlay.raiz, configInicial.toque.opacidade),
  entradasDisputa,
  tecladoDisputa: new FonteTecladoDisputa(entradasDisputa, prefsDisputaInicial.teclas),
  prefsDisputa: prefsDisputaInicial,
  salvarPrefsDisputa(prefs) {
    this.prefsDisputa = prefs;
    this.tecladoDisputa.definirTeclas(prefs.teclas);
    salvarPrefsDisputa(armazenamento, prefs);
  },
  e2e: new URLSearchParams(window.location.search).has('e2e'),
  config: configInicial,
  salvarConfig(config) {
    this.config = config;
    salvarConfig(armazenamento, config);
  },
  modos: null,
  saves: {
    obter(modo) {
      if (!contexto.modos) throw new Error('Parâmetros dos modos ainda não carregados.');
      return carregarSave(armazenamento, modo, contexto.modos);
    },
    gravar(save) {
      gravarSave(armazenamento, save);
    },
  },
  redimensionar(largura, altura) {
    jogo.scale.resize(largura, altura);
    ajustarEscala();
  },
  aoDesconectarGamepad: null,
};
contexto.toque.mostrar(false);
contexto.audio.conectarJanela();
if (contexto.e2e)
  (window as unknown as Record<string, unknown>).__STR_AUDIO__ = () => contexto.audio.diagnostico();

const jogo = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'jogo',
  width: LARGURA,
  height: ALTURA,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#9ad0ec',
  banner: false,
  audio: { noAudio: true },
  input: { keyboard: false, gamepad: false },
  scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.CENTER_BOTH },
  callbacks: {
    preBoot: (game) => game.registry.set(CHAVE_CONTEXTO, contexto),
  },
  scene: [
    CenaBoot,
    // Tela de abertura (spec 008 US7) antes do título; os links diretos a pulam.
    CenaAbertura,
    CenaTitulo,
    CenaMapa,
    CenaFase,
    // Disputa em tela dividida (spec 009): a cena da disputa e uma cena de fase por pista.
    CenaDisputa,
    new CenaFase('Pista1'),
    new CenaFase('Pista2'),
  ],
});

jogo.events.on(Phaser.Core.Events.PRE_STEP, () => contexto.gamepad.atualizar());

function ajustarEscala(): void {
  const razao = Math.min(window.innerWidth / jogo.scale.width, window.innerHeight / jogo.scale.height);
  // Escala inteira quando cabe ao menos 2×; abaixo disso, ajuste fracionário para não desperdiçar tela.
  const zoom = razao >= 2 ? Math.floor(razao) : Math.max(razao, 0.5);
  jogo.scale.setZoom(zoom);
  requestAnimationFrame(() => overlay.ajustar(jogo.canvas, zoom));
}

jogo.events.once(Phaser.Core.Events.READY, ajustarEscala);
window.addEventListener('resize', ajustarEscala);
window.addEventListener('orientationchange', ajustarEscala);
