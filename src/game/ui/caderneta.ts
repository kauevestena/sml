/**
 * Tabela da caderneta de campo (spec 002 FR-012; spec 003 US3), usada na tela de resultado e na pausa.
 */
import { colunasCaderneta, valorColuna, type LinhaCaderneta } from '../../domain/nivelamento/caderneta.ts';
import { t } from '../../i18n/i18n.ts';
import { fmt } from '../nivelamento/ControleLevantamento.ts';
import { el } from './overlay.ts';

export function tabelaCaderneta(linhas: readonly LinhaCaderneta[]): HTMLElement {
  if (linhas.length === 0) return el('p', 'caderneta-vazia', t('caderneta.vazia'));
  const colunas = colunasCaderneta(linhas);
  const caixa = el('div', 'caderneta');
  const tabela = el('table', 'caderneta-tabela');
  const cabeca = el('tr');
  for (const c of colunas) cabeca.appendChild(el('th', '', t(`caderneta.col.${c}`)));
  tabela.appendChild(el('thead')).appendChild(cabeca);
  const corpo = el('tbody');
  for (const l of linhas) {
    const classes = [l.alertas.length ? 'com-alerta' : '', l.tipo === 'trigonometrico' ? 'trig' : ''].join(
      ' ',
    );
    const tr = el('tr', classes.trim());
    for (const c of colunas) {
      let texto: string;
      if (c === 'alertas') texto = l.alertas.map((a) => t(`alerta.${a}`)).join(', ');
      else if (c === 'tipo') texto = t(`tipo.${l.tipo}`);
      else {
        const v = valorColuna(l, c);
        texto =
          v === null
            ? ''
            : 'texto' in v
              ? v.texto
              : fmt(v.numero, c.startsWith('dist') ? 2 : v.casas, v.sinal);
      }
      tr.appendChild(el('td', '', texto));
    }
    corpo.appendChild(tr);
  }
  tabela.appendChild(corpo);
  caixa.appendChild(tabela);
  return caixa;
}
