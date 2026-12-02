/**
 * Configurações persistidas em localStorage (FR-010), com versão de esquema. JSON inválido ou mapa de
 * teclado inconsistente voltam aos padrões sem travar o jogo.
 */
import { ehIdioma, type Idioma } from '../i18n/i18n.ts';
import { MAPA_PADRAO, problemasDoMapa, type MapaTeclado } from '../game/input/mapeamento.ts';

export const CHAVE_CONFIG = 'str.config';
export const VERSAO_CONFIG = 1;

export interface Config {
  readonly versao: 1;
  /** null = detectar pelo navegador. */
  readonly idioma: Idioma | null;
  readonly teclado: MapaTeclado;
  readonly volumes: { readonly musica: number; readonly efeitos: number };
  readonly toque: { readonly opacidade: number; readonly tamanho: number };
}

export interface Armazenamento {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

export const CONFIG_PADRAO: Config = {
  versao: 1,
  idioma: null,
  teclado: MAPA_PADRAO,
  volumes: { musica: 0.7, efeitos: 0.8 },
  toque: { opacidade: 0.5, tamanho: 1 },
};

const limitar = (v: unknown, min: number, max: number, padrao: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : padrao;

export function carregarConfig(armazenamento: Armazenamento | null): Config {
  let bruto: unknown;
  try {
    const texto = armazenamento?.getItem(CHAVE_CONFIG);
    if (!texto) return CONFIG_PADRAO;
    bruto = JSON.parse(texto);
  } catch {
    return CONFIG_PADRAO;
  }
  if (typeof bruto !== 'object' || bruto === null) return CONFIG_PADRAO;
  const c = bruto as Record<string, unknown>;
  if (c.versao !== VERSAO_CONFIG) return CONFIG_PADRAO; // migrações futuras entram aqui
  const volumes = (c.volumes ?? {}) as Record<string, unknown>;
  const toque = (c.toque ?? {}) as Record<string, unknown>;
  return {
    versao: 1,
    idioma: ehIdioma(c.idioma) ? c.idioma : null,
    teclado: problemasDoMapa(c.teclado).length === 0 ? (c.teclado as MapaTeclado) : MAPA_PADRAO,
    volumes: {
      musica: limitar(volumes.musica, 0, 1, CONFIG_PADRAO.volumes.musica),
      efeitos: limitar(volumes.efeitos, 0, 1, CONFIG_PADRAO.volumes.efeitos),
    },
    toque: {
      opacidade: limitar(toque.opacidade, 0.2, 1, CONFIG_PADRAO.toque.opacidade),
      tamanho: limitar(toque.tamanho, 0.6, 2, CONFIG_PADRAO.toque.tamanho),
    },
  };
}

export function salvarConfig(armazenamento: Armazenamento | null, config: Config): void {
  try {
    armazenamento?.setItem(CHAVE_CONFIG, JSON.stringify(config));
  } catch {
    // Armazenamento cheio ou bloqueado (modo privado): segue sem persistir.
  }
}
