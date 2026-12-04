/**
 * Disputa em tela dividida (spec 009, US1–US3, US5): lobby com atribuição de dispositivos, contagem, duas pistas
 * independentes, pausa das duas, controle desconectado, partida completa em Precisão com resultado, caderneta,
 * revanche e placar, e saves intocados (SC-001).
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { abrirTitulo } from './apoio.ts';

interface Diagnostico {
  estado: string;
  lances: number;
  xRe: number;
  rnFinal: number;
  faixa: [number, number][];
}

interface SessaoDisputa {
  estado: string;
  relogioS: number;
  contagemRestanteS: number;
  janelaRestanteS: number | null;
  concluiu: [boolean, boolean];
  penalidades: [number, number];
  tempoFinalS: [number, number];
  resultado: { vencedor: string; motivo: string; modo: string } | null;
}

interface EstadoItens {
  emMaos: string | null;
  recargaS: number;
  recebidos: number;
  caixas: { id: string; x: number; z: number; aberta: boolean }[];
}

interface Pista {
  levantamento(): Diagnostico | null;
  jogador(): { x: number; vx: number; noChao: boolean };
  sessao(): { item: EstadoItens; criaturas: { id: string; tipo: string; estado: string; x: number }[] };
  irPara(xM: number): void;
}

type Janela = {
  __STR__: {
    cena(): string;
    etapa(): string;
    dispositivos(): (string | null)[];
    pausada(): boolean;
    pausas(): string[];
    placar(): { p1: number; p2: number; empates: number; semVencedor: number; total: number };
    semente(): number;
    revanches(): number;
    sessao(): SessaoDisputa | null;
  };
  __STR_PISTAS__: Pista[];
  __pads?: { index: number; connected: boolean; axes: number[]; buttons: { pressed: boolean }[] }[];
};

const hook = <K extends keyof Janela['__STR__']>(page: Page, nome: K) =>
  page.evaluate(
    (n) => (window as unknown as Record<string, Record<string, () => unknown>>).__STR__![n]!(),
    nome,
  ) as Promise<ReturnType<Janela['__STR__'][K]>>;
const sessao = (page: Page) => hook(page, 'sessao');
const dispositivos = (page: Page) => hook(page, 'dispositivos');
const lev = (page: Page, i: 0 | 1) =>
  page.evaluate((k) => (window as unknown as Janela).__STR_PISTAS__[k]!.levantamento()!, i);
const x = (page: Page, i: 0 | 1) =>
  page.evaluate((k) => (window as unknown as Janela).__STR_PISTAS__[k]!.jogador().x, i);

test.use({ locale: 'pt-BR', acceptDownloads: true });

async function abrirLobby(page: Page, extra = '') {
  await page.goto(`./?e2e=1&disputa=1&semente=7${extra}`);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__?.cena?.() === 'Disputa');
}

/** F (P1) e "." (P2) põem os dois jogadores no teclado. */
async function doisNoTeclado(page: Page) {
  await page.keyboard.press('KeyF');
  await page.keyboard.press('Period');
  await expect.poll(() => dispositivos(page)).toEqual(['teclado', 'teclado']);
}

async function escolherModo(page: Page, nome: 'Velocidade' | 'Precisão' | 'Pontos') {
  for (let i = 0; i < 3; i++) {
    if (await page.getByRole('menuitem', { name: `Modo: ${nome}` }).count()) return;
    await page.getByRole('menuitem', { name: /^Modo:/ }).click();
  }
}

async function comecar(page: Page) {
  await page.getByRole('menuitem', { name: 'Começar!' }).click();
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao()?.estado === 'jogo', null, {
    timeout: 20_000,
  });
}

test('título leva ao lobby; atribui teclado e controles e recusa largar sem os dois jogadores', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const pad = (index: number) => ({
      index,
      connected: true,
      axes: [0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    });
    (window as unknown as Janela).__pads = [pad(0), pad(1)];
    navigator.getGamepads = () => (window as unknown as Janela).__pads as unknown as Gamepad[];
  });
  await abrirTitulo(page);
  await page.getByRole('menuitem', { name: 'Disputa (2 jogadores)' }).click();
  await page.waitForFunction(() => (window as unknown as Janela).__STR__?.cena?.() === 'Disputa');
  await expect(page.getByRole('heading', { name: 'Disputa em tela dividida' })).toBeVisible();
  expect(await dispositivos(page)).toEqual([null, null]);

  await page.getByRole('menuitem', { name: 'Começar!' }).click();
  await expect(page.getByText(/Falta um jogador/)).toBeVisible();
  expect(await hook(page, 'etapa')).toBe('lobby');

  // Um botão do controle 1 ocupa o lugar do Jogador 1; o teclado (tecla de correr de P2) entra no outro lugar.
  await page.evaluate(() => ((window as unknown as Janela).__pads![1]!.buttons[0]!.pressed = true));
  await expect.poll(() => dispositivos(page)).toEqual(['controle1', null]);
  await page.evaluate(() => ((window as unknown as Janela).__pads![1]!.buttons[0]!.pressed = false));
  await page.keyboard.press('Period');
  await expect.poll(() => dispositivos(page)).toEqual(['controle1', 'teclado']);
  await expect(page.getByRole('menuitem', { name: /Jogador 1 \(Romário\): Controle 2/ })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /Jogador 2 \(Luizão\): Teclado/ })).toBeVisible();

  // Trocar de lugar e liberar um lugar.
  await page.getByRole('menuitem', { name: 'Trocar os jogadores de lugar' }).click();
  expect(await dispositivos(page)).toEqual(['teclado', 'controle1']);
  await page.getByRole('menuitem', { name: /Jogador 2 \(Luizão\)/ }).click();
  expect(await dispositivos(page)).toEqual(['teclado', null]);

  // O segundo controle, que ainda não tem dono, ocupa o lugar vago.
  await page.evaluate(() => ((window as unknown as Janela).__pads![0]!.buttons[1]!.pressed = true));
  await expect.poll(() => dispositivos(page)).toEqual(['teclado', 'controle0']);
  expect(await hook(page, 'etapa')).toBe('lobby');
});

test('partida: contagem, pistas independentes, pausa das duas, saves intocados e preferências em chave própria', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirLobby(page);
  await doisNoTeclado(page);
  await escolherModo(page, 'Precisão');
  await page.getByRole('menuitem', { name: 'Começar!' }).click();

  await expect(page.locator('.contagem-numero')).toBeVisible();
  expect((await sessao(page))!.estado).toBe('contagem');
  // Duas pistas, uma sobre a outra, em um canvas 384×432.
  const caixa = (await page.locator('#jogo canvas').boundingBox())!;
  expect(caixa.width / caixa.height).toBeCloseTo(384 / 432, 2);
  await expect(page.locator('.pista')).toHaveCount(2);
  await expect(page.locator('.pista-selo').nth(0)).toContainText('J1');
  await expect(page.locator('.pista-selo').nth(1)).toContainText('J2');
  await expect(page.locator('.pista .hud-status')).toHaveCount(2);

  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao()?.estado === 'jogo');
  const x0 = [await x(page, 0), await x(page, 1)];
  expect(x0[0]).toBeCloseTo(x0[1]!, 3);

  // P1 anda com D: a pista de P2 não se mexe (entradas independentes).
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  expect(await x(page, 0)).toBeGreaterThan(x0[0]! + 1);
  expect(await x(page, 1)).toBeCloseTo(x0[1]!, 3);
  // P2 anda com →: a de P1 fica onde parou (espera a inércia acabar para medir).
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR_PISTAS__[0]!.jogador().vx === 0,
    null,
    { polling: 'raf' },
  );
  const x1 = await x(page, 0);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  expect(await x(page, 1)).toBeGreaterThan(x0[1]! + 1);
  expect(await x(page, 0)).toBeCloseTo(x1, 3);

  // Esc pausa as duas pistas e o relógio da sessão.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausado' })).toBeVisible();
  expect(await hook(page, 'pausada')).toBe(true);
  const congelado = [(await sessao(page))!.relogioS, await x(page, 0), await x(page, 1)];
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyD');
  expect([(await sessao(page))!.relogioS, await x(page, 0), await x(page, 1)]).toEqual(congelado);

  await page.getByRole('menuitem', { name: 'Continuar' }).click();
  expect(await hook(page, 'pausada')).toBe(false);
  await expect.poll(async () => (await sessao(page))!.relogioS).toBeGreaterThan(congelado[0]! + 0.3);

  // SC-001: nenhum save foi lido ou gravado; as preferências ficam na chave própria.
  const guardado = await page.evaluate(() => ({
    tr: localStorage.getItem('str.save.treinamento'),
    sr: localStorage.getItem('str.save.speedrun'),
    cfg: localStorage.getItem('str.config'),
    disputa: JSON.parse(localStorage.getItem('str.disputa') ?? 'null') as { modo: string; fase: string },
  }));
  expect(guardado.tr).toBeNull();
  expect(guardado.sr).toBeNull();
  expect(guardado.cfg).toBeNull();
  expect(guardado.disputa).toMatchObject({ modo: 'precisao', fase: '1-1' });

  // Trocar a configuração volta ao lobby com os dispositivos e devolve o canvas ao tamanho normal.
  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Trocar configuração' }).click();
  await expect(page.getByRole('heading', { name: 'Disputa em tela dividida' })).toBeVisible();
  expect(await dispositivos(page)).toEqual(['teclado', 'teclado']);
  const normal = (await page.locator('#jogo canvas').boundingBox())!;
  expect(normal.width / normal.height).toBeCloseTo(16 / 9, 2);
  await expect(page.locator('.pista')).toHaveCount(0);
  expect(erros).toEqual([]);
});

test('controle desconectado pausa a partida e exige atribuir um dispositivo antes de continuar', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const pad = (index: number) => ({
      index,
      connected: true,
      axes: [0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    });
    (window as unknown as Janela).__pads = [pad(0), pad(1)];
    navigator.getGamepads = () => (window as unknown as Janela).__pads as unknown as Gamepad[];
  });
  await abrirLobby(page);
  await escolherModo(page, 'Precisão');
  await page.evaluate(() => ((window as unknown as Janela).__pads![0]!.buttons[0]!.pressed = true));
  await expect.poll(() => dispositivos(page)).toEqual(['controle0', null]);
  await page.evaluate(() => ((window as unknown as Janela).__pads![0]!.buttons[0]!.pressed = false));
  await page.keyboard.press('Period');
  await expect.poll(() => dispositivos(page)).toEqual(['controle0', 'teclado']);
  await comecar(page);

  // O controle do Jogador 1 cai: a partida pausa e pede um novo dispositivo.
  await page.evaluate(() => {
    const evento = new Event('gamepaddisconnected');
    Object.defineProperty(evento, 'gamepad', { value: (window as unknown as Janela).__pads![0] });
    window.dispatchEvent(evento);
  });
  await expect(page.getByText(/O controle de Jogador 1 foi desconectado/)).toBeVisible();
  expect(await hook(page, 'pausada')).toBe(true);
  expect(await dispositivos(page)).toEqual([null, 'teclado']);

  await page.getByRole('menuitem', { name: 'Continuar' }).click();
  await expect(page.getByText(/Atribua um dispositivo a cada jogador/)).toBeVisible();
  expect(await hook(page, 'pausada')).toBe(true);

  // O outro controle assume o lugar vago e a partida continua.
  await page.evaluate(() => ((window as unknown as Janela).__pads![1]!.buttons[2]!.pressed = true));
  await expect.poll(() => dispositivos(page)).toEqual(['controle1', 'teclado']);
  await page.evaluate(() => ((window as unknown as Janela).__pads![1]!.buttons[2]!.pressed = false));
  await page.getByRole('menuitem', { name: 'Continuar' }).click();
  expect(await hook(page, 'pausada')).toBe(false);
});

/** Corre os dois jogadores em lockstep até perto de `alvo` (m), anda o resto e espera parar. */
async function irParaOsDois(page: Page, alvo: number): Promise<void> {
  const direita = alvo > (await x(page, 0));
  const teclas = direita ? ['KeyD', 'ArrowRight'] : ['KeyA', 'ArrowLeft'];
  const chegou = (margem: number) =>
    page.waitForFunction(
      ([a, d, m]) => {
        const j = (window as unknown as Janela).__STR_PISTAS__[0]!.jogador();
        return d ? j.x >= a - m : j.x <= a + m;
      },
      [alvo, direita, margem] as const,
      { polling: 'raf', timeout: 60_000 },
    );
  for (const t of teclas) await page.keyboard.down(t);
  if (Math.abs(alvo - (await x(page, 0))) > 10) {
    await page.keyboard.down('KeyF');
    await page.keyboard.down('Period');
    await chegou(8);
    await page.keyboard.up('KeyF');
    await page.keyboard.up('Period');
  }
  await chegou(0.75);
  for (const t of teclas) await page.keyboard.up(t);
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR_PISTAS__.every((p) => p.jogador().vx === 0),
    null,
    { polling: 'raf' },
  );
}

async function proximoLanceOsDois(page: Page): Promise<void> {
  const L = await lev(page, 0);
  const ultimo = L.faixa[L.faixa.length - 1]!;
  const alvo = ultimo[1] >= L.rnFinal - 1e-6 ? L.rnFinal : Math.max(ultimo[0] + 0.5, ultimo[1] - 1.5);
  await irParaOsDois(page, alvo);
  await page.keyboard.down('KeyG');
  await page.keyboard.down('Comma');
  await page.keyboard.up('KeyG');
  await page.keyboard.up('Comma');
  await expect
    .poll(async () => Math.min((await lev(page, 0)).lances, (await lev(page, 1)).lances), { timeout: 5_000 })
    .toBe(L.lances + 1);
  await page.waitForFunction(
    () =>
      (window as unknown as Janela).__STR_PISTAS__.every((p) =>
        ['livre', 'fim'].includes(p.levantamento()!.estado),
      ),
    null,
    { timeout: 20_000 },
  );
}

test('partida completa em Precisão: as duas pistas fecham, resultado com placar, caderneta, revanche', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirLobby(page);
  await doisNoTeclado(page);
  await escolherModo(page, 'Precisão');
  await comecar(page);
  // Precisão não tem colapso nem inimigos (FR-005): sem a linha de colapso no HUD.
  await expect(page.locator('.hud-colapso')).toHaveCount(0);

  const sementeInicial = await hook(page, 'semente');
  for (let i = 0; i < 14; i++) {
    const [a, b] = [await lev(page, 0), await lev(page, 1)];
    if (a.estado === 'fim' && b.estado === 'fim') break;
    await proximoLanceOsDois(page);
  }
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__.sessao()?.estado === 'resultado',
    null,
    { timeout: 20_000 },
  );
  const s = (await sessao(page))!;
  expect(s.concluiu).toEqual([true, true]);
  expect(s.resultado!.modo).toBe('precisao');

  await expect(page.locator('.resultado-disputa')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.disputa-vencedor')).toBeVisible();
  await expect(page.locator('.disputa-tabela tbody tr').first()).toBeVisible();
  await expect(page.locator('.disputa-tabela thead th')).toHaveCount(3);
  await expect(page.locator('.disputa-placar')).toContainText('Placar da sessão');
  expect((await hook(page, 'placar')).total).toBe(1);

  // Caderneta de cada jogador, com CSV, e volta ao resultado.
  await page.getByRole('menuitem', { name: 'Caderneta de Jogador 1' }).click();
  const lances = (await lev(page, 0)).lances;
  await expect(page.locator('.caderneta-tabela tbody tr')).toHaveCount(lances);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: /Baixar CSV de Jogador 1/ }).click(),
  ]);
  const csv = readFileSync((await download.path())!, 'utf8')
    .replace(/^\uFEFF/, '')
    .split('\r\n');
  expect(csv[0]).toMatch(/^Ponto;/);
  expect(csv).toHaveLength(lances + 1);
  await page.getByRole('menuitem', { name: 'Voltar' }).click();
  await expect(page.locator('.resultado-disputa')).toBeVisible();

  // Revanche: mesma configuração, nova semente, nova contagem, pistas de novo no início.
  await page.getByRole('menuitem', { name: /Revanche/ }).click();
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao()?.estado === 'contagem');
  expect(await hook(page, 'revanches')).toBe(1);
  expect(await hook(page, 'semente')).not.toBe(sementeInicial);
  await expect(page.locator('.resultado-disputa')).toHaveCount(0);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao()?.estado === 'jogo', null, {
    timeout: 20_000,
  });
  expect((await lev(page, 0)).lances).toBe(0);
  expect((await sessao(page))!.concluiu).toEqual([false, false]);
  // O placar da sessão persiste na revanche.
  expect((await hook(page, 'placar')).total).toBe(1);

  // Volta ao título: canvas normal, nada gravado nos saves.
  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Voltar ao título' }).click();
  await page.waitForFunction(() => (window as unknown as Janela).__STR__?.cena?.() === 'Titulo');
  const normal = (await page.locator('#jogo canvas').boundingBox())!;
  expect(normal.width / normal.height).toBeCloseTo(16 / 9, 2);
  expect(
    await page.evaluate(() => [
      localStorage.getItem('str.save.treinamento'),
      localStorage.getItem('str.save.speedrun'),
    ]),
  ).toEqual([null, null]);
  expect(erros).toEqual([]);
});

// ——— itens de disputa (spec 009, US4, FR-010) ———

const itens = (page: Page, i: 0 | 1) =>
  page.evaluate((k) => (window as unknown as Janela).__STR_PISTAS__[k]!.sessao().item, i);
const criaturas = (page: Page, i: 0 | 1) =>
  page.evaluate((k) => (window as unknown as Janela).__STR_PISTAS__[k]!.sessao().criaturas, i);
const irPara = (page: Page, i: 0 | 1, xM: number) =>
  page.evaluate(([k, v]) => (window as unknown as Janela).__STR_PISTAS__[k!]!.irPara(v!), [i, xM] as const);

test('itens: abrir caixa, um item por vez, lançar na pista do rival, recarga e nenhum animal ferido', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirLobby(page);
  await doisNoTeclado(page);
  await escolherModo(page, 'Precisão');
  await comecar(page);

  // As duas pistas têm as mesmas caixas (mesmos ids e posições), todas fechadas e sem item em mãos.
  const cx0 = (await itens(page, 0)).caixas;
  const cx1 = (await itens(page, 1)).caixas;
  expect(cx0.length).toBeGreaterThanOrEqual(3);
  expect(cx0.map((c) => [c.id, c.x])).toEqual(cx1.map((c) => [c.id, c.x]));
  expect(cx0.every((c) => !c.aberta)).toBe(true);
  expect((await itens(page, 0)).emMaos).toBeNull();
  await expect(page.locator('.pista .hud-item').nth(0)).toContainText('abra uma caixa');

  // P1 vai à primeira caixa e a abre com o botão de ação (F).
  await irPara(page, 0, cx0[0]!.x);
  await page.waitForFunction(() => (window as unknown as Janela).__STR_PISTAS__[0]!.jogador().noChao);
  await page.keyboard.press('KeyF');
  await expect.poll(async () => (await itens(page, 0)).emMaos).not.toBeNull();
  const item = (await itens(page, 0)).emMaos!;
  expect(['tatu-bola', 'redemoinho']).toContain(item);
  expect((await itens(page, 0)).caixas[0]!.aberta).toBe(true);
  await expect(page.locator('.pista .hud-item').nth(0)).toContainText('(R)');

  // Com o item em mãos não abre outra caixa (US4.5).
  await irPara(page, 0, cx0[1]!.x);
  await page.waitForFunction(() => (window as unknown as Janela).__STR_PISTAS__[0]!.jogador().noChao);
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(150);
  expect((await itens(page, 0)).emMaos).toBe(item);
  expect((await itens(page, 0)).caixas[1]!.aberta).toBe(false);

  // "Usar item" (R) lança na pista do rival, não na dela; começa a recarga.
  expect(await criaturas(page, 1)).toEqual([]);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await itens(page, 0)).emMaos).toBeNull();
  const rival = await criaturas(page, 1);
  expect(rival).toHaveLength(1);
  expect(rival[0]).toMatchObject({ tipo: item === 'tatu-bola' ? 'tatu' : 'saci' });
  expect(await criaturas(page, 0)).toEqual([]);
  expect((await itens(page, 1)).recebidos).toBe(1);
  const recarga = (await itens(page, 0)).recargaS;
  expect(recarga).toBeGreaterThan(10);
  await expect(page.locator('.pista .hud-item').nth(0)).toContainText('recarregando');

  // Em recarga, a caixa 2 continua fechada mesmo com o botão de ação.
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(150);
  expect((await itens(page, 0)).emMaos).toBeNull();
  expect((await itens(page, 0)).caixas[1]!.aberta).toBe(false);

  // A criatura lançada nunca morre nem fere: termina rolando/enrolada/fugindo e some (SC-001 da 005).
  await expect
    .poll(async () => (await criaturas(page, 1))[0]!.estado, { timeout: 25_000 })
    .toMatch(/^(fora|fugindo|dissipada|enrolada)$/);
  expect(erros).toEqual([]);
});

test('itens: "Atrapalhar o rival: não" remove as caixas e o botão de item não faz nada', async ({ page }) => {
  await abrirLobby(page);
  await doisNoTeclado(page);
  await escolherModo(page, 'Precisão');
  await page.getByRole('menuitem', { name: 'Atrapalhar o rival: sim' }).click();
  await expect(page.getByRole('menuitem', { name: 'Atrapalhar o rival: não' })).toBeVisible();
  await comecar(page);
  expect((await itens(page, 0)).caixas).toEqual([]);
  expect((await itens(page, 1)).caixas).toEqual([]);
  await expect(page.locator('.pista .hud-item')).toHaveCount(0);
  await page.keyboard.press('KeyR');
  await page.keyboard.press('Slash');
  await page.waitForTimeout(200);
  expect(await criaturas(page, 0)).toEqual([]);
  expect(await criaturas(page, 1)).toEqual([]);
  // A preferência fica na chave própria da disputa.
  const guardado = await page.evaluate(
    () => JSON.parse(localStorage.getItem('str.disputa') ?? 'null') as { semAtrapalhar: boolean },
  );
  expect(guardado.semAtrapalhar).toBe(true);
});
