/**
 * Layout da tela dividida (spec 009, FR-003): cada pista mantém a vista lógica de 384×216 (mesma escala do
 * jogo solo, sem vantagem de zoom); a tela do jogo vira 384×432 (empilhado, padrão) ou 768×216 (lado a lado).
 */
import type { IndicePista } from '../../domain/versus/sessao.ts';
import { ALTURA_PISTA, LARGURA_PISTA } from './tipos.ts';

export const LAYOUTS = ['empilhado', 'ladoALado'] as const;
export type Layout = (typeof LAYOUTS)[number];

export function tamanhoDaTela(layout: Layout): { readonly largura: number; readonly altura: number } {
  return layout === 'empilhado'
    ? { largura: LARGURA_PISTA, altura: ALTURA_PISTA * 2 }
    : { largura: LARGURA_PISTA * 2, altura: ALTURA_PISTA };
}

export function origemDaPista(layout: Layout, i: IndicePista): { readonly x: number; readonly y: number } {
  return layout === 'empilhado' ? { x: 0, y: i * ALTURA_PISTA } : { x: i * LARGURA_PISTA, y: 0 };
}

export function caixaDaPista(layout: Layout, i: IndicePista) {
  const o = origemDaPista(layout, i);
  return { left: o.x, top: o.y, width: LARGURA_PISTA, height: ALTURA_PISTA };
}

export const alternarLayout = (l: Layout): Layout => (l === 'empilhado' ? 'ladoALado' : 'empilhado');

/** Escala inteira quando cabe ao menos 2×; abaixo disso, ajuste fracionário (como `ajustarEscala` do jogo). */
export function escalaDaTela(larguraJanela: number, alturaJanela: number, layout: Layout): number {
  const t = tamanhoDaTela(layout);
  const razao = Math.min(larguraJanela / t.largura, alturaJanela / t.altura);
  return razao >= 2 ? Math.floor(razao) : Math.max(razao, 0.5);
}

/** Pan dos efeitos sonoros de cada pista (FR-015): P1 à esquerda, P2 à direita, em qualquer layout. */
export const PAN_PISTA = 0.6;
export const panDaPista = (i: IndicePista): number => (i === 0 ? -PAN_PISTA : PAN_PISTA);
