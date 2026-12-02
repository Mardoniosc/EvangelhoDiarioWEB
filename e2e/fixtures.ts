import { BrowserContext, Page, test as base, expect } from '@playwright/test';

/**
 * DADOS DE TESTE — não são leituras reais. A API é simulada para que os testes
 * sejam determinísticos e não dependam de serviço externo.
 */
export const TEST_TODAY = '2026-12-01';
export const FIXED_NOW = new Date('2026-12-01T09:00:00-03:00');

const TEST_TEXT =
  '1[TESTE] Primeiro versículo de exemplo para os testes automatizados. 2[TESTE] Segundo versículo, também fictício, usado apenas nos testes. 3[TESTE] Terceiro versículo de exemplo. 4[TESTE] Quarto e último versículo de exemplo.';

function brDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function fakeLiturgy(iso: string) {
  return {
    data: brDate(iso),
    liturgia: `Celebração de teste ${brDate(iso)}`,
    cor: 'Roxo',
    leituras: {
      evangelho: [
        {
          referencia: `Jo 1,1-4`,
          titulo: 'Proclamação do Evangelho (dados de teste)',
          texto: TEST_TEXT,
        },
      ],
    },
  };
}

export interface ApiMock {
  requests: string[];
  failDates: Set<string>;
}

/** Simula a API Liturgia Diária no contexto (inclui requisições feitas pelo Service Worker). */
export async function mockLiturgyApi(context: BrowserContext): Promise<ApiMock> {
  const mock: ApiMock = { requests: [], failDates: new Set() };
  await context.route('https://liturgia.up.railway.app/**', async (route) => {
    const url = new URL(route.request().url());
    mock.requests.push(url.search);
    const periodo = url.searchParams.get('periodo');
    if (periodo) {
      const days = Number(periodo);
      return route.fulfill({
        json: Array.from({ length: days }, (_, i) => fakeLiturgy(addDays(TEST_TODAY, i))),
        headers: { 'access-control-allow-origin': '*' },
      });
    }
    const iso = `${url.searchParams.get('ano')}-${url.searchParams.get('mes')}-${url.searchParams.get('dia')}`;
    if (mock.failDates.has(iso)) {
      return route.fulfill({
        status: 404,
        json: { erro: 'Não encontramos' },
        headers: { 'access-control-allow-origin': '*' },
      });
    }
    return route.fulfill({
      json: fakeLiturgy(iso),
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  return mock;
}

export async function freezeTime(page: Page): Promise<void> {
  await page.clock.setFixedTime(FIXED_NOW);
}

export const test = base.extend<{ api: ApiMock }>({
  api: [
    async ({ context }, use) => {
      await use(await mockLiturgyApi(context));
    },
    { auto: true },
  ],
  page: async ({ page }, use) => {
    await freezeTime(page);
    await use(page);
  },
});

export { expect };
