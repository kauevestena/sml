/**
 * Caixas de disputa (spec 009, FR-010, US4): espalhadas pela pista a intervalos regulares (parâmetro), abertas com o
 * botão de ação como as caixas de equipamento da spec 005 (FR-007). Cada uma dá um item sorteado por
 * (semente da disputa, nº da caixa) — as duas pistas numeram as caixas igual, então o item da caixa n é o mesmo
 * para os dois jogadores.
 */
import { criarRng, misturarSementes } from '../rng.ts';
import type { Perfil } from '../terreno/perfil.ts';
import { sortearItem } from './itens.ts';
import type { TipoItem } from './parametros.ts';

export interface CaixaDisputa {
  /** Id estável (`disputa-<indice>`). */
  readonly id: string;
  /** Posição na sequência da pista, a partir de 1. */
  readonly indice: number;
  readonly x: number;
  readonly z: number;
}

/** Quanto a caixa pode ser deslocada (m) para fugir de lacunas, degraus e outras caixas. */
const DESLOCAMENTO_MAX_M = 12;
/** Chão firme dos dois lados da caixa (m) e inclinação máxima aceita (m de desnível no vão). */
const FOLGA_M = 1;
const DESNIVEL_MAX_M = 0.3;
/** Distância mínima (m) de outras caixas da fase. */
const DISTANCIA_MIN_M = 2;

function firme(perfil: Perfil, x: number): boolean {
  const z = perfil.z(x);
  const e = perfil.z(x - FOLGA_M);
  const d = perfil.z(x + FOLGA_M);
  return z !== null && e !== null && d !== null && Math.abs(d - e) <= DESNIVEL_MAX_M;
}

/**
 * Caixas da pista: a cada `espacamentoM` a partir de `xMin`, sem passar de `xMax − espacamentoM/2` (a reta final
 * fica livre). `evitar` lista x de outras caixas da fase. Uma posição sem chão firme por perto é descartada.
 */
export function caixasDeDisputa(
  perfil: Perfil,
  xMin: number,
  xMax: number,
  espacamentoM: number,
  evitar: readonly number[] = [],
): CaixaDisputa[] {
  const lista: CaixaDisputa[] = [];
  if (!(espacamentoM > 0)) return lista;
  for (let k = 1; xMin + k * espacamentoM <= xMax - espacamentoM / 2; k++) {
    const alvo = xMin + k * espacamentoM;
    for (let d = 0; d <= DESLOCAMENTO_MAX_M; d += 0.5) {
      const x = [alvo + d, alvo - d].find(
        (c) =>
          c >= xMin &&
          c <= xMax &&
          firme(perfil, c) &&
          evitar.every((e) => Math.abs(e - c) >= DISTANCIA_MIN_M),
      );
      if (x === undefined) continue;
      lista.push({ id: `disputa-${k}`, indice: k, x, z: perfil.z(x)! });
      break;
    }
  }
  return lista;
}

/** Caixa fechada ao alcance do jogador: no chão (a até 0,3 m) e a até `alcanceM` na horizontal; a mais próxima. */
export function caixaDisputaAoAlcance(
  caixas: readonly CaixaDisputa[],
  abertas: ReadonlySet<string>,
  x: number,
  z: number,
  alcanceM: number,
): CaixaDisputa | null {
  let melhor: CaixaDisputa | null = null;
  for (const c of caixas) {
    if (abertas.has(c.id) || Math.abs(c.x - x) > alcanceM || Math.abs(c.z - z) > 0.3) continue;
    if (!melhor || Math.abs(c.x - x) < Math.abs(melhor.x - x)) melhor = c;
  }
  return melhor;
}

/** Item que a caixa `indice` dá nesta disputa (determinístico; muda a cada revanche, que troca a semente). */
export function itemDaCaixa(sementeDisputa: number, indice: number, itens: readonly TipoItem[]): TipoItem {
  return sortearItem(itens, criarRng(misturarSementes(sementeDisputa ^ 0x2c1b3c6d, indice)));
}
