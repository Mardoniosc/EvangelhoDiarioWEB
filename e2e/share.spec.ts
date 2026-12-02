import { readFile } from 'node:fs/promises';
import { expect, test } from './fixtures';

/** Lê largura/altura do cabeçalho IHDR de um PNG. */
function pngSize(buffer: Buffer): { width: number; height: number } {
  expect(buffer.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

test.describe('Gerador de imagens', () => {
  test('gera a pré-visualização, troca modelo e formato e baixa a imagem PNG', async ({ page }) => {
    // Sem Web Share API com arquivos → fallback de download.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    });
    await page.goto('/hoje');
    await page.getByTestId('share-button').click();
    await expect(page).toHaveURL(/\/compartilhar\/2026-12-01$/);

    const preview = page.getByTestId('preview-canvas');
    await expect(preview).toHaveAttribute('aria-label', /Jo 1,1-4 — Marinho e Dourado/);
    await expect(page.getByTestId('image-size')).toHaveText('Tamanho final: 1080 × 1350 px');

    // Selecionar o trecho: versículos 2 a 3.
    const verses = page.getByTestId('verse-list').getByRole('button');
    await expect(verses).toHaveCount(4);
    await verses.nth(1).click();
    await verses.nth(2).click();
    await expect(preview).toHaveAttribute('aria-label', /Jo 1,2-3/);

    // Modelo e formato.
    await page.locator('[data-template="por-do-sol"]').click();
    await expect(preview).toHaveAttribute('aria-label', /Entardecer/);
    await page.locator('[data-format="story"]').click();
    await expect(page.getByTestId('image-size')).toHaveText('Tamanho final: 1080 × 1920 px');
    expect(await preview.evaluate((c: HTMLCanvasElement) => [c.width, c.height])).toEqual([
      1080, 1920,
    ]);

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('download-image').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('evangelho-2026-12-01-por-do-sol-story.png');
    const file = await readFile((await download.path())!);
    expect(pngSize(file)).toEqual({ width: 1080, height: 1920 });
  });

  test('gera imagens em todos os modelos e formatos fixos', async ({ page }) => {
    await page.goto('/compartilhar/2026-12-01');
    const templates = page.locator('[data-template]');
    await expect(templates).toHaveCount(8);
    for (const format of ['feed', 'square', 'story'] as const) {
      await page.locator(`[data-format="${format}"]`).click();
      for (let i = 0; i < 8; i++) {
        await templates.nth(i).click();
        const size = await page.getByTestId('preview-canvas').evaluate((c: HTMLCanvasElement) => {
          // Confere que a imagem não está vazia: há pixels não transparentes no centro.
          const ctx = c.getContext('2d')!;
          const pixel = ctx.getImageData(c.width / 2, c.height / 2, 1, 1).data;
          return { w: c.width, h: c.height, alpha: pixel[3] };
        });
        expect(size.alpha).toBe(255);
        expect(size.w).toBe(1080);
        expect(size.h).toBe({ feed: 1350, square: 1080, story: 1920 }[format]);
      }
    }
  });

  test('usa a Web Share API com arquivo quando suportada', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __shared: unknown[] }).__shared = [];
      Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data: ShareData) => {
          (window as unknown as { __shared: unknown[] }).__shared.push(
            data.files?.map((f) => ({ name: f.name, type: f.type, size: f.size })),
          );
        },
      });
    });
    await page.goto('/compartilhar/2026-12-01');
    await page.getByTestId('share-image').click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as unknown as { __shared: { name: string; type: string; size: number }[][] })
              .__shared,
        ),
      )
      .toHaveLength(1);
    const [[file]] = await page.evaluate(
      () =>
        (window as unknown as { __shared: { name: string; type: string; size: number }[][] })
          .__shared,
    );
    expect(file.name).toBe('evangelho-2026-12-01-marinho-dourado-feed.png');
    expect(file.type).toBe('image/png');
    expect(file.size).toBeGreaterThan(50_000);
  });

  test('avisa quando o trecho é longo demais para o formato', async ({ page, context }) => {
    const longText = Array.from(
      { length: 40 },
      (_, i) =>
        `${i + 1}[TESTE] Versículo longo de exemplo número ${i + 1}, com bastante texto para ocupar espaço na arte gerada pelo aplicativo.`,
    ).join(' ');
    await context.route('https://liturgia.up.railway.app/**', (route) =>
      route.fulfill({
        json: {
          data: '01/12/2026',
          liturgia: 'Teste',
          cor: 'Verde',
          leituras: { evangelho: [{ referencia: 'Jo 1,1-40', titulo: 'Teste', texto: longText }] },
        },
        headers: { 'access-control-allow-origin': '*' },
      }),
    );
    await page.goto('/compartilhar/2026-12-01');
    await page.getByRole('button', { name: 'Selecionar tudo' }).click();
    await page.locator('[data-format="square"]').click();
    await expect(page.getByTestId('too-long')).toBeVisible();
    await expect(page.getByTestId('download-image')).toBeDisabled();
  });
});
