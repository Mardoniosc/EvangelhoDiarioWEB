import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  LOCALE_ID,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { routes } from './app.routes';
import { httpDefaultsInterceptor } from './core/interceptors/http-defaults.interceptor';
import { GlobalErrorHandler } from './core/services/global-error-handler';
import { PreferencesService } from './core/services/preferences.service';
import { GOSPEL_DATA_SOURCE } from './data-access/remote/api/gospel-data-source';
import { LiturgiaDiariaApiDataSource } from './data-access/remote/api/liturgia-diaria-api.data-source';
import { ReadingHistoryService } from './features/history/services/reading-history.service';

registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      withViewTransitions({ skipInitialTransition: true }),
    ),
    provideHttpClient(withFetch(), withInterceptors([httpDefaultsInterceptor])),
    // Fonte das leituras: troque aqui para usar outra implementação de GospelDataSource.
    { provide: GOSPEL_DATA_SOURCE, useExisting: LiturgiaDiariaApiDataSource },
    // Preferências e histórico são carregados antes da primeira tela (evita "piscar").
    provideAppInitializer(() =>
      Promise.all([inject(PreferencesService).load(), inject(ReadingHistoryService).load()]).then(
        () => undefined,
      ),
    ),
    provideServiceWorker('sw.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
