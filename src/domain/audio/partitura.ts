/**
 * Partitura em dados (spec 008, FR-011): `public/data/musica/*.json`, todas `tipo jogo`. Tempos em tempos
 * (semínimas) a partir do início; alturas em MIDI. Validação além do esquema JSON: durações e limites.
 */
import type { Escala } from './escala.ts';
import type { DirecaoRasqueado, QualidadeAcorde } from './viola.ts';

export const USOS = ['titulo', 'mapa', 'fase1', 'fase2', 'vitoria', 'derrota'] as const;
export type UsoFaixa = (typeof USOS)[number];
export const RITMOS = ['baiao', 'toada', 'choro', 'cururu', 'moda'] as const;
export const INSTRUMENTOS = ['pulso', 'triangulo', 'ruido', 'viola'] as const;
export type Instrumento = (typeof INSTRUMENTOS)[number];

/** [tempo, duração, midi] */
export type NotaPartitura = readonly [number, number, number];
/** [tempo, duração, raiz (semitons acima do Ré), qualidade, direção opcional] */
export type Rasqueado = readonly [number, number, number, QualidadeAcorde, DirecaoRasqueado?];

export interface Voz {
  readonly instrumento: Instrumento;
  readonly ganho: number;
  /** Largura de pulso do instrumento "pulso" (padrão 0,25). */
  readonly duty?: number;
  /** Segunda voz paralela abaixo (terça ou sexta de dupla caipira). */
  readonly harmonia?: 'terca' | 'sexta';
  readonly notas: readonly NotaPartitura[];
  readonly rasqueados?: readonly Rasqueado[];
}

export interface Partitura {
  readonly id: string;
  readonly titulo: Readonly<Record<string, string>>;
  readonly uso: UsoFaixa;
  readonly ritmo: (typeof RITMOS)[number];
  readonly andamento: number;
  /** Tempos por compasso. */
  readonly compasso: number;
  readonly compassos: number;
  readonly laco: boolean;
  readonly tonica: number;
  readonly escala: Escala;
  readonly vozes: readonly Voz[];
}

const EPS = 1e-9;

function exigir(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`partitura: ${msg}`);
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const intervalo = (v: unknown, a: number, b: number): v is number => num(v) && v >= a && v <= b;

export function carregarPartitura(bruto: unknown): Partitura {
  exigir(typeof bruto === 'object' && bruto !== null, 'objeto esperado');
  const p = bruto as Record<string, unknown>;
  exigir(p.versaoEsquema === 1, 'versaoEsquema deve ser 1');
  exigir(p.tipo === 'jogo', 'tipo deve ser "jogo" (parâmetro de jogo, sem fonte normativa)');
  exigir(typeof p.id === 'string' && p.id.length > 0, 'id obrigatório');
  const id = p.id;
  exigir(USOS.includes(p.uso as never), `${id}: uso inválido`);
  exigir(RITMOS.includes(p.ritmo as never), `${id}: ritmo inválido`);
  exigir(intervalo(p.andamento, 40, 240), `${id}: andamento deve estar em 40–240 bpm`);
  exigir(Number.isInteger(p.compasso) && intervalo(p.compasso, 2, 7), `${id}: compasso deve ter 2–7 tempos`);
  exigir(
    Number.isInteger(p.compassos) && intervalo(p.compassos, 1, 64),
    `${id}: compassos deve estar em 1–64`,
  );
  exigir(typeof p.laco === 'boolean', `${id}: laco deve ser booleano`);
  exigir(intervalo(p.tonica, 24, 96), `${id}: tonica fora de 24–96`);
  exigir(p.escala === 'maior' || p.escala === 'menor', `${id}: escala inválida`);
  const titulo = p.titulo as Record<string, unknown> | undefined;
  exigir(typeof titulo?.['pt-BR'] === 'string' && typeof titulo.en === 'string', `${id}: titulo PT-BR e EN`);
  exigir(
    Array.isArray(p.vozes) && p.vozes.length > 0 && p.vozes.length <= 8,
    `${id}: vozes deve ter 1–8 itens`,
  );
  const total = (p.compasso as number) * (p.compassos as number);

  const vozes = (p.vozes as Record<string, unknown>[]).map((v, i): Voz => {
    const onde = `${id}, voz ${i + 1}`;
    exigir(INSTRUMENTOS.includes(v.instrumento as never), `${onde}: instrumento inválido`);
    exigir(intervalo(v.ganho, 0, 1), `${onde}: ganho deve estar em 0–1`);
    exigir(v.duty === undefined || [0.125, 0.25, 0.5].includes(v.duty as number), `${onde}: duty inválido`);
    exigir(v.harmonia === undefined || v.harmonia === 'terca' || v.harmonia === 'sexta', `${onde}: harmonia`);
    exigir(Array.isArray(v.notas), `${onde}: notas deve ser lista`);
    for (const n of v.notas as unknown[]) {
      exigir(
        Array.isArray(n) && n.length === 3 && n.every(num),
        `${onde}: nota deve ser [tempo, duração, midi]`,
      );
      const [t, d, m] = n as number[];
      exigir(t! >= 0, `${onde}: tempo negativo`);
      exigir(d! > 0, `${onde}: duração deve ser positiva (nota em t=${t})`);
      exigir(t! + d! <= total + EPS, `${onde}: nota em t=${t} ultrapassa o fim (${total} tempos)`);
      exigir(m! >= 0 && m! <= 127, `${onde}: midi fora de 0–127`);
    }
    const ras = v.rasqueados;
    if (ras !== undefined) {
      exigir(v.instrumento === 'viola', `${onde}: rasqueados só na viola`);
      exigir(Array.isArray(ras), `${onde}: rasqueados deve ser lista`);
      for (const r of ras as unknown[]) {
        exigir(Array.isArray(r) && r.length >= 4 && r.length <= 5, `${onde}: rasqueado inválido`);
        const [t, d, raiz, q, dir] = r as [number, number, number, string, string?];
        exigir(
          num(t) && num(d) && num(raiz) && t >= 0 && d > 0,
          `${onde}: rasqueado com tempo/duração inválidos`,
        );
        exigir(t + d <= total + EPS, `${onde}: rasqueado em t=${t} ultrapassa o fim (${total} tempos)`);
        exigir(q === 'M' || q === 'm', `${onde}: qualidade do rasqueado`);
        exigir(dir === undefined || dir === 'baixo' || dir === 'cima', `${onde}: direção do rasqueado`);
      }
    }
    return v as unknown as Voz;
  });

  return { ...(p as unknown as Partitura), vozes };
}
