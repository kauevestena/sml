/**
 * Sementes da disputa (spec 009, FR-009): os erros de leitura de cada lance derivam de (semente da disputa, índice
 * do lance) — não da ordem de consumo do RNG — para que os dois jogadores recebam o mesmo erro por lance.
 */
import { misturarSementes as misturar } from '../rng.ts';

export const sementeDoLance = (sementeDisputa: number, indiceLance: number): number =>
  misturar(sementeDisputa, indiceLance);

/** Nova semente a cada revanche (`numero` = 1, 2, …). */
export const sementeDaRevanche = (sementeDisputa: number, numero: number): number =>
  misturar(sementeDisputa ^ 0x5bd1e995, numero);
