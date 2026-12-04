/**
 * Conteúdo da tela de resultado da disputa (spec 009, FR-005, FR-006, FR-008): vencedor e motivo, comparação lado a
 * lado (tempo, erro de fechamento, tolerância, estrelas, qualidade e pontos) e o placar da sessão.
 */
import type { ResultadoDisputa } from '../../domain/versus/decisao.ts';
import type { ResumoPlacar } from '../../domain/versus/placar.ts';
import { t } from '../../i18n/i18n.ts';
import { fmt } from '../nivelamento/ControleLevantamento.ts';
import { el } from '../ui/overlay.ts';
import { estrelasTexto, formatarTempo } from '../ui/tempo.ts';

export interface PistaResultado {
  /** "Jogador 1 (Romário)". */
  readonly nome: string;
  readonly concluiu: boolean;
  /** Relógio até fechar mais as penalidades (s). */
  readonly tempoS: number;
  readonly penalidades: number;
  readonly ecMm: number | null;
  readonly toleranciaMm: number | null;
  readonly estrelas: 0 | 1 | 2 | 3 | null;
}

const VAZIO = '—';

export function tituloDoResultado(r: ResultadoDisputa, nomes: readonly [string, string]): string {
  if (r.vencedor === 'P1') return t('disputa.resultado.vence', { jogador: nomes[0] });
  if (r.vencedor === 'P2') return t('disputa.resultado.vence', { jogador: nomes[1] });
  return t(r.vencedor === 'empate' ? 'disputa.resultado.empate' : 'disputa.resultado.semVencedor');
}

export function conteudoResultado(
  r: ResultadoDisputa,
  pistas: readonly [PistaResultado, PistaResultado],
  placar: ResumoPlacar,
): HTMLElement {
  const caixa = el('div', 'resultado resultado-disputa');
  caixa.append(
    el('h1', 'menu-titulo', t('disputa.resultado.titulo')),
    el(
      'p',
      `resultado-situacao disputa-vencedor vence-${r.vencedor}`,
      tituloDoResultado(r, [pistas[0].nome, pistas[1].nome]),
    ),
    el('p', 'resultado-nota', t(`disputa.motivo.${r.motivo}`)),
  );
  if (r.avisoRapidoMasFora)
    caixa.appendChild(el('p', 'resultado-nota alerta', t('disputa.resultado.rapidoMasFora')));

  const tabela = el('table', 'disputa-tabela');
  const cabeca = el('tr');
  cabeca.appendChild(el('th'));
  pistas.forEach((p, i) => {
    const venceu = r.vencedor === (i === 0 ? 'P1' : 'P2');
    // O vencedor leva também uma marca em texto (a leitura nunca depende só de cor).
    cabeca.appendChild(el('th', venceu ? 'vencedor' : '', venceu ? `★ ${p.nome}` : p.nome));
  });
  tabela.appendChild(el('thead')).appendChild(cabeca);
  const corpo = el('tbody');
  const linha = (rotulo: string, valor: (i: 0 | 1) => string) => {
    const tr = el('tr');
    tr.appendChild(el('th', 'linha-rotulo', rotulo));
    for (const i of [0, 1] as const) {
      const venceu = r.vencedor === (i === 0 ? 'P1' : 'P2');
      tr.appendChild(el('td', venceu ? 'vencedor' : '', valor(i)));
    }
    corpo.appendChild(tr);
  };
  const quando = <T>(i: 0 | 1, f: () => T, fora: T): T => (pistas[i].concluiu ? f() : fora);
  linha(t('disputa.resultado.tempo'), (i) =>
    pistas[i].concluiu ? formatarTempo(pistas[i].tempoS) : t('disputa.resultado.naoConcluiu'),
  );
  linha(t('disputa.resultado.penalidades'), (i) => String(pistas[i].penalidades));
  linha(t('disputa.resultado.ec'), (i) =>
    quando(i, () => t('disputa.resultado.mm', { valor: fmt(pistas[i].ecMm ?? 0, 1, true) }), VAZIO),
  );
  linha(t('disputa.resultado.tolerancia'), (i) =>
    quando(i, () => t('disputa.resultado.mm', { valor: fmt(pistas[i].toleranciaMm ?? 0, 1) }), VAZIO),
  );
  linha(t('disputa.resultado.estrelas'), (i) =>
    quando(i, () => estrelasTexto(pistas[i].estrelas ?? 0), VAZIO),
  );
  linha(t('disputa.resultado.qualidade'), (i) => quando(i, () => fmt(r.qualidade[i], 1), VAZIO));
  if (r.pontos) {
    const pontos = r.pontos;
    linha(t('disputa.resultado.pontos'), (i) => quando(i, () => fmt(pontos[i], 0), VAZIO));
  }
  tabela.appendChild(corpo);
  caixa.appendChild(tabela);
  caixa.appendChild(
    el(
      'p',
      'resultado-nota disputa-placar',
      t('disputa.placar', { p1: placar.p1, p2: placar.p2, e: placar.empates + placar.semVencedor }),
    ),
  );
  return caixa;
}
