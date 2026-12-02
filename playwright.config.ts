import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env['E2E_PORT'] ?? 4400);

/**
 * Testes E2E contra o build de PRODUÇÃO (com Service Worker real).
 * Rode `npm run e2e` (faz o build antes). A API de leituras é simulada com
 * dados de teste, exceto no teste "ao vivo" (E2E_LIVE=1).
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // channel 'chromium' = Chromium completo em modo headless (suporta notificações).
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'], channel: 'chromium' } },
    {
      name: 'desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chromium',
        viewport: { width: 1280, height: 860 },
      },
    },
  ],
  webServer: {
    command: `node scripts/serve-dist.mjs --port ${PORT}`,
    url: `http://localhost:${PORT}/hoje`,
    reuseExistingServer: !process.env['CI'],
    timeout: 30_000,
  },
});
