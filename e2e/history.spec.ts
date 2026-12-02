import { expect, test } from './fixtures';

test.describe('Histórico de leitura', () => {
  test('marca a leitura, consulta o histórico e desmarca', async ({ page }) => {
    await page.goto('/hoje');
    const mark = page.getByTestId('mark-read');
    await expect(mark).toHaveText(/Marcar como lido/);
    await mark.click();
    await expect(mark).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('read-badge')).toBeVisible();

    await page.goto('/historico');
    await expect(page.getByTestId('current-streak')).toContainText('1');
    await expect(page.getByTestId('total-readings')).toHaveText('1');
    await expect(page.getByTestId('month-readings')).toHaveText('1');
    await expect(page.getByTestId('month-percentage')).toHaveText('100%');
    const todayCell = page.locator('[data-date="2026-12-01"]');
    await expect(todayCell).toHaveAttribute('data-status', 'read');
    await expect(page.getByTestId('recent-list')).toContainText('Jo 1,1-4');

    // O histórico persiste após recarregar (IndexedDB).
    await page.reload();
    await expect(page.getByTestId('total-readings')).toHaveText('1');

    // Abrir a data pelo calendário e desmarcar.
    await todayCell.click();
    await expect(page).toHaveURL(/\/hoje$/);
    await page.getByTestId('mark-read').click();
    await expect(page.getByTestId('mark-read')).toHaveAttribute('aria-pressed', 'false');
    await page.goto('/historico');
    await expect(page.getByTestId('total-readings')).toHaveText('0');
  });

  test('calcula dias consecutivos e navega entre meses', async ({ page }) => {
    for (const date of ['2026-11-29', '2026-11-30']) {
      await page.goto(`/leitura/${date}`);
      await page.getByTestId('mark-read').click();
      await expect(page.getByTestId('mark-read')).toHaveAttribute('aria-pressed', 'true');
    }
    await page.goto('/hoje');
    await page.getByTestId('mark-read').click();
    await expect(page.getByTestId('mark-read')).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/historico');
    await expect(page.getByTestId('current-streak')).toContainText('3');
    await expect(page.getByTestId('longest-streak')).toHaveText('3');
    await expect(page.getByTestId('month-title')).toHaveText('Dezembro de 2026');
    await expect(page.getByTestId('month-next')).toBeDisabled();
    await page.getByTestId('month-prev').click();
    await expect(page.getByTestId('month-title')).toHaveText('Novembro de 2026');
    await expect(page.locator('[data-date="2026-11-29"]')).toHaveAttribute('data-status', 'read');
    await page.locator('[data-date="2026-11-30"]').click();
    await expect(page).toHaveURL(/\/leitura\/2026-11-30$/);
  });
});
