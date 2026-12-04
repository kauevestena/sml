import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import arquivoFisica from '../../../../public/data/fisica.json' with { type: 'json' };
import arquivoModos from '../../../../public/data/modos.json' with { type: 'json' };
import arquivoRegras from '../../../../public/data/regras.json' with { type: 'json' };
import { carregarFase } from '../../../../src/domain/fase/carregarFase.ts';
import { carregarParametrosModos, DIFICULDADES } from '../../../../src/domain/modos/modos.ts';
import { carregarRegras, resolverRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { tempoReferenciaS } from '../../../../src/domain/versus/referencia.ts';
import { FASES_CAMPANHA } from '../../../../src/game/fases.ts';

const modos = carregarParametrosModos(arquivoModos);
const regrasBase = carregarRegras(arquivoRegras);
const vCorrer = (arquivoFisica.correrVelMax * 60) / 16;

describe('t_ref por fase e dificuldade (spec 009, FR-006, FR-016)', () => {
  it('toda fase da campanha tem t_ref finito e positivo nas três dificuldades', () => {
    for (const id of FASES_CAMPANHA) {
      const fase = carregarFase(JSON.parse(readFileSync(`public/data/fases/${id}.json`, 'utf8')));
      const regras = resolverRegras(regrasBase, fase.def.regras);
      for (const dif of DIFICULDADES) {
        const t = tempoReferenciaS(fase, regras, dif, modos, vCorrer);
        expect(Number.isFinite(t) && t > 0, `${id} ${dif}`).toBe(true);
        expect(t, `${id} ${dif}`).toBeLessThan(1200);
      }
    }
  }, 60_000);
});
