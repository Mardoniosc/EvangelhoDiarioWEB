import { AppEnvironment } from './environment.model';

/*
 * Valores injetados no build de produção por `npm run build` (scripts/build.mjs),
 * a partir das variáveis do arquivo .env (veja .env.example). Sem .env, valem
 * os padrões abaixo. Apenas valores PÚBLICOS — nunca segredos.
 */
declare const ED_GOSPEL_API_URL: string | undefined;
declare const ED_PUSH_API_URL: string | undefined;
declare const ED_VAPID_PUBLIC_KEY: string | undefined;
declare const ED_APP_VERSION: string | undefined;

const pushApiUrl = typeof ED_PUSH_API_URL !== 'undefined' ? ED_PUSH_API_URL : '';
const vapidPublicKey = typeof ED_VAPID_PUBLIC_KEY !== 'undefined' ? ED_VAPID_PUBLIC_KEY : '';

/** Ambiente de produção. */
export const environment: AppEnvironment = {
  production: true,
  appVersion: typeof ED_APP_VERSION !== 'undefined' ? ED_APP_VERSION : '1.0.0',
  gospelApi: {
    baseUrl:
      typeof ED_GOSPEL_API_URL !== 'undefined' && ED_GOSPEL_API_URL
        ? ED_GOSPEL_API_URL
        : 'https://liturgia.up.railway.app/v2/',
    timeoutMs: 15000,
    prefetchDays: 7,
  },
  push: {
    // O Modo B só é ativado quando backend e chave pública estão configurados.
    enabled: !!pushApiUrl && !!vapidPublicKey,
    apiUrl: pushApiUrl,
    vapidPublicKey,
  },
  features: {
    bible: false,
    bibleBaseUrl: '',
  },
};
