import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { REMINDER_URL } from '../models/notification.model';
import { PushSubscriptionService } from './push-subscription.service';
import { ReminderPreferencesService } from './reminder-preferences.service';

/**
 * Integração do app com o Service Worker para notificações:
 * - clique em notificação com o app aberto → navega para o Evangelho do dia;
 * - aviso do SW de que a inscrição push mudou → ressincroniza com o backend.
 *
 * Com o app fechado, o clique é tratado no próprio Service Worker (ngsw,
 * `onActionClick`), que abre /hoje.
 */
@Injectable({ providedIn: 'root' })
export class ServiceWorkerNotificationHandler {
  private readonly swPush = inject(SwPush);
  private readonly router = inject(Router);
  private readonly push = inject(PushSubscriptionService);
  private readonly reminder = inject(ReminderPreferencesService);

  init(): void {
    if (!this.swPush.isEnabled) return;

    this.swPush.notificationClicks.subscribe(({ notification }) => {
      const data = notification.data as { url?: unknown } | undefined;
      const url =
        typeof data?.url === 'string' && data.url.startsWith('/') ? data.url : REMINDER_URL;
      void this.router.navigateByUrl(url);
    });

    navigator.serviceWorker?.addEventListener('message', (event: MessageEvent) => {
      const data = event.data as { type?: unknown } | null;
      if (data?.type === 'ED_PUSH_SUBSCRIPTION_CHANGED') {
        void this.push.sync(this.reminder.time());
      }
    });

    void this.push.sync(this.reminder.time());
  }
}
