/**
 * Modos de jogo (spec 004): saves independentes no título, escolha e memória da dificuldade, derrota pelo
 * colapso com perda de vida persistida, e checkpoint na RN intermediária com a caderneta preservada.
 */
import { expect, test, type Page } from '@playwright/test';
import { abrirTitulo } from './apoio.ts';

interface Sessao {
  modo: string;
  dificuldade: string;
  vidas: number | null;
  frente: { x: number; emGraca: boolean } | null;
  derrotado: boolean;
  checkpoint: string | null;
}

interface Diagnostico {
  estado: string;
  lances: number;
  lancesFase: number;
  xRe: number;
  rnFinal: number;
  secao: number;
  checkpoint: string | null;
  resultado: unknown;
  faixa: [number, number][];
}

type Janela = {
  __STR__: {
    cena(): string;
    sessao(): Sessao;
    levantamento(): Diagnostico;
    jogador(): { x: number; vx: number };
    mapa(): { no: string; andando: boolean };
  };
};

const sessao = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.sessao());
const lev = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.levantamento());
const x = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.jogador().x);
const cena = (page: Page, nome: string) =>
  page.waitForFunction((n) => (window as unknown as Janela).__STR__?.cena?.() === n, nome, {
    timeout: 15_000,
  });
const lerSave = (page: Page, chave: string) =>
  page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k) ?? 'null') as Record<string, unknown> | null,
    chave,
  );

const mapa = (page: Page) =>
  page.evaluate(() => (window as unknown as Janela).__STR__.mapa()) as Promise<{
    no: string;
    andando: boolean;
  }>;

/** Segura a seta até Romário parar no nó (spec 006). */
async function irAoNo(page: Page, tecla: string, no: string): Promise<void> {
  await page.keyboard.down(tecla);
  await page.waitForFunction((n) => (window as unknown as Janela).__STR__.mapa().no === n, no, {
    timeout: 10_000,
  });
  await page.keyboard.up(tecla);
  await page.waitForFunction(() => !(window as unknown as Janela).__STR__.mapa().andando);
}

async function irPara(page: Page, alvo: number): Promise<void> {
  const direita = alvo > (await x(page));
  const tecla = direita ? 'ArrowRight' : 'ArrowLeft';
  const chegou = (margem: number) =>
    page.waitForFunction(
      ([a, d, m]) => {
        const j = (window as unknown as Janela).__STR__.jogador();
        return d ? j.x >= a - m : j.x <= a + m;
      },
      [alvo, direita, margem] as const,
      { polling: 'raf', timeout: 60_000 },
    );
  await page.keyboard.down(tecla);
  if (Math.abs(alvo - (await x(page))) > 10) {
    await page.keyboard.down('KeyX');
    await chegou(8);
    await page.keyboard.up('KeyX');
  }
  await chegou(0.75);
  await page.keyboard.up(tecla);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.jogador().vx === 0, null, {
    polling: 'raf',
  });
}

test.use({ locale: 'pt-BR' });

test('título → Speedrun → dificuldade lembrada; saves independentes (US5, FR-001, SC-004)', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirTitulo(page);
  await expect(page.locator('.menu-item').nth(1)).toContainText('novo');
  // Só teclado: o ponteiro do mouse parado sobre um item novo o selecionaria.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await cena(page, 'Mapa');
  await expect(page.locator('.painel-mundo')).toContainText('Speedrun');
  await expect(page.locator('.painel-recordes')).toContainText('Vidas 5');
  // O mapa-múndi (spec 006): Romário anda da base até a 1-1 e confirma para escolher a dificuldade.
  await irAoNo(page, 'ArrowRight', '1-1');
  await page.keyboard.press('Enter');
  // Primeira vez: Fácil pré-selecionado.
  await expect(page.locator('.menu-item.ativo')).toContainText('Fácil');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await cena(page, 'Fase');
  expect(await sessao(page)).toMatchObject({ modo: 'speedrun', dificuldade: 'medio', vidas: 5 });
  await expect(page.locator('.hud-status')).toContainText('Vidas ×5');
  await expect(page.locator('.hud-status')).toContainText('Desaba em');

  // Sair pelo pause volta ao mapa, no mesmo nó; a dificuldade escolhida fica pré-selecionada.
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu-titulo')).toHaveText('Pausado');
  await page.keyboard.press('ArrowUp'); // o último item é "Sair para o mapa"
  await expect(page.locator('.menu-item.ativo')).toHaveText('Sair para o mapa');
  await page.keyboard.press('Enter');
  await cena(page, 'Mapa');
  expect(await mapa(page)).toMatchObject({ no: '1-1' });
  await page.keyboard.press('Enter');
  await expect(page.locator('.menu-item.ativo')).toContainText('Médio');

  expect(await lerSave(page, 'str.save.speedrun')).toMatchObject({
    tipo: 'speedrun',
    ultimaDificuldade: 'medio',
  });
  expect(await lerSave(page, 'str.save.treinamento')).toBeNull();
  expect(erros).toEqual([]);
});

test('colapso alcança a mira de ré: −1 vida, persistida ao recarregar (US2.2, SC-003)', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('./?e2e=1&fase=teste-002&modo=speedrun&dificuldade=facil&semente=7');
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
  );
  const s0 = await sessao(page);
  expect(s0.frente).toMatchObject({ emGraca: true });
  await expect(page.locator('.hud-aviso')).toContainText('vai desabar');
  // Parado: a frente sai do x mínimo depois da graça e alcança a RN-A (mira de ré).
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao().derrotado, null, {
    timeout: 20_000,
  });
  await expect(page.locator('.hud-aviso')).toContainText('mira de ré');
  await expect(page.locator('.hud-aviso')).toContainText('restam 4');
  expect((await lerSave(page, 'str.save.speedrun'))?.vidas).toBe(4);
  // Reinicia a fase (sem checkpoint) com a frente de volta ao início.
  await page.waitForFunction(() => {
    const s = (window as unknown as Janela).__STR__.sessao?.();
    return s && !s.derrotado && s.frente?.emGraca;
  });
  expect((await sessao(page)).vidas).toBe(4);

  await abrirTitulo(page);
  await expect(page.locator('.menu-item').nth(1)).toContainText('4 vidas');
});

test('RN intermediária vira checkpoint: derrota depois dela volta lá com a caderneta (US4.1, FR-007)', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('./?e2e=1&fase=teste-004&modo=speedrun&dificuldade=medio&semente=42');
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
  );

  // Como um jogador no Speedrun: finca e já corre para a próxima vante (a mira volta à aljava no caminho), com
  // lances curtos (≈ 20–40 m) — num lance longo o colapso alcança a ré antes da leitura.
  for (let i = 0; i < 8 && (await lev(page)).resultado === null; i++) {
    const L = await lev(page);
    const u = L.faixa.at(-1)!;
    const alvo = u[1] >= L.rnFinal - 1e-6 ? L.rnFinal : Math.min(u[1] - 1.5, L.xRe + (i === 0 ? 21 : 40));
    await irPara(page, alvo);
    await page.waitForFunction(
      () => (window as unknown as Janela).__STR__.levantamento().estado === 'livre',
      null,
      { timeout: 15_000, polling: 'raf' },
    );
    await page.keyboard.press('KeyC');
    await expect.poll(async () => (await lev(page)).lancesFase, { timeout: 5_000 }).toBe(L.lancesFase + 1);
  }
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__.levantamento().estado === 'livre',
    null,
    { timeout: 15_000, polling: 'raf' },
  );
  const fechada = await lev(page);
  expect(fechada).toMatchObject({ secao: 1, checkpoint: 'RN-M', lances: 0 });
  await expect(page.locator('.hud-levantamento')).toContainText('Seção 2/2');
  const lancesSecao1 = fechada.lancesFase;

  // Parado na RN-M: o colapso alcança a ré (a RN-M) → −1 vida → recomeça no checkpoint.
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao().derrotado, null, {
    timeout: 90_000,
  });
  await page.waitForFunction(
    () => {
      const s = (window as unknown as Janela).__STR__.sessao?.();
      return s && !s.derrotado && s.frente?.emGraca;
    },
    null,
    { timeout: 10_000 },
  );
  const s = await sessao(page);
  expect(s).toMatchObject({ checkpoint: 'RN-M', vidas: 4 });
  expect(s.frente!.x).toBeCloseTo(145, 6);
  expect(await x(page)).toBeCloseTo(153, 0);
  expect(await lev(page)).toMatchObject({ secao: 1, lances: 0, lancesFase: lancesSecao1, xRe: 150 });

  // Caderneta na pausa: as linhas da seção fechada continuam lá.
  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Caderneta' }).click();
  await expect(page.locator('.caderneta-tabela tbody tr')).toHaveCount(lancesSecao1);
  expect(erros).toEqual([]);
});
