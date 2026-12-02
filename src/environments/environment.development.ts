import { AppEnvironment } from './environment.model';

/** Ambiente de desenvolvimento (ng serve). */
export const environment: AppEnvironment = {
  production: false,
  appVersion: '1.0.0-dev',
  gospelApi: {
    baseUrl: 'https://liturgia.up.railway.app/v2/',
    timeoutMs: 15000,
    prefetchDays: 7,
  },
  push: {
    // Para testar o Modo B localmente, rode o backend em server/push-backend
    // e preencha os valores abaixo (a chave pública é gerada pelo backend).
    enabled: false,
    apiUrl: 'http://localhost:8787/api/',
    vapidPublicKey: '',
  },
  features: {
    bible: false,
    bibleBaseUrl: '',
  },
};
