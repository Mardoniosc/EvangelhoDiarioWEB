import { expect, test } from './fixtures';

test.describe('Configurações', () => {
  test('altera tema e tamanho da fonte, e mantém após recarregar', async ({ page }) => {
    await page.goto('/configuracoes');
    await page.getByText('Escuro', { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('font-size-range').fill('24');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.goto('/hoje');
    await expect
      .poll(() => page.getByTestId('gospel-text').evaluate((el) => getComputedStyle(el).fontSize))
      .toBe('24px');
  });

  test('ativa o lembrete diário (padrão 07:00) e altera o horário', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);
    await page.goto('/configuracoes');
    await expect(page.getByTestId('reminder-time-label')).toHaveText('07:00');
    const toggle = page.getByTestId('reminder-toggle');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('permission-status')).toHaveText('Permitidas');

    await page.getByTestId('reminder-time').fill('06:30');
    await expect(page.getByTestId('reminder-time-label')).toHaveText('06:30');
    await page.reload();
    await expect(page.getByTestId('reminder-time-label')).toHaveText('06:30');
    await expect(page.getByTestId('reminder-toggle')).toHaveAttribute('aria-checked', 'true');

    await page.getByTestId('reminder-toggle').click();
    await expect(page.getByTestId('reminder-toggle')).toHaveAttribute('aria-checked', 'false');
  });

  test('mostra versão, fonte das leituras e páginas institucionais', async ({ page }) => {
    await page.goto('/configuracoes');
    await expect(page.getByTestId('app-version')).toHaveText('1.0.0');
    await page.getByRole('link', { name: /Política de privacidade/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Política de Privacidade');
    await page.goto('/configuracoes/termos');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Termos de Uso');
    await page.goto('/configuracoes/sobre');
    await expect(page.getByText('Funcionamento offline')).toBeVisible();
  });
});
