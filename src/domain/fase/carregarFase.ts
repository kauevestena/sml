/**
 * Carrega e valida uma fase (formato de specs/001-fundacao-plataforma/contracts/fase.schema.json).
 * Validação estrutural + consistência geométrica; o esquema JSON completo é verificado nos testes e no
 * script `npm run validar-fases` (Ajv).
 */
import { ehConteudoCaixa, ehTipoCriatura } from '../inimigos/parametros.ts';
import { criarMundo, type Mundo, type PlataformaDef } from '../terreno/mundo.ts';
import { Perfil, type PontoXZ } from '../terreno/perfil.ts';

export type TipoRN = 'inicial' | 'final' | 'intermediaria' | 'alternativa';

export interface RNDef {
  readonly id: string;
  readonly x: number;
  readonly cota: number;
  readonly tipo: TipoRN;
  readonly revelaAresta?: string;
}

export interface FaseDef {
  readonly versaoEsquema: 1;
  readonly id: string;
  readonly mundo: number;
  readonly nome: { readonly 'pt-BR': string; readonly en: string };
  /** false em fases só de plataforma (sem levantamento nem fita zebrada) — spec 003. */
  readonly nivelamento?: boolean;
  readonly regras?: Readonly<Record<string, number | boolean>>;
  readonly perfil: { readonly trechos: readonly { readonly vertices: readonly PontoXZ[] }[] };
  readonly plataformas?: readonly PlataformaDef[];
  readonly rns: readonly RNDef[];
  readonly obstaculos?: readonly {
    readonly tipo: 'agua' | 'rocha' | 'lama';
    readonly x0: number;
    readonly x1: number;
  }[];
  readonly obstrucoesVisada?: readonly {
    readonly tipo: 'rocha' | 'construcao';
    readonly x0: number;
    readonly x1: number;
    readonly zTopo: number;
  }[];
  readonly abismos?: readonly { readonly id: string; readonly x0: number; readonly x1: number }[];
  readonly entidades?: readonly {
    readonly tipo: string;
    readonly x: number;
    readonly z?: number;
    readonly props?: Readonly<Record<string, unknown>>;
  }[];
  readonly inicio: { readonly xRomario: number };
  readonly limites: { readonly xMin: number; readonly xMax: number; readonly zQueda: number };
}

export interface FaseCarregada {
  readonly def: FaseDef;
  readonly perfil: Perfil;
  readonly mundo: Mundo;
}

/** A fita zebrada fica esta distância antes da borda do abismo (spec 003). */
export const RECUO_FITA_M = 0.5;

/** Margem acima do ponto mais alto, em metros, para o topo do mundo (≈ 1 tela). */
const MARGEM_TOPO_M = 14;
const TOLERANCIA_COTA_M = 0.0005;

export class ErroFase extends Error {
  override name = 'ErroFase';
}

function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new ErroFase(mensagem);
}

const ehNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function carregarFase(dado: unknown): FaseCarregada {
  exigir(typeof dado === 'object' && dado !== null, 'Fase: objeto JSON esperado.');
  const def = dado as FaseDef;
  exigir(def.versaoEsquema === 1, 'Fase: versaoEsquema deve ser 1.');
  exigir(typeof def.id === 'string' && def.id.length > 0, 'Fase: "id" ausente.');
  exigir(
    typeof def.nome?.['pt-BR'] === 'string' && typeof def.nome?.en === 'string',
    `Fase ${def.id}: "nome" PT/EN.`,
  );
  exigir(Array.isArray(def.perfil?.trechos), `Fase ${def.id}: "perfil.trechos" ausente.`);
  exigir(Array.isArray(def.rns), `Fase ${def.id}: "rns" ausente.`);
  exigir(ehNumero(def.inicio?.xRomario), `Fase ${def.id}: "inicio.xRomario" inválido.`);
  exigir(
    ehNumero(def.limites?.xMin) && ehNumero(def.limites?.xMax) && ehNumero(def.limites?.zQueda),
    `Fase ${def.id}: "limites" inválidos.`,
  );

  let perfil: Perfil;
  try {
    perfil = new Perfil(def.perfil.trechos);
  } catch (erro) {
    throw new ErroFase(`Fase ${def.id}: perfil inválido — ${(erro as Error).message}`);
  }

  // RNs: uma inicial e uma final, sobre o terreno, com cota = z(x).
  const iniciais = def.rns.filter((r) => r.tipo === 'inicial');
  const finais = def.rns.filter((r) => r.tipo === 'final');
  exigir(iniciais.length === 1, `Fase ${def.id}: deve haver exatamente uma RN inicial.`);
  exigir(finais.length === 1, `Fase ${def.id}: deve haver exatamente uma RN final.`);
  // RN alternativa (saída secreta — spec 006 FR-003): no máximo uma, entre a inicial e a final.
  const alternativas = def.rns.filter((r) => r.tipo === 'alternativa');
  exigir(alternativas.length <= 1, `Fase ${def.id}: no máximo uma RN alternativa.`);
  for (const rn of alternativas)
    exigir(
      rn.x > iniciais[0]!.x && rn.x < finais[0]!.x,
      `Fase ${def.id}: RN alternativa ${rn.id} fora do trecho entre a RN inicial e a final.`,
    );
  // RNs intermediárias (checkpoints — spec 004 FR-007) ficam entre a inicial e a final.
  for (const rn of def.rns.filter((r) => r.tipo === 'intermediaria'))
    exigir(
      rn.x > iniciais[0]!.x && rn.x < finais[0]!.x,
      `Fase ${def.id}: RN intermediária ${rn.id} fora do trecho entre a RN inicial e a final.`,
    );
  for (const rn of def.rns) {
    const z = perfil.z(rn.x);
    exigir(z !== null, `Fase ${def.id}: RN ${rn.id} está fora do terreno (x = ${rn.x}).`);
    exigir(
      Math.abs(z - rn.cota) <= TOLERANCIA_COTA_M,
      `Fase ${def.id}: RN ${rn.id} tem cota ${rn.cota}, mas o terreno em x = ${rn.x} está em ${z.toFixed(4)}.`,
    );
  }

  // Abismos marcados devem coincidir com lacunas do perfil.
  const lacunas = perfil.lacunas();
  for (const abismo of def.abismos ?? []) {
    exigir(
      lacunas.some((l) => Math.abs(l.x0 - abismo.x0) < 1e-9 && Math.abs(l.x1 - abismo.x1) < 1e-9),
      `Fase ${def.id}: abismo ${abismo.id} (${abismo.x0}–${abismo.x1}) não coincide com uma lacuna do perfil.`,
    );
  }

  exigir(
    def.limites.xMin <= perfil.xMin && def.limites.xMax >= perfil.xMax,
    `Fase ${def.id}: limites menores que o perfil.`,
  );
  exigir(perfil.z(def.inicio.xRomario) !== null, `Fase ${def.id}: Romário começa fora do terreno.`);

  // Entidades (specs 004/005): piquetes, caixas de equipamento e criaturas do bestiário.
  for (const e of def.entidades ?? []) {
    const onde = `Fase ${def.id}: entidade ${e.tipo} em x = ${String(e.x)}`;
    exigir(
      e.tipo === 'piquete' || e.tipo === 'caixa' || ehTipoCriatura(e.tipo),
      `${onde}: tipo desconhecido.`,
    );
    exigir(ehNumero(e.x) && e.x >= def.limites.xMin && e.x <= def.limites.xMax, `${onde}: fora dos limites.`);
    if (e.tipo === 'caixa')
      exigir(
        ehConteudoCaixa(e.props?.conteudo),
        `${onde}: props.conteudo deve ser perneira, luvas ou repelente.`,
      );
    if (e.tipo === 'formigueiro')
      exigir(ehNumero(e.props?.ate) && e.props.ate > e.x, `${onde}: props.ate deve ser maior que x.`);
    if (e.tipo === 'caixa' || e.tipo === 'formigueiro' || e.tipo === 'tatu' || e.tipo === 'queroquero')
      exigir(perfil.z(e.x) !== null, `${onde}: precisa de chão.`);
  }

  const plataformas = def.plataformas ?? [];
  for (const p of plataformas) {
    exigir(
      ehNumero(p.x) && ehNumero(p.zTopo) && p.largura > 0 && p.altura > 0,
      `Fase ${def.id}: plataforma inválida em x = ${String(p.x)}.`,
    );
  }

  let zTopo = -Infinity;
  for (const t of def.perfil.trechos) for (const [, z] of t.vertices) zTopo = Math.max(zTopo, z);
  for (const p of plataformas) zTopo = Math.max(zTopo, p.zTopo);
  exigir(def.limites.zQueda < zTopo, `Fase ${def.id}: zQueda deve ficar abaixo do terreno.`);

  // Fita zebrada antes de cada abismo marcado, só em fases com nivelamento (spec 003 FR-002).
  const barreiras =
    def.nivelamento === false ? [] : (def.abismos ?? []).map((a) => ({ id: a.id, x: a.x0 - RECUO_FITA_M }));
  const mundo = criarMundo({
    perfil,
    plataformas,
    limites: def.limites,
    zRef: zTopo + MARGEM_TOPO_M,
    barreiras,
  });
  return { def, perfil, mundo };
}
