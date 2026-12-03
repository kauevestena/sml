import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/modos.json' with { type: 'json' };
import { carregarParametrosModos } from '../../../../src/domain/modos/modos.ts';
import { exportarSave, importarSave } from '../../../../src/domain/progresso/exportar.ts';
import {
  marcarArestasVistas,
  moverNoMapa,
  normalizarSave,
  perderVida,
  registrarConclusao,
  saveNovo,
} from '../../../../src/domain/progresso/save.ts';

const p = carregarParametrosModos(arquivo);

describe('exportar e importar o save (spec 006, FR-005, SC-002)', () => {
  const cheio = () => {
    let s = saveNovo('speedrun', p);
    s = registrarConclusao(
      s,
      'teste-004',
      'medio',
      { tempoS: 90, estrelas: 2 },
      '2026-12-03',
      'alternativa',
    ).save;
    s = moverNoMapa(s, '1-B');
    s = marcarArestasVistas(s, ['base>1-1', '1-4>1-B']);
    return perderVida(s, p).save;
  };

  it('ida e volta restaura 100 % do estado', () => {
    const s = cheio();
    const r = importarSave(exportarSave(s, '2026-12-03'), 'speedrun', p);
    expect(r).toEqual({ ok: true, save: s });
  });

  it('não importa no save do outro modo, nem arquivo de outro jogo ou inválido', () => {
    const texto = exportarSave(cheio(), '2026-12-03');
    expect(importarSave(texto, 'treinamento', p)).toEqual({
      ok: false,
      motivo: 'outroSave',
      tipo: 'speedrun',
    });
    expect(importarSave('{"app":"outro"}', 'speedrun', p)).toEqual({ ok: false, motivo: 'outroJogo' });
    expect(importarSave('não é json', 'speedrun', p)).toEqual({ ok: false, motivo: 'invalido' });
  });
});

describe('save com mapa (spec 006)', () => {
  it('a conclusão grava a saída; não muda a posição no mapa', () => {
    let s = moverNoMapa(saveNovo('treinamento', p), '1-4');
    s = registrarConclusao(
      s,
      'teste-004',
      'treinamento',
      { tempoS: 1, estrelas: 1 },
      '2026-12-03',
      'alternativa',
    ).save;
    s = registrarConclusao(s, 'teste-004', 'treinamento', { tempoS: 1, estrelas: 1 }, '2026-12-03').save;
    expect(s.mapa).toMatchObject({
      posicao: '1-4',
      concluidas: ['teste-004'],
      saidas: ['teste-004:alternativa', 'teste-004:final'],
    });
  });

  it('save antigo (004) sem saídas: cada fase concluída conta como saída final', () => {
    const antigo = {
      ...saveNovo('treinamento', p),
      mapa: { posicao: 'teste-002', concluidas: ['teste-002'] },
    };
    expect(normalizarSave(antigo, 'treinamento', p).mapa).toEqual({
      posicao: 'teste-002',
      concluidas: ['teste-002'],
      saidas: ['teste-002:final'],
      arestasVistas: [],
    });
  });
});
