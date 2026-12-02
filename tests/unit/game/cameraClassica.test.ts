import { describe, expect, it } from 'vitest';
import { CameraClassica } from '../../../src/game/camera/cameraClassica.ts';

const cfg = { larguraTela: 384, alturaTela: 216, larguraMundo: 4000, alturaMundo: 800 };

describe('CameraClassica (FR-008)', () => {
  it('mostra mais espaço à frente na direção do movimento', () => {
    const cam = new CameraClassica(cfg);
    const alvo = { x: 1000, y: 500, direcao: 1 as const, movendo: true, noChao: true };
    cam.centralizar(alvo);
    for (let i = 0; i < 120; i++) cam.atualizar(alvo);
    const frenteDireita = 1000 - cam.scrollX;
    for (let i = 0; i < 120; i++) cam.atualizar({ ...alvo, direcao: -1 });
    const frenteEsquerda = 1000 - cam.scrollX;
    expect(frenteDireita).toBeLessThan(384 / 2);
    expect(frenteEsquerda).toBeGreaterThan(384 / 2);
  });

  it('não move dentro da zona morta', () => {
    const cam = new CameraClassica(cfg);
    cam.centralizar({ x: 1000, y: 500, direcao: 1, movendo: false, noChao: true });
    const antes = cam.scrollX;
    cam.atualizar({ x: 1005, y: 500, direcao: 1, movendo: false, noChao: true });
    expect(cam.scrollX).toBe(antes);
  });

  it('respeita os limites do mundo', () => {
    const cam = new CameraClassica(cfg);
    cam.centralizar({ x: 10, y: 10, direcao: -1, movendo: false, noChao: true });
    expect(cam.scrollX).toBe(0);
    expect(cam.scrollY).toBe(0);
    cam.centralizar({ x: 3990, y: 790, direcao: 1, movendo: false, noChao: true });
    expect(cam.scrollX).toBe(4000 - 384);
    expect(cam.scrollY).toBe(800 - 216);
  });

  it('no ar, só acompanha na vertical se o personagem sair das margens', () => {
    const cam = new CameraClassica(cfg);
    cam.centralizar({ x: 1000, y: 500, direcao: 1, movendo: false, noChao: true });
    const antes = cam.scrollY;
    cam.atualizar({ x: 1000, y: 480, direcao: 1, movendo: false, noChao: false });
    expect(cam.scrollY).toBe(antes);
    cam.atualizar({ x: 1000, y: 300, direcao: 1, movendo: false, noChao: false });
    expect(cam.scrollY).toBeLessThan(antes);
  });

  it('desloca o foco aos poucos quando pedido (enquadrar o nível na leitura)', () => {
    const cam = new CameraClassica({
      larguraTela: 384,
      alturaTela: 216,
      larguraMundo: 4000,
      alturaMundo: 400,
    });
    const alvo = { x: 2000, y: 300, direcao: 1 as const, movendo: false, noChao: true };
    cam.centralizar(alvo);
    const antes = cam.scrollX;
    cam.atualizar({ ...alvo, deslocamento: -120 });
    const primeiro = cam.scrollX;
    for (let i = 0; i < 120; i++) cam.atualizar({ ...alvo, deslocamento: -120 });
    expect(primeiro).toBeGreaterThan(cam.scrollX - 1);
    expect(antes - cam.scrollX).toBeGreaterThan(80);
    for (let i = 0; i < 120; i++) cam.atualizar(alvo);
    expect(Math.abs(cam.scrollX - antes)).toBeLessThan(20);
  });
});
