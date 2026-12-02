/**
 * Configuração de ambiente do Evangelho Diário.
 *
 * Nenhum segredo deve ser colocado aqui: tudo o que está neste arquivo é
 * empacotado no JavaScript público do aplicativo. A chave VAPID **pública**
 * pode ficar aqui; a chave **privada** pertence apenas ao backend opcional.
 */
export interface AppEnvironment {
  production: boolean;
  appVersion: string;
  gospelApi: {
    /** URL base da API de liturgia (deve terminar com "/"). */
    baseUrl: string;
    /** Tempo máximo de espera por requisição, em milissegundos. */
    timeoutMs: number;
    /** Quantos dias à frente (incluindo hoje) baixar para uso offline. Máximo 7. */
    prefetchDays: number;
  };
  push: {
    /** Modo B — habilita o Web Push com backend opcional. */
    enabled: boolean;
    /** URL base do backend de push (ex.: https://push.exemplo.com/api/). */
    apiUrl: string;
    /** Chave pública VAPID (Base64 URL-safe). */
    vapidPublicKey: string;
  };
  features: {
    /** Seção "Bíblia" (consulta livre). Desativada até haver base com licença adequada. */
    bible: boolean;
    /** URL base dos arquivos JSON da Bíblia (formato documentado em docs/DATA-SOURCE.md). */
    bibleBaseUrl: string;
  };
}
