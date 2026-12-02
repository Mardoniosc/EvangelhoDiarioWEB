import { expect, test } from './fixtures';

test.describe('Evangelho do dia', () => {
  test('abre o aplicativo e mostra a leitura do dia atual', async ({ page, api }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/hoje$/);
    await expect(page.getByTestId('reading-date')).toHaveText('Terça-feira, 1 de dezembro');
    await expect(page.getByTestId('celebration')).toContainText('Celebração de teste 01/12/2026');
    await expect(page.getByTestId('gospel-reference')).toHaveText('Jo 1,1-4');
    const text = page.getByTestId('gospel-text');
    await expect(text).toContainText('Primeiro versículo de exemplo');
    await expect(text).toContainText('Quarto e último versículo de exemplo.');
    await expect(page.getByText('Tradução: Lecionário da Missa')).toBeVisible();
    // A leitura veio da fonte (por data ou pelo download antecipado dos próximos dias).
    expect(api.requests.some((q) => q.includes('dia=01') || q.includes('periodo='))).toBe(true);
  });

  test('consulta a leitura anterior e a posterior', async ({ page }) => {
    await page.goto('/hoje');
    await page.getByTestId('previous-day').click();
    await expect(page).toHaveURL(/\/leitura\/2026-11-30$/);
    await expect(page.getByTestId('reading-date')).toHaveText('Segunda-feira, 30 de novembro');
    await expect(page.getByText('Voltar para hoje')).toBeVisible();
    await page.getByTestId('next-day').click();
    await expect(page).toHaveURL(/\/hoje$/);
    await page.getByTestId('next-day').click();
    await expect(page.getByTestId('reading-date')).toHaveText('Quarta-feira, 2 de dezembro');
  });

  test('ajusta o tamanho da fonte da leitura', async ({ page }) => {
    await page.goto('/hoje');
    const text = page.getByTestId('gospel-text');
    const before = await text.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    await page.getByTestId('font-increase').click();
    await page.getByTestId('font-increase').click();
    await expect
      .poll(() => text.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)))
      .toBe(before + 2);
  });

  test('informa quando a fonte não tem a leitura — sem mostrar outro dia', async ({
    page,
    api,
  }) => {
    api.failDates.add('2026-11-15');
    await page.goto('/leitura/2026-11-15');
    await expect(page.getByTestId('gospel-unavailable')).toContainText(
      'A fonte ainda não publicou a leitura desta data.',
    );
    await expect(page.getByTestId('gospel-text')).toHaveCount(0);
  });

  test('rejeita datas inválidas na URL', async ({ page }) => {
    await page.goto('/leitura/2026-02-31');
    await expect(page).toHaveURL(/\/hoje$/);
  });
});
