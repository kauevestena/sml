/**
 * Serviços compartilhados entre as cenas (guardados no registry do Phaser).
 */
import type { ParametrosInimigos } from '../domain/inimigos/parametros.ts';
import type { Modo, ParametrosModos } from '../domain/modos/modos.ts';
import type { Save } from '../domain/progresso/save.ts';
import type { Config } from '../persistencia/config.ts';
import type { ControladorEntrada } from './input/acoes.ts';
import type { FonteGamepad } from './input/gamepad.ts';
import type { FonteTeclado } from './input/teclado.ts';
import type { FonteToque } from './input/toque.ts';
import type { Overlay } from './ui/overlay.ts';

export interface Contexto {
  readonly entrada: ControladorEntrada;
  readonly teclado: FonteTeclado;
  readonly gamepad: FonteGamepad;
  readonly toque: FonteToque;
  readonly overlay: Overlay;
  readonly e2e: boolean;
  config: Config;
  salvarConfig(config: Config): void;
  /** Parâmetros dos modos (spec 004), carregados no Boot. */
  modos: ParametrosModos | null;
  /** Parâmetros de inimigos e EPIs (spec 005), carregados no Boot. */
  inimigos: ParametrosInimigos | null;
  /** Saves Treinamento/Speedrun (spec 004, FR-009): leitura e gravação imediata no localStorage. */
  readonly saves: {
    obter(modo: Modo): Save;
    gravar(save: Save): void;
  };
  /** Chamado quando o gamepad desconecta (a cena ativa decide se pausa). */
  aoDesconectarGamepad: (() => void) | null;
}

export const CHAVE_CONTEXTO = 'contexto';
