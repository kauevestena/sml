/**
 * Zona-alvo do bastão com prisma (spec 003 FR-005): do outro lado do abismo, com solo firme, Dh ≤ 150 m da estação
 * (lances curtos — Veiga et al. 2012, p. 231), visada estação–prisma desobstruída e terreno pouco inclinado.
 */
import { varrer, type Faixa, type TerrenoNivelamento } from './faixaValida.ts';
import type { Regras } from './regras.ts';

export type RegraZona =
  'abismo' | 'soloPrisma' | 'distTrigMax' | 'obstrucaoTrig' | 'greidePrisma' | 'alemDaRnFinal';

export interface ZonaAlvo extends Omit<Faixa, 'motivos'> {
  readonly motivos: readonly { readonly x0: number; readonly x1: number; readonly regra: RegraZona }[];
}

const EPS = 1e-9;

/** Primeira regra violada para o prisma em `xAlvo`, com a estação sobre o PM em `xEstacao`; null se válido. */
export function avaliarAlvo(
  t: TerrenoNivelamento,
  regras: Regras,
  xEstacao: number,
  abismo: { readonly x0: number; readonly x1: number },
  xAlvo: number,
  xLimite: number,
): RegraZona | null {
  const { perfil } = t;
  if (xAlvo > xLimite + EPS) return 'alemDaRnFinal';
  if (xAlvo < abismo.x1 - EPS) return 'abismo';
  // Só o abismo marcado pode ficar entre a estação e o prisma.
  if (perfil.lacunas().some((l) => l.x0 >= abismo.x1 - EPS && l.x0 < xAlvo - EPS)) return 'abismo';
  const zAlvo = perfil.z(xAlvo);
  if (zAlvo === null || t.obstaculos.some((o) => xAlvo > o.x0 + EPS && xAlvo < o.x1 - EPS))
    return 'soloPrisma';
  if (Math.abs(xAlvo - xEstacao) > regras.distTrigMaxM + EPS) return 'distTrigMax';
  if (Math.abs(perfil.greide(xAlvo) ?? 0) > regras.greideMaxPrisma + EPS) return 'greidePrisma';
  // Linha de visada da luneta (z_PM + hi) ao prisma (z_alvo + hs): folga mínima sobre o terreno e as obstruções.
  const zEstacao = perfil.z(xEstacao);
  if (zEstacao === null) return 'abismo';
  const za = zEstacao + regras.alturaEstacaoM;
  const zb = zAlvo + regras.alturaPrismaM;
  const linha = (x: number) => za + ((zb - za) * (x - xEstacao)) / (xAlvo - xEstacao);
  const folga = regras.folgaVisadaTrigM;
  for (const trecho of perfil.trechos) {
    for (const [x, z] of trecho.vertices) {
      if (x > xEstacao + EPS && x < xAlvo - EPS && linha(x) - z < folga - EPS) return 'obstrucaoTrig';
    }
  }
  for (const o of t.obstrucoes) {
    if (o.x1 <= xEstacao || o.x0 >= xAlvo) continue;
    const xs = [Math.max(o.x0, xEstacao), Math.min(o.x1, xAlvo)];
    if (xs.some((x) => linha(x) - o.zTopo < folga - EPS)) return 'obstrucaoTrig';
  }
  return null;
}

export function calcularZonaAlvo(
  t: TerrenoNivelamento,
  regras: Regras,
  xEstacao: number,
  abismo: { readonly x0: number; readonly x1: number },
  xLimite: number,
): ZonaAlvo {
  const proxima = t.perfil.lacunas().find((l) => l.x0 >= abismo.x1 - EPS);
  const fim = Math.min(xLimite, xEstacao + regras.distTrigMaxM, proxima?.x0 ?? Infinity, t.perfil.xMax);
  if (fim < abismo.x1 - EPS) return { xRe: xEstacao, intervalos: [], motivos: [] };
  const { intervalos, motivos } = varrer<RegraZona>(abismo.x1, fim, regras.passoAmostragemM, (x) => {
    const regra = avaliarAlvo(t, regras, xEstacao, abismo, x, xLimite);
    return regra === null ? { ok: true } : { ok: false, regra };
  });
  return { xRe: xEstacao, intervalos, motivos };
}
