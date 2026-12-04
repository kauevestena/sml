import { describe, expect, it } from 'vitest';
import { ControladorEntrada } from '../../../src/game/input/acoes.ts';
import { acoesDoGamepad, primeiroGamepadComBotao } from '../../../src/game/input/gamepad.ts';
import {
  ACOES_DISPUTA,
  acaoDisputaDaTecla,
  acoesDeEntradaDaDisputa,
  problemasDasTeclas,
  remapearDisputa,
  TECLAS_PADRAO_DISPUTA,
} from '../../../src/game/input/mapeamentoDisputa.ts';

describe('teclas da disputa (spec 009, FR-011, US3)', () => {
  it('padrões da spec: P1 A/D/W/S/F/G/R e P2 ←/→/↑/↓/./,//; válidos e sem Ctrl/Cmd/Alt', () => {
    const [p1, p2] = TECLAS_PADRAO_DISPUTA;
    expect(p1).toEqual({
      esquerda: 'KeyA',
      direita: 'KeyD',
      pular: 'KeyW',
      baixo: 'KeyS',
      correr: 'KeyF',
      instalar: 'KeyG',
      item: 'KeyR',
    });
    expect(p2).toEqual({
      esquerda: 'ArrowLeft',
      direita: 'ArrowRight',
      pular: 'ArrowUp',
      baixo: 'ArrowDown',
      correr: 'Period',
      instalar: 'Comma',
      item: 'Slash',
    });
    expect(problemasDasTeclas(TECLAS_PADRAO_DISPUTA)).toEqual([]);
    expect([...Object.values(p1), ...Object.values(p2)].some((t) => /^(Control|Meta|Alt|OS)/.test(t))).toBe(
      false,
    );
    expect(ACOES_DISPUTA).toHaveLength(7);
  });

  it('encontra jogador e ação da tecla', () => {
    expect(acaoDisputaDaTecla(TECLAS_PADRAO_DISPUTA, 'KeyD')).toEqual({ jogador: 0, acao: 'direita' });
    expect(acaoDisputaDaTecla(TECLAS_PADRAO_DISPUTA, 'Slash')).toEqual({ jogador: 1, acao: 'item' });
    expect(acaoDisputaDaTecla(TECLAS_PADRAO_DISPUTA, 'KeyQ')).toBeUndefined();
  });

  it('remapeia só o jogador pedido, sem mexer no outro', () => {
    const r = remapearDisputa(TECLAS_PADRAO_DISPUTA, 1, 'pular', 'KeyK');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.teclas[1].pular).toBe('KeyK');
    expect(r.teclas[0]).toEqual(TECLAS_PADRAO_DISPUTA[0]);
    expect(problemasDasTeclas(r.teclas)).toEqual([]);
  });

  it('impede conflito dentro do conjunto e entre os dois conjuntos', () => {
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'pular', 'KeyA')).toEqual({
      ok: false,
      motivo: 'conflito',
      jogador: 0,
      acao: 'esquerda',
    });
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 1, 'pular', 'KeyW')).toEqual({
      ok: false,
      motivo: 'conflito',
      jogador: 0,
      acao: 'pular',
    });
    // a mesma tecla na mesma ação não conflita
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'pular', 'KeyW').ok).toBe(true);
  });

  it('recusa modificadores e as teclas reservadas à pausa', () => {
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'item', 'ControlLeft')).toEqual({
      ok: false,
      motivo: 'modificador',
    });
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'item', 'MetaRight').ok).toBe(false);
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'item', 'AltLeft').ok).toBe(false);
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'item', 'Escape')).toEqual({
      ok: false,
      motivo: 'reservada',
    });
    expect(remapearDisputa(TECLAS_PADRAO_DISPUTA, 0, 'item', 'Enter')).toEqual({
      ok: false,
      motivo: 'reservada',
    });
  });

  it('aponta problemas em conjuntos inválidos', () => {
    expect(problemasDasTeclas(null)).not.toEqual([]);
    expect(problemasDasTeclas([TECLAS_PADRAO_DISPUTA[0]])).not.toEqual([]);
    const igual = [TECLAS_PADRAO_DISPUTA[0], TECLAS_PADRAO_DISPUTA[0]];
    expect(problemasDasTeclas(igual)).not.toEqual([]);
    const mod = [{ ...TECLAS_PADRAO_DISPUTA[0], item: 'AltRight' }, TECLAS_PADRAO_DISPUTA[1]];
    expect(problemasDasTeclas(mod)).not.toEqual([]);
    const falta = [{ ...TECLAS_PADRAO_DISPUTA[0], item: undefined }, TECLAS_PADRAO_DISPUTA[1]];
    expect(problemasDasTeclas(falta)).not.toEqual([]);
  });

  it('traduz a ação da disputa para as ações de entrada (pular também sobe a mira)', () => {
    expect(acoesDeEntradaDaDisputa('pular')).toEqual(['pular', 'cima']);
    expect(acoesDeEntradaDaDisputa('item')).toEqual(['item']);
    expect(acoesDeEntradaDaDisputa('esquerda')).toEqual(['esquerda']);
  });

  it('o controlador aceita a ação "item" e registra o aperto', () => {
    const c = new ControladorEntrada();
    c.definir('teclado', 'item', true);
    expect(c.consumirApertos()).toEqual(new Set(['item']));
    expect(c.ativa('item')).toBe(true);
  });
});

describe('gamepad na disputa', () => {
  it('RB e RT usam o item', () => {
    const botoes = Array.from({ length: 16 }, () => ({ pressed: false }));
    botoes[5] = { pressed: true };
    expect(acoesDoGamepad(botoes, [0, 0])).toEqual(new Set(['item']));
    botoes[5] = { pressed: false };
    botoes[7] = { pressed: true };
    expect(acoesDoGamepad(botoes, [0, 0])).toEqual(new Set(['item']));
  });

  it('acha o primeiro controle com botão apertado, ignorando os já atribuídos e entradas nulas', () => {
    const livre = { index: 0, buttons: [{ pressed: false }] };
    const a = { index: 1, buttons: [{ pressed: true }] };
    const b = { index: 2, buttons: [{ pressed: true }] };
    expect(primeiroGamepadComBotao([null, a, b], new Set())).toBe(1);
    expect(primeiroGamepadComBotao([null, a, b], new Set([1]))).toBe(2);
    expect(primeiroGamepadComBotao([livre, null], new Set())).toBeNull();
    expect(primeiroGamepadComBotao([], new Set())).toBeNull();
  });
});
