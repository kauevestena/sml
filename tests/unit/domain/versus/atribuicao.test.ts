import { describe, expect, it } from 'vitest';
import { Atribuicao, dicasDoLobby } from '../../../../src/domain/versus/atribuicao.ts';

describe('atribuição de dispositivos (spec 009, FR-011, US3)', () => {
  it('começa vazia e não está pronta', () => {
    const a = new Atribuicao();
    expect(a.fonte(0)).toBeNull();
    expect(a.fonte(1)).toBeNull();
    expect(a.pronta()).toBe(false);
    expect(a.modoEntrada()).toBeNull();
  });

  it('dois controles: o primeiro a apertar fica com P1, o segundo com P2; repetir não muda', () => {
    const a = new Atribuicao();
    expect(a.apertarGamepad(3)).toBe(0);
    expect(a.apertarGamepad(3)).toBeNull();
    expect(a.apertarGamepad(1)).toBe(1);
    expect(a.apertarGamepad(2)).toBeNull(); // cheio
    expect(a.fonte(0)).toEqual({ tipo: 'gamepad', indice: 3 });
    expect(a.fonte(1)).toEqual({ tipo: 'gamepad', indice: 1 });
    expect(a.pronta()).toBe(true);
    expect(a.modoEntrada()).toBe('doisControles');
  });

  it('controle + teclado: o teclado assume o jogador que sobrou', () => {
    const a = new Atribuicao();
    a.apertarGamepad(0); // P1
    expect(a.apertarTeclado(0)).toBe(1); // apertou tecla de P1, mas P1 tem controle: fica com P2
    expect(a.fonte(1)).toEqual({ tipo: 'teclado' });
    expect(a.modoEntrada()).toBe('controleETeclado');
  });

  it('teclado primeiro, depois controle: o controle assume o outro jogador', () => {
    const a = new Atribuicao();
    expect(a.apertarTeclado(1)).toBe(1);
    expect(a.apertarGamepad(0)).toBe(0);
    expect(a.fonte(0)).toEqual({ tipo: 'gamepad', indice: 0 });
    expect(a.modoEntrada()).toBe('controleETeclado');
  });

  it('só teclado: cada jogador aperta uma tecla do seu conjunto', () => {
    const a = new Atribuicao();
    expect(a.apertarTeclado(0)).toBe(0);
    expect(a.apertarTeclado(0)).toBeNull();
    expect(a.apertarTeclado(1)).toBe(1);
    expect(a.modoEntrada()).toBe('teclado');
    expect(a.pronta()).toBe(true);
  });

  it('o teclado não ocupa os dois lugares com o mesmo conjunto: tecla de P1 quando o teclado já é de P2 e P1 tem controle é ignorada', () => {
    const a = new Atribuicao();
    a.apertarTeclado(1);
    a.apertarGamepad(0);
    expect(a.apertarTeclado(0)).toBeNull();
    expect(a.fonte(0)).toEqual({ tipo: 'gamepad', indice: 0 });
  });

  it('trocar inverte os jogadores antes da largada', () => {
    const a = new Atribuicao();
    a.apertarGamepad(2);
    a.apertarTeclado(1);
    a.trocar();
    expect(a.fonte(0)).toEqual({ tipo: 'teclado' });
    expect(a.fonte(1)).toEqual({ tipo: 'gamepad', indice: 2 });
    expect(a.jogadorDoGamepad(2)).toBe(1);
  });

  it('liberar esvazia o lugar para outro dispositivo', () => {
    const a = new Atribuicao();
    a.apertarGamepad(0);
    a.apertarGamepad(1);
    a.liberar(0);
    expect(a.pronta()).toBe(false);
    expect(a.apertarGamepad(5)).toBe(0);
    expect(a.fonte(0)).toEqual({ tipo: 'gamepad', indice: 5 });
  });

  it('desconectar um controle esvazia o lugar, marca a reatribuição e tira a prontidão (FR-011)', () => {
    const a = new Atribuicao();
    a.apertarGamepad(0);
    a.apertarGamepad(1);
    expect(a.desconectarGamepad(1)).toBe(1);
    expect(a.desconectarGamepad(7)).toBeNull();
    expect(a.fonte(1)).toBeNull();
    expect(a.pronta()).toBe(false);
    expect(a.aguardandoReatribuicao()).toEqual([1]);
    expect(a.apertarGamepad(4)).toBe(1); // reconectou com outro índice
    expect(a.pronta()).toBe(true);
    expect(a.aguardandoReatribuicao()).toEqual([]);
  });

  it('o controle de um jogador não é adotado também pelo outro', () => {
    const a = new Atribuicao();
    a.apertarGamepad(0);
    expect(a.apertarGamepad(0)).toBeNull();
    expect(a.fonte(1)).toBeNull();
  });
});

describe('dicas do lobby (US3.5)', () => {
  it('sem controle: recomenda ao menos um e avisa do teclado', () => {
    const a = new Atribuicao();
    expect(dicasDoLobby(0, a)).toEqual({ recomendarControle: true, avisoTeclado: true });
  });

  it('com controle conectado: sem recomendação; aviso de teclado só se os dois forem de teclado', () => {
    const a = new Atribuicao();
    expect(dicasDoLobby(1, a)).toEqual({ recomendarControle: false, avisoTeclado: false });
    a.apertarTeclado(0);
    a.apertarTeclado(1);
    expect(dicasDoLobby(1, a)).toEqual({ recomendarControle: false, avisoTeclado: true });
  });
});
