import { Routes } from '@angular/router';
import { featureEnabledGuard, validReadingDateGuard } from './core/guards/route.guards';
import { HomePage } from './features/home/pages/home.page';

/**
 * Rotas. A tela inicial (Evangelho do dia) vai no bundle principal para
 * aparecer o quanto antes; as demais são carregadas sob demanda (lazy loading).
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'hoje' },
  { path: 'hoje', component: HomePage },
  {
    path: 'leitura/:date',
    canActivate: [validReadingDateGuard],
    loadComponent: () => import('./features/gospel/pages/reading.page').then((m) => m.ReadingPage),
  },
  {
    path: 'compartilhar/:date',
    canActivate: [validReadingDateGuard],
    title: 'Compartilhar Evangelho — Evangelho Diário',
    loadComponent: () => import('./features/share/pages/share.page').then((m) => m.SharePage),
  },
  {
    path: 'historico',
    title: 'Meu Histórico — Evangelho Diário',
    loadComponent: () => import('./features/history/pages/history.page').then((m) => m.HistoryPage),
  },
  {
    path: 'biblia',
    canMatch: [featureEnabledGuard('bible')],
    title: 'Bíblia — Evangelho Diário',
    loadComponent: () => import('./features/bible/pages/bible.page').then((m) => m.BiblePage),
  },
  {
    path: 'configuracoes',
    children: [
      {
        path: '',
        title: 'Configurações — Evangelho Diário',
        loadComponent: () =>
          import('./features/settings/pages/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: 'sobre',
        title: 'Sobre — Evangelho Diário',
        loadComponent: () =>
          import('./features/settings/pages/about.page').then((m) => m.AboutPage),
      },
      {
        path: 'privacidade',
        title: 'Política de Privacidade — Evangelho Diário',
        loadComponent: () =>
          import('./features/settings/pages/privacy.page').then((m) => m.PrivacyPage),
      },
      {
        path: 'termos',
        title: 'Termos de Uso — Evangelho Diário',
        loadComponent: () =>
          import('./features/settings/pages/terms.page').then((m) => m.TermsPage),
      },
    ],
  },
  { path: '**', redirectTo: 'hoje' },
];
