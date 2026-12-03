/**
 * Tela "EPIs e bestiário" (spec 005, FR-005, FR-006, FR-009): fichas dos EPIs básicos e complementares, com a
 * função de segurança de cada um, e fichas das criaturas já encontradas (bioma, curiosidade, conservação).
 */
import { TIPOS_CRIATURA } from '../../domain/inimigos/parametros.ts';
import { CHAVE_BESTIARIO, lerBestiario } from '../../domain/progresso/bestiario.ts';
import { t } from '../../i18n/i18n.ts';
import { el } from './overlay.ts';

const BASICOS = ['capacete', 'roupa', 'botina'] as const;
const COMPLEMENTARES = ['perneira', 'luvas', 'repelente'] as const;

function encontradas(): readonly string[] {
  try {
    return lerBestiario(window.localStorage.getItem(CHAVE_BESTIARIO)).encontradas;
  } catch {
    return [];
  }
}

function ficha(titulo: string, linhas: readonly [string, string][]): HTMLElement {
  const caixa = el('div', 'ficha');
  caixa.appendChild(el('h3', 'ficha-titulo', titulo));
  const dl = el('dl', 'ficha-dados');
  for (const [rotulo, texto] of linhas) dl.append(el('dt', '', rotulo), el('dd', '', texto));
  caixa.appendChild(dl);
  return caixa;
}

export function conteudoBestiario(): HTMLElement {
  const raiz = el('div', 'resultado bestiario');
  raiz.appendChild(el('h1', 'menu-titulo', t('bestiario.titulo')));
  const epis = (titulo: string, lista: readonly string[]) => {
    raiz.appendChild(el('h2', 'bestiario-secao', titulo));
    const grade = el('div', 'fichas');
    for (const e of lista) {
      const f = el('div', 'ficha');
      f.append(el('h3', 'ficha-titulo', t(`epi.${e}.nome`)), el('p', 'ficha-texto', t(`epi.${e}.funcao`)));
      grade.appendChild(f);
    }
    raiz.appendChild(grade);
  };
  epis(t('bestiario.basicos'), BASICOS);
  epis(t('bestiario.complementares'), COMPLEMENTARES);
  raiz.appendChild(el('h2', 'bestiario-secao', t('bestiario.criaturas')));
  const vistas = encontradas();
  const grade = el('div', 'fichas');
  for (const tipo of TIPOS_CRIATURA) {
    if (!vistas.includes(tipo)) {
      const f = el('div', 'ficha ficha-oculta');
      f.append(el('h3', 'ficha-titulo', '???'), el('p', 'ficha-texto', t('bestiario.desconhecida')));
      grade.appendChild(f);
      continue;
    }
    grade.appendChild(
      ficha(t(`bestiario.${tipo}.nome`), [
        [t('bestiario.bioma'), t(`bestiario.${tipo}.bioma`)],
        [t('bestiario.curiosidade'), t(`bestiario.${tipo}.curiosidade`)],
        [t('bestiario.conservacao'), t(`bestiario.${tipo}.conservacao`)],
      ]),
    );
  }
  raiz.appendChild(grade);
  return raiz;
}
