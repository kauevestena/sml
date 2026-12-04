/**
 * Decisão da disputa (spec 009, FR-005, FR-006, edge cases): vencedor, motivo e pontuação dos três modos.
 */
import { pontos, qualidade, type PesosPontuacao } from './pontuacao.ts';

export type ModoDisputa = 'velocidade' | 'precisao' | 'pontos';
export const MODOS_DISPUTA: readonly ModoDisputa[] = ['velocidade', 'precisao', 'pontos'];
export const ehModoDisputa = (v: unknown): v is ModoDisputa => MODOS_DISPUTA.includes(v as ModoDisputa);

export interface Desempenho {
  readonly concluiu: boolean;
  /** Relógio até fechar a RN final + penalidades (s). */
  readonly tempoS: number;
  readonly ecMm: number;
  readonly toleranciaMm: number;
}

export type Vencedor = 'P1' | 'P2' | 'empate' | 'semVencedor';
export type Motivo =
  | 'tempo'
  | 'qualidade'
  | 'pontos'
  | 'desempateEc'
  | 'desempateTempo'
  | 'naoConcluiu'
  | 'empate'
  | 'semVencedor';

export interface ResultadoDisputa {
  readonly modo: ModoDisputa;
  readonly vencedor: Vencedor;
  readonly motivo: Motivo;
  /** Nota de qualidade de cada pista (0 para quem não concluiu). */
  readonly qualidade: readonly [number, number];
  /** Pontos (só no modo Pontos). */
  readonly pontos: readonly [number, number] | null;
  /** |Ec| > t em cada pista (só vale para quem concluiu). */
  readonly foraDaTolerancia: readonly [boolean, boolean];
  /** Velocidade: o vencedor foi mais rápido mas está fora da tolerância (aviso didático, spec 002 FR-017b). */
  readonly avisoRapidoMasFora: boolean;
}

const EPS = 1e-9;
const igual = (a: number, b: number) => Math.abs(a - b) < EPS;

/** Menor vence; devolve 0 = P1, 1 = P2 ou null em empate. */
function menor(a: number, b: number): 0 | 1 | null {
  return igual(a, b) ? null : a < b ? 0 : 1;
}
function maior(a: number, b: number): 0 | 1 | null {
  return igual(a, b) ? null : a > b ? 0 : 1;
}

export function decidir(
  modo: ModoDisputa,
  p1: Desempenho,
  p2: Desempenho,
  pesos: PesosPontuacao,
  tRefS: number,
): ResultadoDisputa {
  const pistas = [p1, p2] as const;
  const q = pistas.map((p) => (p.concluiu ? qualidade(p.ecMm, p.toleranciaMm) : 0)) as [number, number];
  const fora = pistas.map((p) => p.concluiu && Math.abs(p.ecMm) > p.toleranciaMm) as [boolean, boolean];
  const pts = pistas.map((p) =>
    p.concluiu ? pontos(pesos, { ecMm: p.ecMm, toleranciaMm: p.toleranciaMm, tempoS: p.tempoS, tRefS }) : 0,
  ) as [number, number];
  const base = {
    modo,
    qualidade: q,
    pontos: modo === 'pontos' ? pts : null,
    foraDaTolerancia: fora,
    avisoRapidoMasFora: false,
  } as const;
  const nome = (i: 0 | 1): Vencedor => (i === 0 ? 'P1' : 'P2');

  if (!p1.concluiu && !p2.concluiu) return { ...base, vencedor: 'semVencedor', motivo: 'semVencedor' };
  if (p1.concluiu !== p2.concluiu)
    return { ...base, vencedor: p1.concluiu ? 'P1' : 'P2', motivo: 'naoConcluiu' };

  if (modo === 'velocidade') {
    const i = menor(p1.tempoS, p2.tempoS);
    if (i === null) return { ...base, vencedor: 'empate', motivo: 'empate' };
    return { ...base, vencedor: nome(i), motivo: 'tempo', avisoRapidoMasFora: fora[i] };
  }

  const principal = modo === 'precisao' ? maior(q[0], q[1]) : maior(pts[0], pts[1]);
  if (principal !== null)
    return { ...base, vencedor: nome(principal), motivo: modo === 'precisao' ? 'qualidade' : 'pontos' };
  const porEc = menor(Math.abs(p1.ecMm), Math.abs(p2.ecMm));
  if (porEc !== null) return { ...base, vencedor: nome(porEc), motivo: 'desempateEc' };
  const porTempo = menor(p1.tempoS, p2.tempoS);
  if (porTempo !== null) return { ...base, vencedor: nome(porTempo), motivo: 'desempateTempo' };
  return { ...base, vencedor: 'empate', motivo: 'empate' };
}
