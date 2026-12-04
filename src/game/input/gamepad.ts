/**
 * Fonte de entrada: gamepad pela Gamepad API, layout "standard" (FR-009, FR-013).
 */
import { ACOES_ENTRADA, type AcaoEntrada, type ControladorEntrada } from './acoes.ts';
import { ACOES } from './mapeamento.ts';

const ZONA_MORTA = 0.5;

/** Botões do layout standard → ações. */
const BOTOES: ReadonlyArray<readonly [number, AcaoEntrada]> = [
  [0, 'pular'], // A / Cruz
  [1, 'correr'], // B / Círculo
  [2, 'correr'], // X / Quadrado
  [3, 'instalar'], // Y / Triângulo
  [5, 'item'], // RB / R1 (usar item, disputa)
  [7, 'item'], // RT / R2
  [9, 'pausa'], // Start / Options
  [12, 'cima'],
  [13, 'baixo'],
  [14, 'esquerda'],
  [15, 'direita'],
];

export function acoesDoGamepad(
  botoes: ReadonlyArray<{ readonly pressed: boolean }>,
  eixos: readonly number[],
): Set<AcaoEntrada> {
  const ativas = new Set<AcaoEntrada>();
  for (const [indice, acao] of BOTOES) if (botoes[indice]?.pressed) ativas.add(acao);
  const [x = 0, y = 0] = eixos;
  if (x < -ZONA_MORTA) ativas.add('esquerda');
  if (x > ZONA_MORTA) ativas.add('direita');
  if (y < -ZONA_MORTA) ativas.add('cima');
  if (y > ZONA_MORTA) ativas.add('baixo');
  return ativas;
}

export class FonteGamepad {
  private indice: number | null = null;
  private readonly entrada: ControladorEntrada;
  private readonly aoDesconectar: () => void;

  constructor(entrada: ControladorEntrada, aoDesconectar: () => void) {
    this.entrada = entrada;
    this.aoDesconectar = aoDesconectar;
    window.addEventListener('gamepaddisconnected', this.desconectou);
  }

  get conectado(): boolean {
    return this.indice !== null;
  }

  /** Lê o estado (chamar uma vez por quadro). O primeiro gamepad com botão apertado é adotado. */
  atualizar(): void {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    let pad = this.indice !== null ? pads[this.indice] : null;
    if (!pad) {
      pad = Array.from(pads).find((p) => p?.buttons.some((b) => b.pressed)) ?? null;
      if (!pad) return;
      this.indice = pad.index;
    }
    const ativas = acoesDoGamepad(pad.buttons, pad.axes);
    for (const acao of ACOES) this.entrada.definir('gamepad', acao, ativas.has(acao));
  }

  destruir(): void {
    window.removeEventListener('gamepaddisconnected', this.desconectou);
  }

  private readonly desconectou = (evento: GamepadEvent) => {
    if (evento.gamepad.index !== this.indice) return;
    this.indice = null;
    this.entrada.liberar('gamepad');
    this.aoDesconectar();
  };
}

interface PadLido {
  readonly index: number;
  readonly buttons: ReadonlyArray<{ readonly pressed: boolean }>;
}

/** Disputa (spec 009): índice do primeiro controle com botão apertado que ainda não tem dono, ou null. */
export function primeiroGamepadComBotao(
  pads: ArrayLike<PadLido | null>,
  jaAtribuidos: ReadonlySet<number>,
): number | null {
  for (const pad of Array.from(pads)) {
    if (pad && !jaAtribuidos.has(pad.index) && pad.buttons.some((b) => b.pressed)) return pad.index;
  }
  return null;
}

/** Fonte de um controle específico (disputa, spec 009): um por jogador, sem adoção automática. */
export class FonteGamepadIndice {
  private indice: number | null = null;
  private readonly entrada: ControladorEntrada;
  private readonly aoDesconectar: (indice: number) => void;

  constructor(entrada: ControladorEntrada, aoDesconectar: (indice: number) => void) {
    this.entrada = entrada;
    this.aoDesconectar = aoDesconectar;
    window.addEventListener('gamepaddisconnected', this.desconectou);
  }

  definirIndice(indice: number | null): void {
    this.indice = indice;
    this.entrada.liberar('gamepad');
  }

  /** Lê o estado do controle atribuído (chamar uma vez por quadro). */
  atualizar(): void {
    if (this.indice === null) return;
    const pad = typeof navigator.getGamepads === 'function' ? navigator.getGamepads()[this.indice] : null;
    if (!pad) return;
    const ativas = acoesDoGamepad(pad.buttons, pad.axes);
    for (const acao of ACOES_ENTRADA) this.entrada.definir('gamepad', acao, ativas.has(acao));
  }

  destruir(): void {
    window.removeEventListener('gamepaddisconnected', this.desconectou);
  }

  private readonly desconectou = (evento: GamepadEvent) => {
    if (evento.gamepad.index !== this.indice) return;
    this.indice = null;
    this.entrada.liberar('gamepad');
    this.aoDesconectar(evento.gamepad.index);
  };
}
