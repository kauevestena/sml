/**
 * Regras de nivelamento (FR-014): parâmetros normativos (com fonte) e de jogo, lidos de `public/data/regras.json`
 * (esquema em specs/002-nivelamento-geometrico/contracts/regras.schema.json), com sobrescritas por fase (FR-016).
 */

export class ErroRegras extends Error {
  override name = 'ErroRegras';
}

const CHAVES_NUMERO = [
  'visadaMaxM',
  'visadaIdealM',
  'difVisadasMaxM',
  'alturaMinVisadaM',
  'tolFioMedioM',
  'constanteEstadimetrica',
  'tolFechamentoNmm',
  'limiteErroGrosseiroM',
  'raioTerraM',
  'coefRefracao',
  'comprimentoMiraM',
  'alturaInstrumentoM',
  'alturaEstacaoM',
  'alturaPrismaM',
  'lanceMinM',
  'passoAmostragemM',
  'distTrigMaxM',
  'folgaVisadaTrigM',
  'greideMaxPrisma',
] as const;

const CHAVES_ERRO = [
  'sigmaEstimativaMm',
  'sigmaPorMetroMm',
  'colimacaoMaxSeg',
  'indiceMaxMm',
  'inclinacaoMaxGraus',
  'velParadoPxQ',
  'estacaoAngularSeg',
  'estacaoDistanciaMm',
  'estacaoDistanciaPpm',
  'alturaMm',
] as const;

type ChaveNumero = (typeof CHAVES_NUMERO)[number];
type ChaveErro = (typeof CHAVES_ERRO)[number];

export type Regras = { readonly [K in ChaveNumero]: number } & {
  readonly lancesPares: boolean;
  readonly erro: { readonly [K in ChaveErro]: number } & {
    readonly perturbacaoPmMm: readonly [number, number];
  };
  /** Frações de t para 3, 2 e 1 estrela (FR-015). */
  readonly estrelas: readonly [number, number, number];
  /** Fonte de cada parâmetro (chave achatada, ex.: "visadaMaxM", "erro.indiceMaxMm"). */
  readonly fontes: Readonly<Record<string, string>>;
};

/** Teto da visada máxima por fase (NBR 13133, 5.17.1). */
export const VISADA_MAXIMA_TETO_M = 80;
/** Parâmetros que uma fase não pode sobrescrever (n igual em todos os modos — FR-018; hs fixo — spec 003). */
const NAO_SOBRESCREVIVEIS = new Set(['tolFechamentoNmm', 'alturaPrismaM']);

type Bruto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Bruto => typeof v === 'object' && v !== null && !Array.isArray(v);

function param(fonte: Bruto, chave: string, caminho: string, fontes: Record<string, string>): unknown {
  const p = fonte[chave];
  if (!ehObjeto(p)) throw new ErroRegras(`regras: "${caminho}" ausente`);
  if (typeof p.fonte !== 'string' || p.fonte.trim() === '')
    throw new ErroRegras(`regras: "${caminho}" sem fonte`);
  if (p.tipo !== 'norma' && p.tipo !== 'jogo') throw new ErroRegras(`regras: "${caminho}" com tipo inválido`);
  fontes[caminho] = p.fonte;
  return p.valor;
}

function numero(v: unknown, caminho: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v))
    throw new ErroRegras(`regras: "${caminho}" deve ser número`);
  return v;
}

export function carregarRegras(dado: unknown): Regras {
  if (!ehObjeto(dado)) throw new ErroRegras('regras: o arquivo deve ser um objeto');
  if (dado.versaoEsquema !== 1) throw new ErroRegras('regras: versaoEsquema deve ser 1');
  const fontes: Record<string, string> = {};
  const valores: Record<string, number> = {};
  for (const chave of CHAVES_NUMERO) valores[chave] = numero(param(dado, chave, chave, fontes), chave);
  const pares = param(dado, 'lancesPares', 'lancesPares', fontes);
  if (typeof pares !== 'boolean') throw new ErroRegras('regras: "lancesPares" deve ser booleano');
  if (!ehObjeto(dado.erro)) throw new ErroRegras('regras: "erro" ausente');
  const erro: Record<string, unknown> = {};
  for (const chave of CHAVES_ERRO)
    erro[chave] = numero(param(dado.erro, chave, `erro.${chave}`, fontes), chave);
  const perturbacao = param(dado.erro, 'perturbacaoPmMm', 'erro.perturbacaoPmMm', fontes);
  if (!Array.isArray(perturbacao) || perturbacao.length !== 2)
    throw new ErroRegras('regras: "erro.perturbacaoPmMm" deve ser [mín, máx]');
  erro.perturbacaoPmMm = [numero(perturbacao[0], 'perturbacao'), numero(perturbacao[1], 'perturbacao')];
  const estrelas = param(dado, 'estrelas', 'estrelas', fontes);
  if (!Array.isArray(estrelas) || estrelas.length !== 3)
    throw new ErroRegras('regras: "estrelas" deve ter 3 frações');
  const fracoes = estrelas.map((f) => numero(f, 'estrelas')) as [number, number, number];
  if (!(fracoes[0] < fracoes[1] && fracoes[1] < fracoes[2]))
    throw new ErroRegras('regras: frações de "estrelas" devem ser crescentes');
  if (valores.visadaMaxM! > VISADA_MAXIMA_TETO_M)
    throw new ErroRegras(`regras: visadaMaxM acima do teto de ${VISADA_MAXIMA_TETO_M} m`);
  return {
    ...(valores as { [K in ChaveNumero]: number }),
    lancesPares: pares,
    erro: erro as Regras['erro'],
    estrelas: fracoes,
    fontes,
  };
}

/** Aplica as sobrescritas de uma fase (campo `regras` da fase), validando-as. */
export function resolverRegras(
  base: Regras,
  sobrescritas: Readonly<Record<string, number | boolean>> = {},
): Regras {
  const resultado: Record<string, unknown> = { ...base };
  for (const [chave, valor] of Object.entries(sobrescritas)) {
    if (NAO_SOBRESCREVIVEIS.has(chave)) throw new ErroRegras(`fase não pode sobrescrever "${chave}"`);
    if (chave === 'lancesPares') {
      if (typeof valor !== 'boolean') throw new ErroRegras('"lancesPares" deve ser booleano');
    } else if (!(CHAVES_NUMERO as readonly string[]).includes(chave)) {
      throw new ErroRegras(`regra desconhecida na fase: "${chave}"`);
    } else if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
      throw new ErroRegras(`"${chave}" deve ser número positivo`);
    }
    if (chave === 'visadaMaxM' && (valor as number) > base.visadaMaxM)
      throw new ErroRegras(`visadaMaxM da fase acima do teto de ${base.visadaMaxM} m (NBR 13133, 5.17.1)`);
    resultado[chave] = valor;
  }
  return resultado as Regras;
}
