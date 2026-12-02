/**
 * Tabela da caderneta de campo (spec 002 FR-012), usada na tela de resultado e na pausa (caderneta parcial).
 */
import { COLUNAS_CADERNETA, type LinhaCaderneta } from '../../domain/nivelamento/caderneta.ts';
import { t } from '../../i18n/i18n.ts';
import { fmt } from '../nivelamento/ControleLevantamento.ts';
import { el } from './overlay.ts';

export function tabelaCaderneta(linhas: readonly LinhaCaderneta[]): HTMLElement {
  if (linhas.length === 0) return el('p', 'caderneta-vazia', t('caderneta.vazia'));
  const caixa = el('div', 'caderneta');
  const tabela = el('table', 'caderneta-tabela');
  const cabeca = el('tr');
  for (const c of COLUNAS_CADERNETA) cabeca.appendChild(el('th', '', t(`caderneta.col.${c}`)));
  tabela.appendChild(el('thead')).appendChild(cabeca);
  const corpo = el('tbody');
  for (const l of linhas) {
    const tr = el('tr', l.alertas.length ? 'com-alerta' : '');
    const valores = [
      l.ponto,
      fmt(l.distReM, 2),
      fmt(l.fsRe, 3),
      fmt(l.fmRe, 3),
      fmt(l.fiRe, 3),
      fmt(l.fsV, 3),
      fmt(l.fmV, 3),
      fmt(l.fiV, 3),
      fmt(l.distVM, 2),
      fmt(l.desnivelM, 3, true),
      fmt(l.cotaM, 3),
      fmt(l.verifReMm, 1),
      fmt(l.verifVMm, 1),
      l.alertas.map((a) => t(`alerta.${a}`)).join(', '),
    ];
    for (const v of valores) tr.appendChild(el('td', '', v));
    corpo.appendChild(tr);
  }
  tabela.appendChild(corpo);
  caixa.appendChild(tabela);
  return caixa;
}
