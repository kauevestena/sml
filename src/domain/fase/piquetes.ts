/**
 * Piquetes coletáveis (spec 004 US4.3; antecipado em forma mínima da spec 005 FR-008) e filtro das entidades
 * por dificuldade: inimigos e caixas de equipamento só quando a partida tem inimigos (004 FR-005; 005 FR-006).
 */
import type { Perfil } from '../terreno/perfil.ts';

export interface EntidadeDef {
  readonly tipo: string;
  readonly x: number;
  readonly z?: number;
}

export interface Piquete {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

/** Sem z, o piquete flutua esta altura acima do terreno (m). */
export const ALTURA_PIQUETE_M = 0.8;
/** Alcance da coleta em torno do pé de Romário (m). */
const ALCANCE_X_M = 0.6;
const ALCANCE_Z_M: readonly [number, number] = [-0.5, 2.1];

/** Entidades que existem em qualquer modo. */
const SEMPRE_ATIVAS = new Set(['piquete']);

export function entidadesAtivas<E extends EntidadeDef>(
  entidades: readonly E[],
  regras: { readonly inimigos: boolean },
): E[] {
  return entidades.filter((e) => regras.inimigos || SEMPRE_ATIVAS.has(e.tipo));
}

/** Piquetes da fase com id estável (`piquete-<índice na lista de entidades>`); sem chão nem z, ficam de fora. */
export function piquetesDaFase(entidades: readonly EntidadeDef[], perfil: Perfil): Piquete[] {
  const lista: Piquete[] = [];
  entidades.forEach((e, i) => {
    if (e.tipo !== 'piquete') return;
    const chao = perfil.z(e.x);
    const z = e.z ?? (chao === null ? null : chao + ALTURA_PIQUETE_M);
    if (z !== null) lista.push({ id: `piquete-${i}`, x: e.x, z: Math.round(z * 1000) / 1000 });
  });
  return lista;
}

/** Ids dos piquetes que tocam o corpo de Romário (pé em `zR`) e ainda não foram coletados. */
export function coletarPiquetes(
  lista: readonly Piquete[],
  coletados: ReadonlySet<string>,
  xR: number,
  zR: number,
): string[] {
  return lista
    .filter(
      (p) =>
        !coletados.has(p.id) &&
        Math.abs(p.x - xR) <= ALCANCE_X_M &&
        p.z - zR >= ALCANCE_Z_M[0] &&
        p.z - zR <= ALCANCE_Z_M[1],
    )
    .map((p) => p.id);
}
