/**
 * Lançamento de item na pista do rival (spec 009, FR-010, US4): o item vira uma criatura da spec 005 na pista dele —
 * a tatu-bola rola até a mira de ré em espera, o redemoinho do Saci avança até ela — e segue as regras de sempre:
 * perturba o PM uma vez (`perturbarRe`), pode ser pisada/bloqueada (tatu) ou dissipada em disparada (Saci). Nenhum
 * animal morre: a bola enrola e foge; o Saci some.
 */
import { chutar, type Criatura, type EstadoCriatura } from '../inimigos/criaturas.ts';
import type { TipoCriatura } from '../inimigos/parametros.ts';
import type { Perfil } from '../terreno/perfil.ts';
import type { TipoItem } from './parametros.ts';

export interface AlvoLancamento {
  /** Posição e sentido de avanço do rival (m). */
  readonly xRival: number;
  readonly dirRival: 1 | -1;
  /** Mira de ré do rival que espera a próxima leitura; null enquanto ele mede ou já acabou. */
  readonly xMiraEmEspera: number | null;
  /** Limites da fase do rival (m). */
  readonly xMin: number;
  readonly xMax: number;
}

/** Distância mínima (m) entre o ponto de lançamento e o rival: nunca nasce em cima dele. */
const MIN_DO_RIVAL_M = 2;
const PASSO_M = 0.5;

function nova(
  id: string,
  tipo: TipoCriatura,
  estado: EstadoCriatura,
  x: number,
  z: number,
  dir: 1 | -1,
): Criatura {
  return {
    id,
    tipo,
    estado,
    x,
    z,
    dir,
    t: 0,
    x0: x,
    z0: z,
    x1: x,
    perturbouEm: null,
    gracaS: 0,
    investidas: 0,
  };
}

/**
 * Cria a criatura do item, `aFrenteM` m à frente do rival (recua até achar chão e respeita os limites da fase);
 * null se não houver chão entre o rival e esse ponto. Vai em direção à mira de ré dele; sem mira em espera, o
 * tatu volta na direção do rival e o Saci espera a próxima mira.
 */
export function criaturaDoItem(
  tipo: TipoItem,
  alvo: AlvoLancamento,
  perfil: Perfil,
  aFrenteM: number,
  id: string,
): Criatura | null {
  const lim = (x: number) => Math.min(alvo.xMax - 1, Math.max(alvo.xMin + 1, x));
  let x = lim(alvo.xRival + alvo.dirRival * aFrenteM);
  let z = perfil.z(x);
  while (z === null && Math.abs(x - alvo.xRival) > MIN_DO_RIVAL_M) {
    x -= alvo.dirRival * PASSO_M;
    z = perfil.z(x);
  }
  if (z === null || Math.abs(x - alvo.xRival) < MIN_DO_RIVAL_M - 1e-9) return null;
  const dirAoAlvo: 1 | -1 =
    alvo.xMiraEmEspera === null ? (alvo.dirRival === 1 ? -1 : 1) : alvo.xMiraEmEspera >= x ? 1 : -1;
  if (tipo === 'tatu-bola') {
    const c = nova(id, 'tatu', 'ativa', x, z, dirAoAlvo);
    chutar(c, dirAoAlvo);
    return c;
  }
  return nova(id, 'saci', 'ativa', x, z, dirAoAlvo);
}
