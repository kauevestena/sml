/**
 * Frente de colapso do Speedrun (spec 004, FR-003/FR-004, research §4–§5): parada durante o tempo de graça,
 * depois avança da esquerda para a direita a velocidade constante. Derrota quando alcança a mira de que o
 * levantamento ainda depende (ponto protegido) ou Romário.
 */
export interface FrenteColapso {
  readonly x0: number;
  x: number;
  readonly gracaS: number;
  readonly velocidadeMS: number;
  tempoS: number;
}

export function criarFrente(x0: number, c: { gracaS: number; velocidadeMS: number }): FrenteColapso {
  return { x0, x: x0, gracaS: c.gracaS, velocidadeMS: c.velocidadeMS, tempoS: 0 };
}

export function avancarFrente(f: FrenteColapso, dtS: number): void {
  f.tempoS += dtS;
  f.x = f.x0 + Math.max(0, f.tempoS - f.gracaS) * f.velocidadeMS;
}

export const emGraca = (f: FrenteColapso): boolean => f.tempoS < f.gracaS;
export const restanteGracaS = (f: FrenteColapso): number => Math.max(0, f.gracaS - f.tempoS);

/** Onde a frente parte: xMin da fase ou `recuo` atrás do checkpoint, nunca antes de xMin. */
export function xInicialFrente(xMin: number, xCheckpoint: number | null, recuoM: number): number {
  return xCheckpoint === null ? xMin : Math.max(xMin, xCheckpoint - recuoM);
}

/** Estados do controle do levantamento (game/nivelamento/ControleLevantamento.ts). */
export type EstadoLeitura =
  | 'livre'
  | 'indo'
  | 'lendoRe'
  | 'lendoVante'
  | 'devolvendo'
  | 'fim'
  | 'prisma'
  | 'mirando'
  | 'voando'
  | 'retornando'
  | 'medindo';

/**
 * Mira (ou estação) de que o levantamento ainda depende (research §5): a ré do lance em leitura até a leitura de
 * ré; senão a ré atual (último PM). Nenhum depois do fechamento final.
 */
export function pontoProtegido(
  estado: EstadoLeitura,
  xs: { readonly xReAtual: number; readonly xReLance: number | null },
): number | null {
  switch (estado) {
    case 'fim':
      return null;
    case 'indo':
    case 'lendoRe':
    case 'medindo':
      return xs.xReLance ?? xs.xReAtual;
    default:
      return xs.xReAtual;
  }
}

export type MotivoDerrota = 'colapso' | 'alcancado' | 'queda' | 'rejeitado' | 'dano';

/** Derrota pela frente (FR-004): primeiro a mira protegida, depois Romário. Sem frente (Treinamento), nunca. */
export function verificarDerrota(s: {
  readonly xFrente: number | null;
  readonly xProtegido: number | null;
  readonly xRomario: number;
}): 'colapso' | 'alcancado' | null {
  if (s.xFrente === null) return null;
  if (s.xProtegido !== null && s.xFrente >= s.xProtegido) return 'colapso';
  if (s.xFrente >= s.xRomario) return 'alcancado';
  return null;
}
