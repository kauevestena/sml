/**
 * EPIs complementares como power-ups (spec 005, FR-006, FR-007, research §5–§6): perneira (absorve 1 dano),
 * luvas de raspa (carregar o tatu enrolado) e repelente (15 s); caixas de equipamento abertas com o botão de ação.
 * Os EPIs básicos são permanentes e não têm estado.
 */
import type { Perfil } from '../terreno/perfil.ts';
import { ehConteudoCaixa, type ConteudoCaixa, type ParametrosBestiario } from './parametros.ts';

export interface EstadoEPI {
  perneira: boolean;
  luvas: boolean;
  repelenteS: number;
  invulneravelS: number;
  /** Id do tatu enrolado nas mãos (luvas de raspa). */
  carregando: string | null;
}

export function criarEPI(): EstadoEPI {
  return { perneira: false, luvas: false, repelenteS: 0, invulneravelS: 0, carregando: null };
}

/** Dano (005 US4.2): invulnerável → nada; perneira → perde a perneira e fica invulnerável; senão, derrota. */
export function sofrerDano(e: EstadoEPI, p: ParametrosBestiario): 'imune' | 'perneira' | 'derrota' {
  if (e.invulneravelS > 0) return 'imune';
  if (e.perneira) {
    e.perneira = false;
    e.invulneravelS = p.epi.invulneravelS;
    return 'perneira';
  }
  return 'derrota';
}

export function receberEPI(e: EstadoEPI, conteudo: ConteudoCaixa, p: ParametrosBestiario): void {
  if (conteudo === 'perneira') e.perneira = true;
  else if (conteudo === 'luvas') e.luvas = true;
  else e.repelenteS = p.epi.repelenteS;
}

export function avancarEPI(e: EstadoEPI, dt: number): void {
  e.repelenteS = Math.max(0, e.repelenteS - dt);
  e.invulneravelS = Math.max(0, e.invulneravelS - dt);
}

export interface CaixaEquipamento {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly conteudo: ConteudoCaixa;
}

/** Caixas da fase (`{ tipo: 'caixa', props: { conteudo } }`), com id estável pelo índice na lista de entidades. */
export function caixasDaFase(
  entidades: readonly {
    readonly tipo: string;
    readonly x: number;
    readonly props?: Readonly<Record<string, unknown>>;
  }[],
  perfil: Perfil,
): CaixaEquipamento[] {
  const lista: CaixaEquipamento[] = [];
  entidades.forEach((e, i) => {
    const z = perfil.z(e.x);
    if (e.tipo !== 'caixa' || z === null || !ehConteudoCaixa(e.props?.conteudo)) return;
    lista.push({ id: `caixa-${i}`, x: e.x, z, conteudo: e.props.conteudo });
  });
  return lista;
}

/** Caixa fechada ao alcance de Romário (no chão, a até `alcanceCaixaM`). */
export function caixaAoAlcance(
  caixas: readonly CaixaEquipamento[],
  abertas: ReadonlySet<string>,
  x: number,
  z: number,
  p: ParametrosBestiario,
): CaixaEquipamento | null {
  return (
    caixas.find(
      (c) => !abertas.has(c.id) && Math.abs(c.x - x) <= p.epi.alcanceCaixaM && Math.abs(c.z - z) <= 0.3,
    ) ?? null
  );
}
