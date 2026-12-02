import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/modos.json' with { type: 'json' };
import { carregarParametrosModos } from '../../../../src/domain/modos/modos.ts';
import { perderVida, registrarConclusao } from '../../../../src/domain/progresso/save.ts';
import { carregarSave, CHAVE_SAVE, gravarSave } from '../../../../src/persistencia/saves.ts';

const p = carregarParametrosModos(arquivo);

class Memoria {
  dados = new Map<string, string>();
  getItem(k: string) {
    return this.dados.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.dados.set(k, v);
  }
}

describe('saves no armazenamento (SC-003, SC-004)', () => {
  it('gravar e recarregar (como ao recarregar a página) preserva vidas e recordes', () => {
    const mem = new Memoria();
    let s = carregarSave(mem, 'speedrun', p);
    s = perderVida(s, p).save;
    s = registrarConclusao(s, 'teste-002', 'medio', { tempoS: 61.2, estrelas: 2 }, '2026-12-02').save;
    gravarSave(mem, s);
    expect(carregarSave(mem, 'speedrun', p)).toEqual(s);
  });

  it('cada save em sua chave: ações num não mudam o outro', () => {
    const mem = new Memoria();
    const tr = registrarConclusao(
      carregarSave(mem, 'treinamento', p),
      'teste-001',
      'treinamento',
      {
        tempoS: 30,
        estrelas: 0,
      },
      '2026-12-02',
    ).save;
    gravarSave(mem, tr);
    expect([...mem.dados.keys()]).toEqual([CHAVE_SAVE.treinamento]);
    expect(carregarSave(mem, 'speedrun', p).mapa.concluidas).toEqual([]);
    mem.setItem(CHAVE_SAVE.speedrun, '{corrompido');
    expect(carregarSave(mem, 'treinamento', p)).toEqual(tr);
  });

  it('armazenamento indisponível ou que falha não trava', () => {
    const quebrado = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cheio');
      },
    };
    const s = carregarSave(quebrado, 'speedrun', p);
    expect(s.vidas).toBe(5);
    expect(() => gravarSave(quebrado, s)).not.toThrow();
    expect(carregarSave(null, 'treinamento', p).tipo).toBe('treinamento');
  });
});
