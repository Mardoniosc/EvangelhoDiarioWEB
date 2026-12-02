import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Aguarda o Service Worker controlar a página e o Angular SW terminar de
 * guardar o app shell e as fontes (instalação offline concluída).
 */
async function waitForServiceWorker(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const registration = await navigator.serviceWorker.getRegistration();
          if (registration?.active?.state !== 'activated' || !navigator.serviceWorker.controller)
            return false;
          const names = await caches.keys();
          const shell = names.find((n) => n.endsWith(':assets:app-shell:cache'));
          const fonts = names.find((n) => n.endsWith(':assets:fonts:cache'));
          if (!shell || !fonts) return false;
          const urls = (await (await caches.open(shell)).keys()).map(
            (r) => new URL(r.url).pathname,
          );
          const fontCount = (await (await caches.open(fonts)).keys()).length;
          return (
            urls.includes('/index.html') &&
            urls.some((u) => u.startsWith('/main-') && u.endsWith('.js')) &&
            fontCount >= 7
          );
        }),
      { timeout: 40_000, intervals: [500] },
    )
    .toBe(true);
}

test.describe('PWA', () => {
  test('manifest completo e ícones disponíveis', async ({ page, request }) => {
    await page.goto('/hoje');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifest = await (await request.get(`/${href}`)).json();
    expect(manifest).toMatchObject({
      name: 'Evangelho Diário',
      short_name: 'Evangelho',
      display: 'standalone',
      start_url: '/hoje',
      scope: '/',
      lang: 'pt-BR',
    });
    expect(manifest.theme_color).toMatch(/^#/);
    expect(manifest.background_color).toMatch(/^#/);
    const sizes = manifest.icons.map(
      (i: { sizes: string; purpose: string }) => `${i.sizes}:${i.purpose}`,
    );
    expect(sizes).toEqual(
      expect.arrayContaining([
        '192x192:any',
        '512x512:any',
        '192x192:maskable',
        '512x512:maskable',
      ]),
    );
    for (const icon of manifest.icons) {
      const res = await request.get(`/${icon.src}`);
      expect(res.status(), icon.src).toBe(200);
      expect(res.headers()['content-type']).toBe('image/png');
    }
    expect((await request.get('/favicon.ico')).status()).toBe(200);
  });

  test('registra o Service Worker e funciona offline após o primeiro acesso', async ({
    page,
    context,
  }) => {
    await page.goto('/hoje');
    await expect(page.getByTestId('gospel-reference')).toHaveText('Jo 1,1-4');
    await waitForServiceWorker(page);
    // Aguarda o download antecipado das próximas leituras (7 dias).
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const dbs = await indexedDB.databases();
          return dbs.some((d) => d.name === 'evangelho-diario');
        }),
      )
      .toBe(true);

    await page.getByTestId('mark-read').click();
    await expect(page.getByTestId('mark-read')).toHaveAttribute('aria-pressed', 'true');

    await context.setOffline(true);

    // Recarregar sem internet: o app abre pelo cache do Service Worker.
    await page.reload();
    await expect(page.getByTestId('offline-banner')).toBeVisible();
    await expect(page.getByTestId('gospel-reference')).toHaveText('Jo 1,1-4');
    await expect(page.getByTestId('read-badge')).toBeVisible();

    // Leitura de amanhã foi baixada antecipadamente.
    await page.getByTestId('next-day').click();
    await expect(page.getByTestId('reading-date')).toHaveText('Quarta-feira, 2 de dezembro');
    await expect(page.getByTestId('gospel-text')).toContainText('Primeiro versículo');

    // Leitura nunca baixada: informa claramente, sem mostrar outro dia.
    await page.goto('/leitura/2026-10-10');
    await expect(page.getByTestId('gospel-unavailable')).toContainText('sem internet');
    await expect(page.getByTestId('gospel-text')).toHaveCount(0);

    // Histórico e geração de imagens offline.
    await page.goto('/historico');
    await expect(page.getByTestId('total-readings')).toHaveText('1');
    await page.goto('/compartilhar/2026-12-01');
    await expect(page.getByTestId('image-size')).toHaveText('Tamanho final: 1080 × 1350 px');

    // Recuperação após fechamento: nova aba, ainda offline.
    await page.close();
    const reopened = await context.newPage();
    await reopened.clock.setFixedTime(new Date('2026-12-01T09:00:00-03:00'));
    await reopened.goto('/hoje');
    await expect(reopened.getByTestId('gospel-reference')).toHaveText('Jo 1,1-4');
    await expect(reopened.getByTestId('read-badge')).toBeVisible();
    await context.setOffline(false);
  });

  test('processa mensagens push no Service Worker e exibe a notificação', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Usa o protocolo DevTools do Chromium');
    await context.grantPermissions(['notifications'], {
      origin: new URL(test.info().project.use.baseURL!).origin,
    });
    await page.goto('/hoje');
    await waitForServiceWorker(page);

    const cdp = await context.newCDPSession(page);
    const registrationId = new Promise<string>((resolve) => {
      cdp.on('ServiceWorker.workerRegistrationUpdated', (event) => {
        const reg = event.registrations.find((r) => r.scopeURL.endsWith('/') && !r.isDeleted);
        if (reg) resolve(reg.registrationId);
      });
    });
    await cdp.send('ServiceWorker.enable');
    const payload = await page.evaluate(() =>
      JSON.stringify({
        notification: {
          title: 'Está na hora de ler o Evangelho! 🙏',
          body: 'Reserve alguns minutos do seu dia para a Palavra de Deus. O Evangelho de hoje está esperando por você.',
          tag: 'evangelho-diario-lembrete',
          data: {
            url: '/hoje',
            onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url: '/hoje' } },
          },
        },
      }),
    );
    await cdp.send('ServiceWorker.deliverPushMessage', {
      origin: new URL(page.url()).origin,
      registrationId: await registrationId,
      data: payload,
    });
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const reg = await navigator.serviceWorker.getRegistration();
            const list = (await reg?.getNotifications()) ?? [];
            return list.map((n) => ({ title: n.title, tag: n.tag }));
          }),
        { timeout: 15_000 },
      )
      .toEqual([
        { title: 'Está na hora de ler o Evangelho! 🙏', tag: 'evangelho-diario-lembrete' },
      ]);
  });

  test('respeita a Content Security Policy sem violações', async ({ page }) => {
    const violations: string[] = [];
    page.on('console', (msg) => {
      if (/Content Security Policy|Refused to/i.test(msg.text())) violations.push(msg.text());
    });
    const response = await page.goto('/hoje');
    expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");
    await expect(page.getByTestId('gospel-reference')).toBeVisible();
    await page.goto('/compartilhar/2026-12-01');
    await expect(page.getByTestId('image-size')).toBeVisible();
    expect(violations).toEqual([]);
  });
});
