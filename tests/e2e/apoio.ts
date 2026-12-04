/**
 * Apoio comum aos e2e: a tela de abertura (spec 008 US7) vem antes do título em quem abre o jogo pela URL principal.
 */
import { expect, type Page } from '@playwright/test';

type Janela = { __STR__?: { cena?: () => string } };

export const cenaAtual = (page: Page) =>
  page.evaluate(() => (window as unknown as Janela).__STR__?.cena?.() ?? null);

export async function esperarCena(page: Page, nome: string): Promise<void> {
  await page.waitForFunction((n) => (window as unknown as Janela).__STR__?.cena?.() === n, nome);
}

/**
 * Passa a abertura com a opção padrão (só teclado: o ponteiro parado não interfere) e espera o título: "Continuar"
 * quando há progresso (saves intactos) ou "Novo jogo" quando não há (nada é gravado).
 */
export async function passarAbertura(page: Page): Promise<void> {
  await esperarCena(page, 'Abertura');
  await expect(page.locator('.menu-abertura .menu-item.ativo')).toBeVisible();
  await page.keyboard.press('Enter');
  await esperarCena(page, 'Titulo');
}

/** Abre o jogo pela URL principal e vai até a tela de título. */
export async function abrirTitulo(page: Page): Promise<void> {
  await page.goto('./?e2e=1');
  await passarAbertura(page);
}
