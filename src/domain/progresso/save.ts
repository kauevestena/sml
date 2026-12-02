/**
 * Saves locais (spec 004, FR-006, FR-009, FR-010; contracts/save.schema.json): um por modo, independentes, com
 * vidas, piquetes, progresso do mapa e recordes. Funções puras — a escrita em localStorage fica em
 * `src/persistencia/saves.ts`. Campos inválidos voltam ao padrão sem descartar o resto (SC-003).
 */
import { ehTipoCriatura, type TipoCriatura } from '../inimigos/catalogo.ts';
import {
  DIFICULDADES,
  ehDificuldade,
  ehModo,
  type Dificuldade,
  type Modo,
  type ParametrosModos,
} from '../modos/modos.ts';

export const VERSAO_SAVE = 1;
export type ChaveRecorde = 'treinamento' | Dificuldade;
export const CHAVES_RECORDE: readonly ChaveRecorde[] = ['treinamento', ...DIFICULDADES];
export type Estrelas = 0 | 1 | 2 | 3;

export interface Recorde {
  readonly tempoS: number | null;
  readonly estrelas: Estrelas;
  /** AAAA-MM-DD da última melhora. */
  readonly data: string;
}

export interface Save {
  readonly versao: 1;
  readonly tipo: Modo;
  readonly vidas: number;
  readonly piquetes: number;
  readonly ultimaDificuldade: Dificuldade;
  readonly mostrarMotivos: boolean;
  readonly bestiario: readonly TipoCriatura[];
  readonly mapa: { readonly posicao: string | null; readonly concluidas: readonly string[] };
  readonly recordes: Readonly<Record<string, Readonly<Partial<Record<ChaveRecorde, Recorde>>>>>;
}

export function saveNovo(tipo: Modo, p: ParametrosModos): Save {
  return {
    versao: 1,
    tipo,
    vidas: p.vidasIniciais,
    piquetes: 0,
    ultimaDificuldade: 'facil',
    mostrarMotivos: tipo === 'treinamento',
    bestiario: [],
    mapa: { posicao: null, concluidas: [] },
    recordes: {},
  };
}

const inteiroNaoNeg = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const ehEstrelas = (v: unknown): v is Estrelas => v === 0 || v === 1 || v === 2 || v === 3;
const ehData = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function normalizarRecorde(v: unknown): Recorde | null {
  if (!ehObjeto(v)) return null;
  const tempoOk =
    v.tempoS === null || (typeof v.tempoS === 'number' && Number.isFinite(v.tempoS) && v.tempoS >= 0);
  if (!tempoOk || !ehEstrelas(v.estrelas) || !ehData(v.data)) return null;
  return { tempoS: v.tempoS as number | null, estrelas: v.estrelas, data: v.data };
}

/** Normaliza um objeto lido do armazenamento; outro tipo ou versão vira save novo (saves independentes). */
export function normalizarSave(bruto: unknown, tipo: Modo, p: ParametrosModos): Save {
  const padrao = saveNovo(tipo, p);
  if (!ehObjeto(bruto) || bruto.versao !== VERSAO_SAVE || !ehModo(bruto.tipo) || bruto.tipo !== tipo)
    return padrao;
  const mapa = ehObjeto(bruto.mapa) ? bruto.mapa : {};
  const concluidas = Array.isArray(mapa.concluidas)
    ? [...new Set(mapa.concluidas.filter((c): c is string => typeof c === 'string'))]
    : [];
  const bestiario = Array.isArray(bruto.bestiario)
    ? [...new Set(bruto.bestiario.filter(ehTipoCriatura))]
    : [];
  const recordes: Record<string, Partial<Record<ChaveRecorde, Recorde>>> = {};
  if (ehObjeto(bruto.recordes)) {
    for (const [fase, porChave] of Object.entries(bruto.recordes)) {
      if (!ehObjeto(porChave)) continue;
      const bons: Partial<Record<ChaveRecorde, Recorde>> = {};
      for (const chave of CHAVES_RECORDE) {
        const r = normalizarRecorde(porChave[chave]);
        if (r) bons[chave] = r;
      }
      if (Object.keys(bons).length > 0) recordes[fase] = bons;
    }
  }
  return {
    versao: 1,
    tipo,
    vidas: inteiroNaoNeg(bruto.vidas) && bruto.vidas > 0 ? bruto.vidas : padrao.vidas,
    piquetes: inteiroNaoNeg(bruto.piquetes) ? bruto.piquetes % p.piquetesPorVida : 0,
    ultimaDificuldade: ehDificuldade(bruto.ultimaDificuldade) ? bruto.ultimaDificuldade : 'facil',
    mostrarMotivos: typeof bruto.mostrarMotivos === 'boolean' ? bruto.mostrarMotivos : padrao.mostrarMotivos,
    bestiario,
    mapa: { posicao: typeof mapa.posicao === 'string' ? mapa.posicao : null, concluidas },
    recordes,
  };
}

/** Lê o texto guardado (ou null); JSON inválido vira save novo. */
export function lerSave(texto: string | null, tipo: Modo, p: ParametrosModos): Save {
  if (!texto) return saveNovo(tipo, p);
  try {
    return normalizarSave(JSON.parse(texto), tipo, p);
  } catch {
    return saveNovo(tipo, p);
  }
}

/** Derrota no Speedrun (FR-006): −1 vida; na última, fim de jogo e vidas restauradas ao padrão (US4.2). */
export function perderVida(save: Save, p: ParametrosModos): { save: Save; fimDeJogo: boolean } {
  const vidas = save.vidas - 1;
  if (vidas <= 0) return { save: { ...save, vidas: p.vidasIniciais }, fimDeJogo: true };
  return { save: { ...save, vidas }, fimDeJogo: false };
}

/** +n piquetes; a cada `piquetesPorVida`, +1 vida (só no Speedrun) e o contador volta (US4.3). */
export function coletarPiquetes(
  save: Save,
  n: number,
  p: ParametrosModos,
): { save: Save; vidasGanhas: number } {
  const total = save.piquetes + n;
  const vidasGanhas = save.tipo === 'speedrun' ? Math.floor(total / p.piquetesPorVida) : 0;
  return {
    save: { ...save, piquetes: total % p.piquetesPorVida, vidas: save.vidas + vidasGanhas },
    vidasGanhas,
  };
}

export function escolherDificuldade(save: Save, d: Dificuldade): Save {
  return { ...save, ultimaDificuldade: d };
}

export function alternarMotivos(save: Save): Save {
  return { ...save, mostrarMotivos: !save.mostrarMotivos };
}

/** Registra o primeiro encontro de uma criatura no Bestiário do save (spec 005, FR-009). */
export function encontrarCriatura(save: Save, especie: TipoCriatura): { save: Save; nova: boolean } {
  if (save.bestiario.includes(especie)) return { save, nova: false };
  return { save: { ...save, bestiario: [...save.bestiario, especie] }, nova: true };
}

/**
 * Fase concluída (FR-009, FR-010): marca a fase só neste save e guarda o melhor tempo e as melhores estrelas,
 * independentes, para a chave (`treinamento` ou a dificuldade).
 */
export function registrarConclusao(
  save: Save,
  faseId: string,
  chave: ChaveRecorde,
  r: { tempoS: number; estrelas: Estrelas },
  data: string,
): { save: Save; novoTempo: boolean; novasEstrelas: boolean } {
  const atual = save.recordes[faseId]?.[chave];
  const novoTempo = !atual || atual.tempoS === null || r.tempoS < atual.tempoS;
  const novasEstrelas = !atual || r.estrelas > atual.estrelas;
  const recorde: Recorde =
    novoTempo || novasEstrelas
      ? {
          tempoS: novoTempo ? r.tempoS : atual!.tempoS,
          estrelas: novasEstrelas ? r.estrelas : atual!.estrelas,
          data,
        }
      : atual!;
  const concluidas = save.mapa.concluidas.includes(faseId)
    ? save.mapa.concluidas
    : [...save.mapa.concluidas, faseId];
  return {
    save: {
      ...save,
      mapa: { posicao: faseId, concluidas },
      recordes: { ...save.recordes, [faseId]: { ...save.recordes[faseId], [chave]: recorde } },
    },
    novoTempo,
    novasEstrelas,
  };
}

/** Melhores estrelas de uma fase em qualquer chave do save. */
export function melhoresEstrelas(save: Save, faseId: string): Estrelas | null {
  const rs = Object.values(save.recordes[faseId] ?? {});
  return rs.length ? (Math.max(...rs.map((r) => r.estrelas)) as Estrelas) : null;
}

/** Resumo para a tela de título (US5.1). */
export function resumoSave(save: Save): {
  concluidas: number;
  estrelas: number;
  vidas: number;
  novo: boolean;
} {
  const estrelas = Object.keys(save.recordes).reduce((s, f) => s + (melhoresEstrelas(save, f) ?? 0), 0);
  return {
    concluidas: save.mapa.concluidas.length,
    estrelas,
    vidas: save.vidas,
    novo: save.mapa.concluidas.length === 0 && Object.keys(save.recordes).length === 0,
  };
}
