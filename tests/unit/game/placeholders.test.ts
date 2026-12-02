import { describe, expect, it } from 'vitest';
import { ALTURA_QUADRO, LARGURA_QUADRO, QUADROS_ROMARIO } from '../../../src/game/arte/placeholders.ts';

describe('arte provisória de Romário', () => {
  it('todos os quadros têm 16×32 px e o pé na linha 28', () => {
    for (const [nome, linhas] of Object.entries(QUADROS_ROMARIO)) {
      expect(linhas, nome).toHaveLength(ALTURA_QUADRO);
      for (const linha of linhas) expect(linha, nome).toHaveLength(LARGURA_QUADRO);
    }
    expect(QUADROS_ROMARIO.parado![28]).toMatch(/b/);
    expect(QUADROS_ROMARIO.parado![29]).toMatch(/^\.+$/);
  });
});
