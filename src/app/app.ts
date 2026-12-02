import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core';
import { ThemeService } from './core/services/theme.service';
import { GospelCacheService } from './features/gospel/services/gospel-cache.service';
import { AppShellComponent } from './layout/components/app-shell.component';
import { LocalReminderScheduler } from './notifications/services/local-reminder-scheduler.service';
import { ServiceWorkerNotificationHandler } from './notifications/services/service-worker-notification-handler.service';
import { PwaInstallService } from './pwa/services/pwa-install.service';
import { PwaUpdateService } from './pwa/services/pwa-update.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppShellComponent],
  template: `<app-shell />`,
})
export class App {
  constructor() {
    inject(ThemeService); // aplica o tema imediatamente
    const install = inject(PwaInstallService);
    const update = inject(PwaUpdateService);
    const swNotifications = inject(ServiceWorkerNotificationHandler);
    const reminders = inject(LocalReminderScheduler);
    const cache = inject(GospelCacheService);

    install.init();
    afterNextRender(() => {
      update.init();
      swNotifications.init();
      reminders.start();
      // Tarefas de manutenção em segundo plano, sem bloquear a primeira tela.
      void cache.prefetchUpcoming();
      void cache.prune();
    });
  }
}
