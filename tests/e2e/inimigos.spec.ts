/**
 * Inimigos e EPIs (spec 005): exclusivos do Speedrun Difícil, caixas de equipamento abertas com ação,
 * perneira absorvendo dano, luvas de raspa, Saci perturbando PM na caderneta e enciclopédia bilíngue de
 * EPIs (NR-6) e Bestiário.
 */
import { expect, test, type Page } from '@playwright/test';

interface CriaturaDiag {
  id: string;
  tipo: string;
  x: number;
  z: number;
  estado: string;
  subestado: string;
}

interface InimigosDiag {
  epi: {
    perneira: boolean;
    luvas: boolean;
    repelenteRestanteS: number;
    invulneravelRestanteS: number;
  };
  caixas: { id: string; x: number; epi: string; aberta: boolean }[];
  criaturas: CriaturaDiag[];
}

interface DiagnosticoLev {
  estado: string;
  lances: number;
  xRe: number;
  perturbacaoReMm: number;
  faixa: [number, number][];
}

type Janela = {
  __STR__: {
    cena(): string;
    inimigos(): InimigosDiag | null;
    levantamento(): DiagnosticoLev;
    sessao(): { vidas: number | null; derrotado: boolean };
    jogador(): { x: number; z: number; vx: number; noChao: boolean };
  };
};

const diagInimigos = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.inimigos());
const diagLev = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.levantamento());
const xJog = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.jogador().x);

async function irPara(page: Page, alvo: number): Promise<void> {
  const atual = await xJog(page);
  if (Math.abs(alvo - atual) <= 0.45) return;
  const direita = alvo > atual;
  const tecla = direita ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(tecla);
  if (Math.abs(alvo - atual) > 5) {
    await page.keyboard.down('KeyX');
    await page.waitForFunction(
      ([a, d]) => {
        const j = (window as unknown as Janela).__STR__.jogador();
        return d ? j.x >= a - 3.5 : j.x <= a + 3.5;
      },
      [alvo, direita] as const,
      { polling: 'raf', timeout: 20_000 },
    );
    await page.keyboard.up('KeyX');
  }
  await page.waitForFunction(
    ([a, d]) => {
      const j = (window as unknown as Janela).__STR__.jogador();
      return d ? j.x >= a - 0.5 : j.x <= a + 0.5;
    },
    [alvo, direita] as const,
    { polling: 'raf', timeout: 20_000 },
  );
  await page.keyboard.up(tecla);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.jogador().vx === 0, null, {
    polling: 'raf',
  });
}

test.use({ locale: 'pt-BR' });

test('inimigos e caixas não aparecem em Treinamento ou Médio; menu EPIs & Bestiário exibe NR-6 (FR-005, FR-006)', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));

  await page.goto('./?e2e=1&fase=teste-005');
  await page.waitForFunction(() => (window as unknown as Janela).__STR__?.cena?.() === 'Fase');
  expect(await diagInimigos(page)).toBeNull();

  await page.goto('./?e2e=1&fase=teste-005&modo=speedrun&dificuldade=medio');
  await page.waitForFunction(() => (window as unknown as Janela).__STR__?.cena?.() === 'Fase');
  expect(await diagInimigos(page)).toBeNull();

  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'EPIs e Bestiário' }).click();
  await expect(page.locator('.bestiario')).toContainText('Capacete de segurança com jugular');
  await expect(page.locator('.bestiario')).toContainText('Perneira de segurança');
  await expect(page.locator('.bestiario')).toContainText('Luvas de raspa');
  await expect(page.locator('.bestiario')).toContainText('Repelente de insetos');
  expect(erros).toEqual([]);
});

test('Difícil: abrir caixas de EPI, perneira absorve dano e encontro desbloqueia ficha no Bestiário (US1, US4, FR-007, FR-009)', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));

  await page.goto('./?e2e=1&fase=teste-005&modo=speedrun&dificuldade=dificil&semente=42');
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
  );

  // Abre a caixa de perneira em x=14 e já finca o 1º PM em x=25 antes do colapso alcançar a RN-A.
  await irPara(page, 14);
  await page.keyboard.press('KeyX');
  await expect.poll(async () => (await diagInimigos(page))?.epi.perneira).toBe(true);
  await expect(page.locator('.hud-status')).toContainText('Perneira');

  await irPara(page, 25);
  await page.keyboard.press('KeyC');
  await expect.poll(async () => (await diagLev(page)).lances).toBe(1);

  // Avança até o quero-quero (x=36): a perneira absorve o contato sem perder vida, e registra no Bestiário.
  await irPara(page, 35.5);
  await expect.poll(async () => (await diagInimigos(page))?.epi.perneira, { timeout: 10_000 }).toBe(false);
  expect((await diagInimigos(page))?.epi.invulneravelRestanteS).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as Janela).__STR__.sessao().vidas)).toBe(5);

  // Segue até a caixa de luvas em x=43 e equipa.
  await irPara(page, 43);
  await page.keyboard.press('KeyX');
  await expect.poll(async () => (await diagInimigos(page))?.epi.luvas).toBe(true);
  await expect(page.locator('.hud-status')).toContainText('Luvas');

  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'EPIs e Bestiário' }).click();
  await expect(page.locator('.bestiario')).toContainText('Quero-quero (Vanellus chilensis)');
  expect(erros).toEqual([]);
});

test('Saci desloca a mira de ré no Difícil e registra alerta de PM perturbado na caderneta (US3, FR-004)', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));

  await page.goto('./?e2e=1&fase=teste-005&modo=speedrun&dificuldade=dificil&semente=7');
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
  );

  // Equipa a perneira em x=14 e avança o nivelamento em lances curtos até perto do Saci (x=84).
  await irPara(page, 14);
  await page.keyboard.press('KeyX');

  await irPara(page, 25);
  await page.keyboard.press('KeyC');
  await expect.poll(async () => (await diagLev(page)).lances).toBe(1);

  // A perneira absorve eventual rasante do quero-quero; salta o tatu-bola no chão rumo a x=72.
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyX');
  await page.waitForFunction(
    () => {
      const w = (window as unknown as Janela).__STR__;
      const tatu = w.inimigos()?.criaturas.find((c) => c.tipo === 'tatu-bola');
      return !tatu || tatu.x - w.jogador().x <= 2.8;
    },
    null,
    { polling: 'raf', timeout: 15_000 },
  );
  await page.keyboard.down('KeyZ');
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.jogador().x >= 60, null, {
    polling: 'raf',
    timeout: 15_000,
  });
  await page.keyboard.up('KeyZ');
  await page.keyboard.up('KeyX');
  await page.keyboard.up('ArrowRight');

  await irPara(page, 72);
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__.levantamento().estado === 'livre',
    null,
    { timeout: 10_000, polling: 'raf' },
  );
  // Usa KeyC dentro da faixa válida para fincar o PM2 em x=72 (a 12 m do Saci em x=84).
  await page.keyboard.press('KeyC');
  await expect.poll(async () => (await diagLev(page)).lances).toBe(2);

  // O Saci avança até a mira de ré em x=72 e perturba o PM (+5..30 mm).
  await expect
    .poll(async () => (await diagLev(page)).perturbacaoReMm, { timeout: 15_000 })
    .toBeGreaterThanOrEqual(5);
  await expect(page.locator('.hud-aviso')).toContainText('Veiga et al. 2012');

  // Abre o repelente em x=98 (afastando os pernilongos em x=116) e finca o PM3 em x=112.
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__.levantamento().estado === 'livre',
    null,
    { timeout: 10_000, polling: 'raf' },
  );
  await irPara(page, 98);
  await page.keyboard.press('KeyX');
  await expect.poll(async () => (await diagInimigos(page))?.epi.repelenteRestanteS).toBeGreaterThan(10);

  await irPara(page, 112);
  await page.keyboard.press('KeyC');
  await expect.poll(async () => (await diagLev(page)).lances, { timeout: 10_000 }).toBe(3);

  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Caderneta' }).click();
  await expect(page.locator('.caderneta-tabela')).toContainText('PM perturbado');
  expect(erros).toEqual([]);
});
