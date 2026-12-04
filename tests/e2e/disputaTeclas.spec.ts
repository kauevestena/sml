/**
 * Teclas da disputa (spec 009, FR-011, FR-014, US3.3): remapeamento por jogador nas Opções, conflito entre os
 * dois conjuntos impedido, gravação só na chave própria (sem tocar a config geral nem os saves).
 */
import { expect, test, type Page } from '@playwright/test';
import { abrirTitulo, passarAbertura } from './apoio.ts';

test.use({ locale: 'pt-BR' });

const prefs = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('str.disputa') ?? 'null') as {
        teclas: Record<string, string>[];
      } | null,
  );

async function abrirTeclasDisputa(page: Page) {
  await abrirTitulo(page);
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  await page.getByRole('menuitem', { name: /Teclas da disputa/ }).click();
}

test('P2 remapeia "Pular" sem afetar P1; conflito entre conjuntos é recusado; persiste', async ({ page }) => {
  await abrirTeclasDisputa(page);
  await expect(page.getByRole('menuitem', { name: 'Jogador 1 · Pular: W' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Jogador 2 · Pular: ↑' })).toBeVisible();

  // Conflito com a tecla do outro conjunto (W é do jogador 1).
  await page.getByRole('menuitem', { name: 'Jogador 2 · Pular: ↑' }).click();
  await page.keyboard.press('KeyW');
  await expect(page.getByText(/já está em “Pular” do Jogador 1/)).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Jogador 2 · Pular: ↑' })).toBeVisible();

  // Modificadores não são aceitos.
  await page.getByRole('menuitem', { name: 'Jogador 2 · Pular: ↑' }).click();
  await page.keyboard.press('Alt+KeyK');
  await expect(page.getByRole('menuitem', { name: 'Jogador 2 · Pular: ↑' })).toBeVisible();

  // Troca válida.
  await page.getByRole('menuitem', { name: 'Jogador 2 · Pular: ↑' }).click();
  await page.keyboard.press('KeyK');
  await expect(page.getByRole('menuitem', { name: 'Jogador 2 · Pular: K' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Jogador 1 · Pular: W' })).toBeVisible();

  const salvo = await prefs(page);
  expect(salvo?.teclas[1]?.pular).toBe('KeyK');
  expect(salvo?.teclas[0]?.pular).toBe('KeyW');
  // A config geral (teclado do jogo solo) não foi tocada.
  expect(await page.evaluate(() => localStorage.getItem('str.config'))).toBeNull();

  await page.reload();
  await passarAbertura(page);
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  await page.getByRole('menuitem', { name: /Teclas da disputa/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Jogador 2 · Pular: K' })).toBeVisible();
});

test('restaurar devolve os padrões da disputa e voltar reabre as Opções', async ({ page }) => {
  await abrirTeclasDisputa(page);
  await page.getByRole('menuitem', { name: /Jogador 1 · Usar item/ }).click();
  await page.keyboard.press('KeyQ');
  await expect(page.getByRole('menuitem', { name: 'Jogador 1 · Usar item: Q' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Restaurar teclas da disputa' }).click();
  await expect(page.getByRole('menuitem', { name: 'Jogador 1 · Usar item: R' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Voltar' }).click();
  await expect(page.getByRole('menuitem', { name: /Teclas da disputa/ })).toBeVisible();
});
