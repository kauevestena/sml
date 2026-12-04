import { describe, expect, it } from 'vitest';
import { Passada, PX_POR_POSE_ANDAR } from '../../../src/game/render/passada.ts';

describe('Passada (ciclo de andar pela distância)', () => {
  it('arranca já com o passo e troca de pose a cada PX_POR_POSE_ANDAR px', () => {
    const p = new Passada();
    p.avancar('parado', 0);
    expect(p.quadroAndar).toBe('andar2');
    p.avancar('andando', PX_POR_POSE_ANDAR);
    expect(p.quadroAndar).toBe('andar1');
    p.avancar('andando', PX_POR_POSE_ANDAR);
    expect(p.quadroAndar).toBe('andar3');
  });

  it('devagar, as pernas mudam mais devagar que na velocidade máxima', () => {
    const trocas = (v: number) => {
      const p = new Passada();
      p.avancar('parado', 0);
      let n = 0;
      let antes = p.quadroAndar;
      for (let i = 0; i < 60; i++) {
        p.avancar('andando', v);
        if (p.quadroAndar !== antes) n++;
        antes = p.quadroAndar;
      }
      return n;
    };
    expect(trocas(0.5)).toBeLessThan(trocas(1.25));
    expect(trocas(1.25)).toBeLessThan(trocas(2.25));
  });

  it('não avança no ar nem derrapando', () => {
    const p = new Passada();
    p.avancar('parado', 0);
    const q = p.quadroAndar;
    p.avancar('subindo', 30);
    p.avancar('derrapando', 30);
    expect(p.quadroAndar).toBe(q);
  });
});
