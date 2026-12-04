import { describe, expect, it } from 'vitest';
import arquivoModos from '../../../../public/data/modos.json' with { type: 'json' };
import { carregarParametrosModos, DIFICULDADES } from '../../../../src/domain/modos/modos.ts';
import { regrasDaDisputa } from '../../../../src/domain/versus/regras.ts';

const modos = carregarParametrosModos(arquivoModos);

describe('regras da partida na disputa (spec 009, FR-007, FR-008)', () => {
  it('nunca há vidas, e a queda leva ao último ponto seguro (com penalidade), não à derrota', () => {
    for (const modo of ['velocidade', 'precisao', 'pontos'] as const)
      for (const dif of DIFICULDADES) {
        const r = regrasDaDisputa(modo, dif, modos);
        expect(r.vidas, `${modo} ${dif}`).toBe(false);
        expect(r.quedaDerrota, `${modo} ${dif}`).toBe(false);
      }
  });

  it('Precisão não tem colapso nem inimigos em nenhuma dificuldade', () => {
    for (const dif of DIFICULDADES) {
      const r = regrasDaDisputa('precisao', dif, modos);
      expect(r.colapso).toBeNull();
      expect(r.inimigos).toBe(false);
    }
  });

  it('Velocidade e Pontos seguem o colapso e os inimigos da dificuldade (spec 004)', () => {
    for (const modo of ['velocidade', 'pontos'] as const)
      for (const dif of DIFICULDADES) {
        const r = regrasDaDisputa(modo, dif, modos);
        const d = modos.dificuldades[dif];
        expect(r.colapso).toEqual({ gracaS: d.gracaS, velocidadeMS: d.velocidadeMS });
        expect(r.inimigos).toBe(d.inimigos);
      }
    expect(regrasDaDisputa('velocidade', 'dificil', modos).inimigos).toBe(true);
    expect(regrasDaDisputa('velocidade', 'facil', modos).inimigos).toBe(false);
  });
});
