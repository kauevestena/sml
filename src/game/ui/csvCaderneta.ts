/**
 * Exportação da caderneta em CSV (spec 002 SC-006): BOM para acentos no Excel; separador e decimal conforme o idioma.
 */
import {
  colunasCaderneta,
  FORMATO_EN,
  FORMATO_PT,
  paraCsv,
  type LinhaCaderneta,
} from '../../domain/nivelamento/caderneta.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';

export function baixarCsvCaderneta(linhas: readonly LinhaCaderneta[], nomeArquivo: string): void {
  const pt = idiomaAtual() === 'pt-BR';
  const csv = paraCsv(linhas, colunasCaderneta(linhas), pt ? FORMATO_PT : FORMATO_EN, {
    cabecalho: (c) => t(`caderneta.col.${c}`),
    alerta: (a) => t(`alerta.${a}`),
    tipo: (tipo) => t(`tipo.${tipo}`),
  });
  const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
