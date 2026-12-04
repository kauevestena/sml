/**
 * Efeitos curtos sintetizados (spec 008, FR-016): receitas em `public/data/musica/efeitos.json` (tipo jogo).
 * Cada efeito é uma lista de passos (varredura de frequência com envelope), tocados com pan pelo sintetizador.
 */
export const ONDAS = ['pulso', 'triangulo', 'ruido'] as const;
export type Onda = (typeof ONDAS)[number];

export interface PassoEfeito {
  readonly onda: Onda;
  readonly duty: number;
  readonly f0: number;
  readonly f1: number;
  readonly dur: number;
  readonly ganho: number;
  readonly atraso: number;
}

export type Efeitos = Readonly<Record<string, readonly PassoEfeito[]>>;

function exigir(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`efeitos: ${msg}`);
}
const positivo = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function carregarEfeitos(bruto: unknown): Efeitos {
  exigir(typeof bruto === 'object' && bruto !== null, 'objeto esperado');
  const e = bruto as { versaoEsquema?: unknown; tipo?: unknown; efeitos?: unknown };
  exigir(e.versaoEsquema === 1, 'versaoEsquema deve ser 1');
  exigir(e.tipo === 'jogo', 'tipo deve ser "jogo"');
  exigir(typeof e.efeitos === 'object' && e.efeitos !== null, 'campo efeitos');
  const saida: Record<string, PassoEfeito[]> = {};
  for (const [nome, passos] of Object.entries(e.efeitos as Record<string, unknown>)) {
    exigir(Array.isArray(passos) && passos.length > 0, `${nome}: receita vazia`);
    saida[nome] = (passos as Record<string, unknown>[]).map((p) => {
      exigir(ONDAS.includes(p.onda as never), `${nome}: onda inválida`);
      exigir(positivo(p.f0), `${nome}: f0 deve ser positiva`);
      exigir(positivo(p.f1), `${nome}: f1 deve ser positiva`);
      exigir(positivo(p.dur) && (p.dur as number) <= 2, `${nome}: dur deve estar em (0, 2] s`);
      exigir(typeof p.ganho === 'number' && p.ganho > 0 && p.ganho <= 1, `${nome}: ganho em (0, 1]`);
      exigir(p.atraso === undefined || (typeof p.atraso === 'number' && p.atraso >= 0), `${nome}: atraso`);
      return {
        onda: p.onda as Onda,
        duty: (p.duty as number | undefined) ?? 0.5,
        f0: p.f0 as number,
        f1: p.f1 as number,
        dur: p.dur as number,
        ganho: p.ganho as number,
        atraso: (p.atraso as number | undefined) ?? 0,
      };
    });
  }
  return saida;
}

export function passosDoEfeito(efeitos: Efeitos, nome: string): readonly PassoEfeito[] {
  const passos = efeitos[nome];
  if (!passos) throw new Error(`efeito desconhecido: ${nome}`);
  return passos;
}
