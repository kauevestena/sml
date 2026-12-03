/**
 * Bestiário (spec 005, FR-009): tipos de criatura já encontrados, numa chave global de localStorage — é conteúdo
 * didático, não progresso de um save (004 SC-004). Leitura tolerante.
 */
import { ehTipoCriatura, type TipoCriatura } from '../inimigos/parametros.ts';

export const CHAVE_BESTIARIO = 'str.bestiario';

export interface RegistroBestiario {
  readonly versao: 1;
  readonly encontradas: readonly TipoCriatura[];
}

const VAZIO: RegistroBestiario = { versao: 1, encontradas: [] };

export function lerBestiario(texto: string | null): RegistroBestiario {
  if (!texto) return VAZIO;
  try {
    const d = JSON.parse(texto) as { versao?: unknown; encontradas?: unknown };
    if (d?.versao !== 1 || !Array.isArray(d.encontradas)) return VAZIO;
    return { versao: 1, encontradas: [...new Set(d.encontradas.filter(ehTipoCriatura))] };
  } catch {
    return VAZIO;
  }
}

/** Registra os tipos vistos; devolve o registro novo e os tipos vistos pela primeira vez. */
export function registrarEncontros(
  registro: RegistroBestiario,
  tipos: readonly TipoCriatura[],
): { registro: RegistroBestiario; novos: TipoCriatura[] } {
  const novos = [...new Set(tipos)].filter((t) => !registro.encontradas.includes(t));
  if (novos.length === 0) return { registro, novos };
  return { registro: { versao: 1, encontradas: [...registro.encontradas, ...novos] }, novos };
}
