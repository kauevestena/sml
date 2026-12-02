import { describe, expect, it } from 'vitest';
import { ControladorEntrada } from '../../../src/game/input/acoes.ts';
import { acaoDaTecla, MAPA_PADRAO, problemasDoMapa, remapear } from '../../../src/game/input/mapeamento.ts';

describe('mapeamento de teclado (FR-009)', () => {
  it('o mapa padrão é válido e não usa Ctrl/Meta/Alt', () => {
    expect(problemasDoMapa(MAPA_PADRAO)).toEqual([]);
    expect(
      Object.values(MAPA_PADRAO)
        .flat()
        .some((t) => /Control|Meta|Alt/.test(t)),
    ).toBe(false);
  });

  it('encontra a ação de uma tecla', () => {
    expect(acaoDaTecla(MAPA_PADRAO, 'Space')).toBe('pular');
    expect(acaoDaTecla(MAPA_PADRAO, 'KeyQ')).toBeUndefined();
  });

  it('remapeia, recusa modificadores e conflitos', () => {
    const r = remapear(MAPA_PADRAO, 'pular', 'KeyK');
    expect(r.ok && r.mapa.pular).toEqual(['KeyK']);
    expect(remapear(MAPA_PADRAO, 'pular', 'ControlLeft')).toEqual({ ok: false, motivo: 'modificador' });
    expect(remapear(MAPA_PADRAO, 'pular', 'AltRight')).toEqual({ ok: false, motivo: 'modificador' });
    expect(remapear(MAPA_PADRAO, 'pular', 'KeyX')).toEqual({
      ok: false,
      motivo: 'conflito',
      acaoConflitante: 'correr',
    });
    expect(remapear(MAPA_PADRAO, 'pular', 'Space').ok).toBe(true);
  });

  it('aponta problemas em mapas inválidos', () => {
    expect(problemasDoMapa(null)).not.toEqual([]);
    expect(problemasDoMapa({ ...MAPA_PADRAO, pular: [] })).not.toEqual([]);
    expect(problemasDoMapa({ ...MAPA_PADRAO, pular: ['MetaLeft'] })).not.toEqual([]);
    expect(problemasDoMapa({ ...MAPA_PADRAO, pular: ['KeyX'] })).not.toEqual([]);
  });
});

describe('ControladorEntrada', () => {
  it('combina origens e só registra aperto na borda', () => {
    const c = new ControladorEntrada();
    c.definir('teclado', 'pular', true);
    c.definir('gamepad', 'pular', true);
    expect(c.consumirApertos()).toEqual(new Set(['pular']));
    expect(c.consumirApertos().size).toBe(0);
    c.definir('teclado', 'pular', false);
    expect(c.ativa('pular')).toBe(true);
    c.definir('gamepad', 'pular', false);
    expect(c.ativa('pular')).toBe(false);
  });

  it('não perde apertos curtos entre passos', () => {
    const c = new ControladorEntrada();
    c.definir('toque', 'pular', true);
    c.definir('toque', 'pular', false);
    const apertos = c.consumirApertos();
    expect(c.paraFisica(apertos)).toMatchObject({ pular: false, pularPressionado: true });
  });

  it('converte para a entrada da física', () => {
    const c = new ControladorEntrada();
    c.definir('teclado', 'direita', true);
    c.definir('teclado', 'correr', true);
    expect(c.paraFisica(new Set())).toEqual({
      mover: 1,
      baixo: false,
      pular: false,
      pularPressionado: false,
      correr: true,
    });
    c.definir('teclado', 'esquerda', true);
    expect(c.paraFisica(new Set()).mover).toBe(0);
    c.definir('teclado', 'direita', false);
    expect(c.paraFisica(new Set()).mover).toBe(-1);
  });

  it('notifica ouvintes e libera origens', () => {
    const c = new ControladorEntrada();
    const vistos: string[] = [];
    const sair = c.aoApertar((acao, origem) => vistos.push(`${origem}:${acao}`));
    c.definir('gamepad', 'pausa', true);
    sair();
    c.definir('teclado', 'pular', true);
    expect(vistos).toEqual(['gamepad:pausa']);
    c.liberar('teclado');
    expect(c.ativa('pular')).toBe(false);
    c.liberar();
    expect(c.ativa('pausa')).toBe(false);
    c.definir('teclado', 'pular', true);
    c.descartarApertos();
    expect(c.consumirApertos().size).toBe(0);
  });
});

describe('gamepad standard → ações', () => {
  it('mapeia botões e eixos com zona morta', async () => {
    const { acoesDoGamepad } = await import('../../../src/game/input/gamepad.ts');
    const botoes = Array.from({ length: 16 }, () => ({ pressed: false }));
    botoes[0] = { pressed: true };
    botoes[9] = { pressed: true };
    expect(acoesDoGamepad(botoes, [0.2, -0.9])).toEqual(new Set(['pular', 'pausa', 'cima']));
    expect(acoesDoGamepad([], [-0.8, 0.8])).toEqual(new Set(['esquerda', 'baixo']));
    expect(acoesDoGamepad([], [0.9])).toEqual(new Set(['direita']));
  });
});
