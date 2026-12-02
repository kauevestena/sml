/**
 * SC-002 e SC-003: boas práticas (visadas de 60 m, número par de lances, instalando parado) × más práticas
 * (visadas de 8,5 m, número ímpar de lances, instalando correndo), na mesma seção com 1 % de greide.
 */
import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { Levantamento } from '../../../../src/domain/nivelamento/levantamento.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [600, 106],
    ],
  },
]);
const X0 = 10;
const XF = 490;

function simular(semente: number, lanceM: number, vx: number): { ecMm: number; tMm: number; n: number } {
  const l = new Levantamento({
    terreno: { perfil, obstaculos: [], obstrucoes: [] },
    regras,
    rnInicial: { id: 'RN-A', x: X0, cota: perfil.z(X0)! },
    rnFinal: { id: 'RN-B', x: XF, cota: perfil.z(XF)! },
    semente,
    vCorrerPxQ: 2.25,
  });
  let x = X0;
  while (!l.resultado) {
    x = Math.min(XF, x + lanceM);
    const r = l.instalar(x, vx, true);
    if (!r.ok) throw new Error(`instalação inválida em ${x}: ${r.regra}`);
  }
  return { ecMm: l.resultado.ecMm, tMm: l.resultado.tMm, n: l.lances.length };
}

describe('Monte Carlo: boas × más práticas (SC-002, SC-003; US6)', () => {
  const N = 1000;
  const boas = Array.from({ length: N }, (_, i) => simular(1000 + i, 120, 0));
  const mas = Array.from({ length: N }, (_, i) => simular(5000 + i, 17, 2.25));
  const media = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;

  it('boas práticas: |Ec| ≤ 0,5 t em ≥ 95 % das partidas', () => {
    expect(boas[0]!.n % 2).toBe(0);
    const dentro = boas.filter((r) => Math.abs(r.ecMm) <= 0.5 * r.tMm).length / N;
    console.info(
      `SC-002: ${(dentro * 100).toFixed(1)} % com |Ec| ≤ 0,5 t; |Ec| médio ${media(boas.map((r) => Math.abs(r.ecMm))).toFixed(2)} mm`,
    );
    expect(dentro).toBeGreaterThanOrEqual(0.95);
  });

  it('más práticas: |Ec| médio ≥ 2 × o das boas práticas', () => {
    expect(mas[0]!.n % 2).toBe(1);
    const razao = media(mas.map((r) => Math.abs(r.ecMm))) / media(boas.map((r) => Math.abs(r.ecMm)));
    console.info(`SC-003: |Ec| médio más/boas = ${razao.toFixed(2)}`);
    expect(razao).toBeGreaterThanOrEqual(2);
  });
});
