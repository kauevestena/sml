import { describe, expect, it } from 'vitest';
import {
  avancarFrente,
  criarFrente,
  emGraca,
  pontoProtegido,
  restanteGracaS,
  verificarDerrota,
  xInicialFrente,
} from '../../../../src/domain/modos/colapso.ts';

describe('frente de colapso (FR-003, US2.1)', () => {
  it('fica parada durante o tempo de graça e depois avança à velocidade constante', () => {
    const f = criarFrente(0, { gracaS: 8, velocidadeMS: 2 });
    expect(emGraca(f)).toBe(true);
    expect(restanteGracaS(f)).toBe(8);
    avancarFrente(f, 5);
    expect(f.x).toBe(0);
    expect(restanteGracaS(f)).toBeCloseTo(3);
    avancarFrente(f, 3);
    expect(emGraca(f)).toBe(false);
    expect(f.x).toBeCloseTo(0);
    avancarFrente(f, 2.5);
    expect(f.x).toBeCloseTo(5);
    expect(restanteGracaS(f)).toBe(0);
  });

  it('o passo que atravessa o fim da graça só conta a parte de depois', () => {
    const f = criarFrente(10, { gracaS: 1, velocidadeMS: 4 });
    avancarFrente(f, 1.5);
    expect(f.x).toBeCloseTo(12);
  });

  it('em passos de 1/60 s chega aonde a conta contínua diz', () => {
    const f = criarFrente(0, { gracaS: 4, velocidadeMS: 3.5 });
    for (let i = 0; i < 600; i++) avancarFrente(f, 1 / 60);
    expect(f.x).toBeCloseTo(3.5 * 6, 6);
  });

  it('parte do xMin da fase ou atrás do checkpoint, nunca antes de xMin', () => {
    expect(xInicialFrente(0, null, 5)).toBe(0);
    expect(xInicialFrente(0, 150, 5)).toBe(145);
    expect(xInicialFrente(10, 12, 5)).toBe(10);
  });
});

describe('ponto protegido (research §5)', () => {
  const xs = { xReAtual: 40, xReLance: 20 };
  it('é a ré atual enquanto nenhum lance está em leitura', () => {
    for (const e of ['livre', 'prisma', 'mirando', 'voando', 'retornando'] as const)
      expect(pontoProtegido(e, xs)).toBe(40);
  });
  it('é a ré do lance enquanto ela ainda não foi lida (ou a estação mede)', () => {
    for (const e of ['indo', 'lendoRe', 'medindo'] as const) expect(pontoProtegido(e, xs)).toBe(20);
  });
  it('passa ao novo PM depois da leitura de ré; não há ponto no fim', () => {
    expect(pontoProtegido('lendoVante', xs)).toBe(40);
    expect(pontoProtegido('devolvendo', xs)).toBe(40);
    expect(pontoProtegido('fim', xs)).toBeNull();
  });
  it('sem lance em leitura, cai na ré atual', () => {
    expect(pontoProtegido('lendoRe', { xReAtual: 40, xReLance: null })).toBe(40);
  });
});

describe('derrota pelo colapso (FR-004, US2.2)', () => {
  it('a frente que alcança a mira protegida derrota antes de alcançar Romário', () => {
    expect(verificarDerrota({ xFrente: 20, xProtegido: 20, xRomario: 60 })).toBe('colapso');
    expect(verificarDerrota({ xFrente: 19.9, xProtegido: 20, xRomario: 60 })).toBeNull();
  });
  it('a frente que alcança Romário derrota', () => {
    expect(verificarDerrota({ xFrente: 30, xProtegido: null, xRomario: 30 })).toBe('alcancado');
    expect(verificarDerrota({ xFrente: 30, xProtegido: 10, xRomario: 25 })).toBe('colapso');
  });
  it('sem frente (Treinamento), nunca', () => {
    expect(verificarDerrota({ xFrente: null, xProtegido: 0, xRomario: 0 })).toBeNull();
  });
});
