/**
 * Serviços compartilhados entre as cenas (guardados no registry do Phaser).
 */
import type { Modo, ParametrosModos } from '../domain/modos/modos.ts';
import type { Save } from '../domain/progresso/save.ts';
import type { Config } from '../persistencia/config.ts';
import type { PrefsDisputa } from '../persistencia/prefsDisputa.ts';
import type { ServicoAudio } from './audio/servico.ts';
import type { ControladorEntrada } from './input/acoes.ts';
import type { FonteGamepad } from './input/gamepad.ts';
import type { FonteTeclado } from './input/teclado.ts';
import type { FonteTecladoDisputa } from './input/tecladoDisputa.ts';
import type { FonteToque } from './input/toque.ts';
import type { Overlay } from './ui/overlay.ts';

export interface Contexto {
  readonly entrada: ControladorEntrada;
  readonly teclado: FonteTeclado;
  readonly gamepad: FonteGamepad;
  readonly toque: FonteToque;
  readonly overlay: Overlay;
  /** Trilha e efeitos sintetizados (spec 008). */
  readonly audio: ServicoAudio;
  readonly e2e: boolean;
  config: Config;
  salvarConfig(config: Config): void;
  /** Disputa em tela dividida (spec 009): um controlador de entrada por jogador e o teclado com dois conjuntos. */
  readonly entradasDisputa: readonly [ControladorEntrada, ControladorEntrada];
  readonly tecladoDisputa: FonteTecladoDisputa;
  /** Preferências da disputa, em chave própria do localStorage (FR-014). */
  prefsDisputa: PrefsDisputa;
  salvarPrefsDisputa(prefs: PrefsDisputa): void;
  /** Parâmetros dos modos (spec 004), carregados no Boot. */
  modos: ParametrosModos | null;
  /** Saves Treinamento/Speedrun (spec 004, FR-009): leitura e gravação imediata no localStorage. */
  readonly saves: {
    obter(modo: Modo): Save;
    gravar(save: Save): void;
  };
  /** Redimensiona a tela lógica do jogo (a disputa usa 384×432 ou 768×216 e volta a 384×216 ao sair). */
  redimensionar(largura: number, altura: number): void;
  /** Chamado quando o gamepad desconecta (a cena ativa decide se pausa). */
  aoDesconectarGamepad: (() => void) | null;
}

export const CHAVE_CONTEXTO = 'contexto';
