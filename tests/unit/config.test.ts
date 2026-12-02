import { describe, expect, it } from 'vitest';
import { MAPA_PADRAO } from '../../src/game/input/mapeamento.ts';
import {
  carregarConfig,
  CHAVE_CONFIG,
  CONFIG_PADRAO,
  salvarConfig,
  type Armazenamento,
} from '../../src/persistencia/config.ts';

class Memoria implements Armazenamento {
  dados = new Map<string, string>();
  getItem(chave: string) {
    return this.dados.get(chave) ?? null;
  }
  setItem(chave: string, valor: string) {
    this.dados.set(chave, valor);
  }
}

describe('configurações persistidas (FR-010)', () => {
  it('sem nada salvo, usa os padrões', () => {
    expect(carregarConfig(new Memoria())).toEqual(CONFIG_PADRAO);
    expect(carregarConfig(null)).toEqual(CONFIG_PADRAO);
  });

  it('salva e restaura idioma e mapeamento', () => {
    const arm = new Memoria();
    const cfg = { ...CONFIG_PADRAO, idioma: 'en' as const, teclado: { ...MAPA_PADRAO, pular: ['KeyK'] } };
    salvarConfig(arm, cfg);
    expect(carregarConfig(arm)).toEqual(cfg);
  });

  it('JSON inválido, versão desconhecida ou mapa inconsistente voltam ao padrão', () => {
    const arm = new Memoria();
    arm.setItem(CHAVE_CONFIG, '{quebrado');
    expect(carregarConfig(arm)).toEqual(CONFIG_PADRAO);
    arm.setItem(CHAVE_CONFIG, JSON.stringify({ versao: 99 }));
    expect(carregarConfig(arm)).toEqual(CONFIG_PADRAO);
    arm.setItem(CHAVE_CONFIG, '42');
    expect(carregarConfig(arm)).toEqual(CONFIG_PADRAO);
    arm.setItem(
      CHAVE_CONFIG,
      JSON.stringify({ ...CONFIG_PADRAO, idioma: 'xx', teclado: { ...MAPA_PADRAO, pular: ['ControlLeft'] } }),
    );
    const c = carregarConfig(arm);
    expect(c.teclado).toEqual(MAPA_PADRAO);
    expect(c.idioma).toBeNull();
  });

  it('limita volumes e ajustes de toque', () => {
    const arm = new Memoria();
    arm.setItem(
      CHAVE_CONFIG,
      JSON.stringify({
        ...CONFIG_PADRAO,
        volumes: { musica: 5, efeitos: 'x' },
        toque: { opacidade: 0, tamanho: 9 },
      }),
    );
    const c = carregarConfig(arm);
    expect(c.volumes).toEqual({ musica: 1, efeitos: CONFIG_PADRAO.volumes.efeitos });
    expect(c.toque).toEqual({ opacidade: 0.2, tamanho: 2 });
  });

  it('falha ao salvar não derruba o jogo', () => {
    const quebrado: Armazenamento = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cheio');
      },
    };
    expect(() => salvarConfig(quebrado, CONFIG_PADRAO)).not.toThrow();
    expect(carregarConfig(quebrado)).toEqual(CONFIG_PADRAO);
  });
});
