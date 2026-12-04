import { expect, test, type Page } from '@playwright/test';
import { abrirTitulo, passarAbertura } from './apoio.ts';

interface Jogador {
  x: number;
  z: number;
  noChao: boolean;
  estado: string;
}

const jogador = (page: Page) =>
  page.evaluate(() => (window as unknown as { __STR__: { jogador(): Jogador } }).__STR__.jogador());
const pausado = (page: Page) =>
  page.evaluate(() => (window as unknown as { __STR__: { pausado(): boolean } }).__STR__.pausado());

function coletarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  return erros;
}

test.use({ locale: 'pt-BR' });

test('título carrega, menu em PT-BR e troca para EN (US1, US3)', async ({ page }) => {
  const erros = coletarErros(page);
  await page.goto('./?e2e=1');
  await expect(page.locator('canvas')).toBeVisible();
  await passarAbertura(page);
  await expect(page.locator('.menu-titulo')).toHaveText('STR — Super Topógrafo Romário');
  // Spec 004: os dois saves, cada um com o resumo.
  await expect(page.locator('.menu-item').first()).toContainText('Treinamento');
  await expect(page.locator('.menu-item').nth(1)).toContainText('Speedrun');
  await page.getByRole('menuitem', { name: /Idioma/ }).click();
  await expect(page.locator('.menu-item').first()).toContainText('Training');
  await page.reload();
  await passarAbertura(page);
  await expect(page.locator('.menu-item').first()).toContainText('Training');
  expect(erros).toEqual([]);
});

test('Enter inicia a fase; Romário anda, corre e pula (US1)', async ({ page }) => {
  const erros = coletarErros(page);
  await abrirTitulo(page);
  // Espera o menu existir antes de apertar Enter (um jogador também só aperta depois de ver o menu).
  await expect(page.locator('.menu-item.ativo')).toBeVisible();
  await page.keyboard.press('Enter');
  // Save Treinamento → mapa-múndi (spec 006): Romário anda da base até a 1-1 e Enter entra na fase.
  await expect(page.locator('.painel-no')).toBeVisible();
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(
    () => (window as unknown as { __STR__: { mapa(): { no: string } } }).__STR__.mapa().no === '1-1',
  );
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(
    () => !(window as unknown as { __STR__: { mapa(): { andando: boolean } } }).__STR__.mapa().andando,
  );
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await jogador(page).catch(() => null))?.noChao).toBe(true);
  const inicio = await jogador(page);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyX');
  await expect.poll(async () => (await jogador(page)).x).toBeGreaterThan(inicio.x + 5);
  await page.keyboard.press('KeyZ');
  await expect.poll(async () => (await jogador(page)).noChao).toBe(false);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('KeyX');
  await expect.poll(async () => (await jogador(page)).noChao).toBe(true);
  expect(erros).toEqual([]);
});

test('pausa e retoma com Esc sem pausar de novo (US4, FR-013)', async ({ page }) => {
  await page.goto('./?e2e=1&fase=teste-001');
  await expect.poll(async () => (await jogador(page).catch(() => null))?.noChao).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => pausado(page)).toBe(true);
  await expect(page.locator('.menu-titulo')).toHaveText('Pausado');
  await page.keyboard.press('Escape');
  await expect.poll(() => pausado(page)).toBe(false);
  await page.waitForTimeout(300);
  expect(await pausado(page)).toBe(false);
});

test('cair no buraco faz reaparecer no início (US1, cenário 6)', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('./?e2e=1&fase=teste-001');
  await expect.poll(async () => (await jogador(page).catch(() => null))?.noChao).toBe(true);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyX');
  await expect.poll(async () => (await jogador(page)).z, { timeout: 40_000 }).toBeLessThan(98);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('KeyX');
  await expect.poll(async () => (await jogador(page)).x, { timeout: 10_000 }).toBeLessThan(10);
  expect((await jogador(page)).noChao).toBe(true);
});

test.describe('toque', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 915, height: 412 } });

  test('botões virtuais aparecem na fase e o botão A pula (US2)', async ({ page }) => {
    await page.goto('./?e2e=1&fase=teste-001');
    await expect.poll(async () => (await jogador(page).catch(() => null))?.noChao).toBe(true);
    const botaoA = page.locator('.toque-a');
    await expect(botaoA).toBeVisible();
    await botaoA.dispatchEvent('pointerdown', { pointerId: 1 });
    await expect.poll(async () => (await jogador(page)).noChao).toBe(false);
    await botaoA.dispatchEvent('pointerup', { pointerId: 1 });
  });
});
