/**
 * EPIs complementares (perneira, luvas de raspa e repelente) e caixas de equipamento abertas com o botão de
 * ação (spec 005, US4, FR-005..FR-007).
 */
import type { Perfil } from '../terreno/perfil.ts';
import { ehEpiComplementar, type TipoEpiComplementar } from './catalogo.ts';
import type { ParametrosInimigos } from './parametros.ts';

export interface EstadoEpi {
  perneira: boolean;
  luvas: boolean;
  repelenteRestanteS: number;
  invulneravelRestanteS: number;
}

export type ResultadoDano = 'ignorado' | 'absorvido' | 'derrota';

export interface EntidadeComProps {
  readonly tipo: string;
  readonly x: number;
  readonly z?: number;
  readonly props?: Readonly<Record<string, unknown>>;
}

export interface CaixaEquipamento {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly epi: TipoEpiComplementar;
  aberta: boolean;
}

export function criarEstadoEpi(): EstadoEpi {
  return {
    perneira: false,
    luvas: false,
    repelenteRestanteS: 0,
    invulneravelRestanteS: 0,
  };
}

export function aplicarEpi(e: EstadoEpi, tipo: TipoEpiComplementar, p: ParametrosInimigos): void {
  if (tipo === 'perneira') e.perneira = true;
  else if (tipo === 'luvas') e.luvas = true;
  else e.repelenteRestanteS = p.epi.repelenteS;
}

export function avancarEpi(e: EstadoEpi, dtS: number): void {
  if (e.repelenteRestanteS > 0) e.repelenteRestanteS = Math.max(0, e.repelenteRestanteS - dtS);
  if (e.invulneravelRestanteS > 0) e.invulneravelRestanteS = Math.max(0, e.invulneravelRestanteS - dtS);
}

/**
 * Resolve um contato de dano contra Romário:
 * - durante a invulnerabilidade pós-perneira, é ignorado;
 * - com perneira, perde a perneira e fica piscando invulnerável por `invulneravelS` (US4.2);
 * - sem proteção extra, causa derrota (US1.2, US4.4).
 */
export function sofrerDano(e: EstadoEpi, p: ParametrosInimigos): ResultadoDano {
  if (e.invulneravelRestanteS > 0) return 'ignorado';
  if (e.perneira) {
    e.perneira = false;
    e.invulneravelRestanteS = p.epi.invulneravelS;
    return 'absorvido';
  }
  return 'derrota';
}

/** Caixas de equipamento válidas a partir da lista já filtrada por `entidadesAtivas` (FR-006). */
export function caixasDaFase(entidades: readonly EntidadeComProps[], perfil: Perfil): CaixaEquipamento[] {
  const caixas: CaixaEquipamento[] = [];
  entidades.forEach((e, i) => {
    if (e.tipo !== 'caixa') return;
    const epi = e.props?.epi;
    if (!ehEpiComplementar(epi)) return;
    const chao = perfil.z(e.x);
    const z = e.z ?? chao;
    if (z === null) return;
    caixas.push({
      id: `caixa-${caixas.length}`,
      x: e.x,
      z: Math.round(z * 1000) / 1000,
      epi,
      aberta: false,
    });
    void i;
  });
  return caixas;
}

/** Caixa fechada mais próxima ao alcance de Romário (horizontal ≤ alcanceM e na mesma faixa vertical). */
export function caixaProxima(
  caixas: readonly CaixaEquipamento[],
  xR: number,
  zR: number,
  alcanceM: number,
): CaixaEquipamento | null {
  let melhor: CaixaEquipamento | null = null;
  let menorDist = Infinity;
  for (const c of caixas) {
    if (c.aberta) continue;
    const dx = Math.abs(c.x - xR);
    const dz = c.z - zR;
    if (dx <= alcanceM && dz >= -0.6 && dz <= 1.8 && dx < menorDist) {
      melhor = c;
      menorDist = dx;
    }
  }
  return melhor;
}

/** Abre a caixa fechada mais próxima ao alcance de Romário e a devolve (ou null). */
export function abrirCaixaProxima(
  caixas: readonly CaixaEquipamento[],
  xR: number,
  zR: number,
  alcanceM: number,
): CaixaEquipamento | null {
  const c = caixaProxima(caixas, xR, zR, alcanceM);
  if (!c) return null;
  c.aberta = true;
  return c;
}
