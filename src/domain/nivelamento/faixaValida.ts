/**
 * Faixa válida para a mira de vante (FR-004, FR-006; derivação em research.md §2): posições x_v à frente da mira
 * de ré em que existe um ponto x_n para o nível (no meio ou deslocado até ±1 m) satisfazendo todas as regras.
 */
import type { Lacuna, Perfil } from '../terreno/perfil.ts';
import type { Regras } from './regras.ts';

export type RegraFaixa =
  | 'abismo'
  | 'soloMira'
  | 'lanceMin'
  | 'alemDaRnFinal'
  | 'visadaMax'
  | 'soloNivel'
  | 'difVisadas'
  | 'alturaMinVisada'
  | 'leituraForaMira'
  | 'obstrucao';

export interface TerrenoNivelamento {
  readonly perfil: Perfil;
  /** Trechos sem solo firme para nível ou mira (água, rocha solta, lama). */
  readonly obstaculos: readonly { readonly x0: number; readonly x1: number }[];
  /** Objetos que bloqueiam a linha de visada. */
  readonly obstrucoes: readonly { readonly x0: number; readonly x1: number; readonly zTopo: number }[];
}

export interface Intervalo {
  readonly x0: number;
  readonly x1: number;
}

export interface Faixa {
  readonly xRe: number;
  readonly intervalos: readonly Intervalo[];
  readonly motivos: readonly (Intervalo & { readonly regra: RegraFaixa })[];
}

export type Avaliacao =
  { readonly ok: true; readonly xNivel: number } | { readonly ok: false; readonly regra: RegraFaixa };

const EPS = 1e-9;
/** Precisão das bordas da faixa: 1 px (1/16 m). */
const PRECISAO_BORDA_M = 1 / 16;

interface Contexto {
  readonly t: TerrenoNivelamento;
  readonly r: Regras;
  readonly lacunas: readonly Lacuna[];
  /** Vértices de todos os trechos, ordenados por x (para o máximo num intervalo em O(log V + k)). */
  readonly vx: Float64Array;
  readonly vz: Float64Array;
}

const cacheVertices = new WeakMap<Perfil, { vx: Float64Array; vz: Float64Array; lacunas: Lacuna[] }>();

function contexto(t: TerrenoNivelamento, r: Regras): Contexto {
  let pre = cacheVertices.get(t.perfil);
  if (!pre) {
    const todos = t.perfil.trechos.flatMap((tr) => tr.vertices).sort((a, b) => a[0] - b[0]);
    pre = {
      vx: Float64Array.from(todos, (v) => v[0]),
      vz: Float64Array.from(todos, (v) => v[1]),
      lacunas: t.perfil.lacunas(),
    };
    cacheVertices.set(t.perfil, pre);
  }
  return { t, r, ...pre };
}

function soloFirme(c: Contexto, x: number): boolean {
  if (c.t.perfil.z(x) === null) return false;
  return !c.t.obstaculos.some((o) => x > o.x0 + EPS && x < o.x1 - EPS);
}

/** Maior cota do terreno e das obstruções de visada em [a, b]. */
function topoEntre(c: Contexto, a: number, b: number): number {
  let maximo = Math.max(c.t.perfil.z(a) ?? -Infinity, c.t.perfil.z(b) ?? -Infinity);
  let lo = 0;
  let hi = c.vx.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (c.vx[m]! < a) lo = m + 1;
    else hi = m;
  }
  for (let i = lo; i < c.vx.length && c.vx[i]! <= b; i++) maximo = Math.max(maximo, c.vz[i]!);
  for (const o of c.t.obstrucoes) if (o.x1 > a && o.x0 < b) maximo = Math.max(maximo, o.zTopo);
  return maximo;
}

/** Regras que não dependem da posição do nível. */
function regraDaVante(c: Contexto, xr: number, xv: number, xLimite: number): RegraFaixa | null {
  if (xv > xLimite + EPS) return 'alemDaRnFinal';
  if (c.lacunas.some((l) => l.x0 < xv - EPS && l.x1 > xr + EPS)) return 'abismo';
  if (!soloFirme(c, xv)) return 'soloMira';
  // Fechar na RN final sempre pode, mesmo a menos do lance mínimo (senão um PM perto dela seria beco sem saída).
  if (xv - xr < c.r.lanceMinM - EPS && xv < xLimite - EPS) return 'lanceMin';
  return null;
}

/** Regras que dependem do nível em x_n (as demais já foram verificadas). */
function regraDoNivel(
  c: Contexto,
  xr: number,
  xv: number,
  xn: number,
  zr: number,
  zm: number,
  topo: number,
): RegraFaixa | null {
  const { r } = c;
  const dr = xn - xr;
  const dv = xv - xn;
  if (dr > r.visadaMaxM + EPS || dv > r.visadaMaxM + EPS) return 'visadaMax';
  if (dr <= 0 || dv <= 0 || !soloFirme(c, xn)) return 'soloNivel';
  if (Math.abs(dr - dv) > r.difVisadasMaxM + EPS) return 'difVisadas';
  const zv = c.t.perfil.z(xn)! + r.alturaInstrumentoM;
  const fmR = zv - zr;
  const fmV = zv - zm;
  if (fmR < r.alturaMinVisadaM - EPS || fmV < r.alturaMinVisadaM - EPS) return 'alturaMinVisada';
  const meioFios = (d: number) => d / (2 * r.constanteEstadimetrica);
  if (
    fmR + meioFios(dr) > r.comprimentoMiraM + EPS ||
    fmV + meioFios(dv) > r.comprimentoMiraM + EPS ||
    fmR - meioFios(dr) < -EPS ||
    fmV - meioFios(dv) < -EPS
  )
    return 'leituraForaMira';
  if (zv - topo < r.alturaMinVisadaM - EPS) return 'obstrucao';
  return null;
}

function avaliar(c: Contexto, xr: number, xv: number, xLimite: number): Avaliacao {
  const fixa = regraDaVante(c, xr, xv, xLimite);
  if (fixa) return { ok: false, regra: fixa };
  const zr = c.t.perfil.z(xr)!;
  const zm = c.t.perfil.z(xv)!;
  const topo = topoEntre(c, xr, xv);
  const meio = (xr + xv) / 2;
  const passo = c.r.passoAmostragemM;
  const maxDesloc = c.r.difVisadasMaxM / 2;
  let primeira: RegraFaixa | null = null;
  for (let k = 0; ; k++) {
    // Deslocamentos 0, +p, −p, +2p, −2p, … até ±1 m (diferença de visadas ≤ 2 m — Veiga p. 206).
    const desloc = k === 0 ? 0 : Math.ceil(k / 2) * passo * (k % 2 === 1 ? 1 : -1);
    if (Math.abs(desloc) > maxDesloc + EPS) break;
    const xn = meio + desloc;
    const regra = regraDoNivel(c, xr, xv, xn, zr, zm, topo);
    if (regra === null) return { ok: true, xNivel: xn };
    primeira ??= regra;
  }
  return { ok: false, regra: primeira! };
}

/** Avalia uma posição exata de vante (usada ao instalar — checagem exata, não só pela amostragem). */
export function avaliarVante(
  t: TerrenoNivelamento,
  regras: Regras,
  xRe: number,
  xVante: number,
  xLimite = Infinity,
): Avaliacao {
  return avaliar(contexto(t, regras), xRe, xVante, xLimite);
}

/**
 * Faixa válida a partir da ré em `xRe`, até `xLimite` (a RN final: não se finca além dela). Amostra a cada
 * `passoAmostragemM` e refina as bordas por bissecção até 1/16 m.
 */
export function calcularFaixa(t: TerrenoNivelamento, regras: Regras, xRe: number, xLimite: number): Faixa {
  const c = contexto(t, regras);
  const inicio = Math.min(xRe + regras.lanceMinM, xLimite);
  let fim = Math.min(xLimite, xRe + 2 * regras.visadaMaxM + regras.difVisadasMaxM, t.perfil.xMax);
  const lacuna = c.lacunas.find((l) => l.x0 >= xRe - EPS);
  if (lacuna) fim = Math.min(fim, lacuna.x0);
  if (inicio > fim + EPS) return { xRe, intervalos: [], motivos: [] };

  const { intervalos, motivos } = varrer(inicio, fim, regras.passoAmostragemM, (x) =>
    avaliar(c, xRe, x, xLimite),
  );
  return { xRe, intervalos, motivos };
}

/**
 * Varre [inicio, fim] a cada `passo`, agrupa amostras de mesmo resultado e refina por bissecção (até 1/16 m) as
 * bordas dos trechos válidos. Usado pela faixa válida (002) e pela zona-alvo do prisma (003).
 */
export function varrer<R extends string>(
  inicio: number,
  fim: number,
  passo: number,
  avaliacao: (x: number) => { readonly ok: true } | { readonly ok: false; readonly regra: R },
): { intervalos: Intervalo[]; motivos: (Intervalo & { regra: R })[] } {
  type Amostra = { x: number; ok: boolean; regra: R | null };
  const amostras: Amostra[] = [];
  for (let k = 0; ; k++) {
    const x = Math.min(fim, inicio + k * passo);
    const a = avaliacao(x);
    amostras.push({ x, ok: a.ok, regra: a.ok ? null : a.regra });
    if (x >= fim - EPS) break;
  }
  const valido = (x: number) => avaliacao(x).ok;
  /** Fronteira entre `a` (válido = va) e `b` (válido = !va); devolve o ponto válido mais próximo dela. */
  const borda = (a: number, b: number, va: boolean): number => {
    let ok = va ? a : b;
    let ruim = va ? b : a;
    while (Math.abs(ok - ruim) > PRECISAO_BORDA_M) {
      const m = (ok + ruim) / 2;
      if (valido(m)) ok = m;
      else ruim = m;
    }
    return ok;
  };
  const intervalos: Intervalo[] = [];
  const motivos: (Intervalo & { regra: R })[] = [];
  let i = 0;
  while (i < amostras.length) {
    const atual = amostras[i]!;
    let j = i;
    while (
      j + 1 < amostras.length &&
      amostras[j + 1]!.ok === atual.ok &&
      amostras[j + 1]!.regra === atual.regra
    )
      j++;
    const ultimo = amostras[j]!;
    if (atual.ok) {
      const x0 = i > 0 ? borda(amostras[i - 1]!.x, atual.x, false) : atual.x;
      const x1 = j + 1 < amostras.length ? borda(ultimo.x, amostras[j + 1]!.x, true) : ultimo.x;
      intervalos.push({ x0, x1 });
    } else {
      motivos.push({ x0: atual.x, x1: ultimo.x, regra: atual.regra! });
    }
    i = j + 1;
  }
  return { intervalos, motivos };
}

/** O x está dentro de algum intervalo da faixa? */
export function naFaixa(faixa: Faixa, x: number): boolean {
  return faixa.intervalos.some((i) => x >= i.x0 - EPS && x <= i.x1 + EPS);
}
