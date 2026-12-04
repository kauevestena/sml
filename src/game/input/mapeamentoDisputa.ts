/**
 * Teclas da disputa em tela dividida (spec 009, FR-011): um conjunto por jogador, uma tecla por ação,
 * remapeáveis por jogador sem conflito dentro nem entre os conjuntos. Ctrl/Cmd/Alt nunca são aceitos
 * (spec 001 FR-009) e Esc/Enter ficam reservadas à pausa. Teclas identificadas por `KeyboardEvent.code`.
 */
import type { Jogador } from '../../domain/versus/atribuicao.ts';
import type { AcaoEntrada } from './acoes.ts';
import { ehModificadorProibido } from './mapeamento.ts';

export const ACOES_DISPUTA = ['esquerda', 'direita', 'pular', 'baixo', 'correr', 'instalar', 'item'] as const;
export type AcaoDisputa = (typeof ACOES_DISPUTA)[number];
export type MapaDisputa = Readonly<Record<AcaoDisputa, string>>;
export type TeclasDisputa = readonly [MapaDisputa, MapaDisputa];

export const TECLAS_PADRAO_DISPUTA: TeclasDisputa = [
  {
    esquerda: 'KeyA',
    direita: 'KeyD',
    pular: 'KeyW',
    baixo: 'KeyS',
    correr: 'KeyF',
    instalar: 'KeyG',
    item: 'KeyR',
  },
  {
    esquerda: 'ArrowLeft',
    direita: 'ArrowRight',
    pular: 'ArrowUp',
    baixo: 'ArrowDown',
    correr: 'Period',
    instalar: 'Comma',
    item: 'Slash',
  },
];

const TECLAS_RESERVADAS = ['Escape', 'Enter', 'NumpadEnter'];
export const ehTeclaReservada = (codigo: string) => TECLAS_RESERVADAS.includes(codigo);

export function acaoDisputaDaTecla(
  teclas: TeclasDisputa,
  codigo: string,
): { readonly jogador: Jogador; readonly acao: AcaoDisputa } | undefined {
  for (const jogador of [0, 1] as const) {
    const acao = ACOES_DISPUTA.find((a) => teclas[jogador][a] === codigo);
    if (acao) return { jogador, acao };
  }
  return undefined;
}

/** Ações de entrada ligadas por uma ação da disputa: "pular" também sobe a mira (como o "cima" do jogo solo). */
export function acoesDeEntradaDaDisputa(acao: AcaoDisputa): readonly AcaoEntrada[] {
  return acao === 'pular' ? ['pular', 'cima'] : [acao];
}

/** Lista de problemas das teclas (vazia = válido). */
export function problemasDasTeclas(teclas: unknown): string[] {
  if (!Array.isArray(teclas) || teclas.length !== 2) return ['teclas da disputa: esperados dois conjuntos'];
  const problemas: string[] = [];
  const usadas = new Map<string, string>();
  for (const jogador of [0, 1] as const) {
    const mapa = teclas[jogador] as Record<string, unknown> | null;
    if (typeof mapa !== 'object' || mapa === null) {
      problemas.push(`P${jogador + 1}: conjunto ausente`);
      continue;
    }
    for (const acao of ACOES_DISPUTA) {
      const tecla = mapa[acao];
      const dono = `P${jogador + 1} ${acao}`;
      if (typeof tecla !== 'string' || tecla === '') {
        problemas.push(`${dono}: sem tecla`);
        continue;
      }
      if (ehModificadorProibido(tecla)) problemas.push(`${dono}: ${tecla} é modificador proibido`);
      if (ehTeclaReservada(tecla)) problemas.push(`${dono}: ${tecla} é reservada à pausa`);
      const outra = usadas.get(tecla);
      if (outra) problemas.push(`${tecla} usada em ${outra} e ${dono}`);
      usadas.set(tecla, dono);
    }
  }
  return problemas;
}

export type ResultadoRemapeamentoDisputa =
  | { readonly ok: true; readonly teclas: TeclasDisputa }
  | { readonly ok: false; readonly motivo: 'modificador' | 'reservada' }
  | {
      readonly ok: false;
      readonly motivo: 'conflito';
      readonly jogador: Jogador;
      readonly acao: AcaoDisputa;
    };

/** Define `codigo` como a tecla de `acao` do `jogador`; o conjunto do outro jogador nunca muda. */
export function remapearDisputa(
  teclas: TeclasDisputa,
  jogador: Jogador,
  acao: AcaoDisputa,
  codigo: string,
): ResultadoRemapeamentoDisputa {
  if (ehModificadorProibido(codigo)) return { ok: false, motivo: 'modificador' };
  if (ehTeclaReservada(codigo)) return { ok: false, motivo: 'reservada' };
  const dona = acaoDisputaDaTecla(teclas, codigo);
  if (dona && !(dona.jogador === jogador && dona.acao === acao)) {
    return { ok: false, motivo: 'conflito', jogador: dona.jogador, acao: dona.acao };
  }
  const novo: MapaDisputa = { ...teclas[jogador], [acao]: codigo };
  return { ok: true, teclas: jogador === 0 ? [novo, teclas[1]] : [teclas[0], novo] };
}
