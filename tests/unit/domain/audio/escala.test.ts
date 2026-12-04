import { describe, expect, it } from 'vitest';
import { hzDeMidi, notaNaEscala } from '../../../../src/domain/audio/escala.ts';

describe('escala (spec 008, FR-014)', () => {
  it('converte MIDI em Hz (A4 = 440)', () => {
    expect(hzDeMidi(69)).toBeCloseTo(440, 6);
    expect(hzDeMidi(57)).toBeCloseTo(220, 6);
    expect(hzDeMidi(60)).toBeCloseTo(261.6256, 3);
  });

  it('terça diatônica abaixo em Ré maior: terças maiores e menores conforme a escala', () => {
    // Ré maior: D E F# G A B C#. Dois graus abaixo da nota dada, dentro da escala.
    expect(notaNaEscala(78, 62, 'maior', -2)).toBe(74); // F#5 → D5
    expect(notaNaEscala(79, 62, 'maior', -2)).toBe(76); // G5 → E5
    expect(notaNaEscala(81, 62, 'maior', -2)).toBe(78); // A5 → F#5
    expect(notaNaEscala(83, 62, 'maior', -2)).toBe(79); // B5 → G5
    expect(notaNaEscala(86, 62, 'maior', -2)).toBe(83); // D6 → B5 (terça menor)
    expect(notaNaEscala(85, 62, 'maior', -2)).toBe(81); // C#6 → A5
  });

  it('sexta abaixo e passos para cima', () => {
    expect(notaNaEscala(74, 62, 'maior', -5)).toBe(66); // D5 → F#4 (sexta abaixo)
    expect(notaNaEscala(74, 62, 'maior', 2)).toBe(78); // D5 → F#5
  });

  it('nota fora da escala é aproximada para o grau abaixo', () => {
    // D#5 (75) não está em Ré maior; trata como D5 (74) antes do deslocamento.
    expect(notaNaEscala(75, 62, 'maior', -2)).toBe(71);
  });

  it('escala menor natural', () => {
    // Mi menor (tônica 64): E F# G A B C D. Terça abaixo de G5 (79) é E5 (76).
    expect(notaNaEscala(79, 64, 'menor', -2)).toBe(76);
    expect(notaNaEscala(76, 64, 'menor', 2)).toBe(79);
  });
});
