import { expect, test as base } from '@playwright/test';

/**
 * Verificação da fonte REAL de leituras (rede externa). Desativado por padrão;
 * rode com:  E2E_LIVE=1 npx playwright test e2e/live-source.spec.ts
 */
const test = base;
test.skip(!process.env['E2E_LIVE'], 'Defina E2E_LIVE=1 para consultar a fonte real.');

test('a fonte real devolve o Evangelho do dia correto para a data de hoje', async ({ page }) => {
  await page.goto('/hoje');
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  });
  await expect(page.getByTestId('gospel-reference')).not.toBeEmpty({ timeout: 20_000 });
  await expect(page.getByTestId('gospel-text')).toContainText(/\w{3,}/);
  const response = await page.request.get(
    `https://liturgia.up.railway.app/v2/?dia=${today.slice(0, 2)}&mes=${today.slice(3, 5)}&ano=${today.slice(6)}`,
  );
  const body = await response.json();
  expect(body.data).toBe(today);
  await expect(page.getByTestId('gospel-reference')).toHaveText(
    body.leituras.evangelho[0].referencia,
  );
});
