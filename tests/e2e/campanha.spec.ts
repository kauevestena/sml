/**
 * Campanha (spec 007): as 12 fases carregam e rodam sem erro, em Treinamento e no Speedrun Difícil (com criaturas e
 * caixas, sem o colapso para não atrapalhar a checagem). A conclusão de cada fase é conferida pelo `validar-fases`.
 */
import { expect, test, type Page } from '@playwright/test';

const FASES = ['1-1', '1-2', '1-3', '1-4', '1-5', '1-B', '2-1', '2-2', '2-3', '2-4', '2-5', '2-B'];

type Janela = { __STR__: { jogador(): { noChao: boolean }; sessao(): { criaturas?: unknown[] } } };

test.use({ locale: 'pt-BR' });

async function abrir(page: Page, url: string): Promise<void> {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => {
    try {
      return (window as unknown as Janela).__STR__.jogador().noChao;
    } catch {
      return false;
    }
  });
  await expect(page.locator('.hud-levantamento')).toBeVisible();
  expect(erros).toEqual([]);
}

for (const id of FASES) {
  test(`fase ${id} abre em Treinamento e no Speedrun Difícil`, async ({ page }) => {
    await abrir(page, `./?e2e=1&fase=${id}`);
    await abrir(page, `./?e2e=1&fase=${id}&modo=speedrun&dificuldade=dificil&semColapso&semente=7`);
  });
}
