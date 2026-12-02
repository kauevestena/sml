/**
 * Ações do jogo e mapeamento de teclado (FR-009). Teclas identificadas por `KeyboardEvent.code`.
 * Regras: toda ação tem ao menos uma tecla; uma tecla serve a uma só ação; Ctrl/Meta/Alt nunca são aceitos
 * (conflitam com atalhos do navegador, ex.: Ctrl+W fecha a aba).
 */
export const ACOES = [
  'esquerda',
  'direita',
  'cima',
  'baixo',
  'pular',
  'correr',
  'instalar',
  'pausa',
] as const;
export type Acao = (typeof ACOES)[number];
export type MapaTeclado = Record<Acao, readonly string[]>;

export const MAPA_PADRAO: MapaTeclado = {
  esquerda: ['ArrowLeft', 'KeyA'],
  direita: ['ArrowRight', 'KeyD'],
  cima: ['ArrowUp', 'KeyW'],
  baixo: ['ArrowDown', 'KeyS'],
  pular: ['KeyZ', 'Space'],
  correr: ['KeyX', 'ShiftLeft'],
  instalar: ['KeyC'],
  pausa: ['Escape', 'Enter'],
};

export const ehModificadorProibido = (codigo: string) => /^(Control|Meta|Alt|OS)/.test(codigo);

export function acaoDaTecla(mapa: MapaTeclado, codigo: string): Acao | undefined {
  return ACOES.find((acao) => mapa[acao].includes(codigo));
}

/** Lista de problemas do mapa (vazia = válido). */
export function problemasDoMapa(mapa: unknown): string[] {
  if (typeof mapa !== 'object' || mapa === null) return ['mapa ausente'];
  const m = mapa as Record<string, unknown>;
  const problemas: string[] = [];
  const usadas = new Map<string, string>();
  for (const acao of ACOES) {
    const teclas = m[acao];
    if (!Array.isArray(teclas) || teclas.length === 0 || !teclas.every((t) => typeof t === 'string')) {
      problemas.push(`${acao}: sem tecla`);
      continue;
    }
    for (const tecla of teclas as string[]) {
      if (ehModificadorProibido(tecla)) problemas.push(`${acao}: ${tecla} é modificador proibido`);
      const outra = usadas.get(tecla);
      if (outra) problemas.push(`${tecla} usada em ${outra} e ${acao}`);
      usadas.set(tecla, acao);
    }
  }
  return problemas;
}

export type ResultadoRemapeamento =
  | { readonly ok: true; readonly mapa: MapaTeclado }
  | { readonly ok: false; readonly motivo: 'modificador' }
  | { readonly ok: false; readonly motivo: 'conflito'; readonly acaoConflitante: Acao };

/** Define `codigo` como a tecla da ação (substitui as anteriores dessa ação). */
export function remapear(mapa: MapaTeclado, acao: Acao, codigo: string): ResultadoRemapeamento {
  if (ehModificadorProibido(codigo)) return { ok: false, motivo: 'modificador' };
  const dona = acaoDaTecla(mapa, codigo);
  if (dona && dona !== acao) return { ok: false, motivo: 'conflito', acaoConflitante: dona };
  return { ok: true, mapa: { ...mapa, [acao]: [codigo] } };
}
