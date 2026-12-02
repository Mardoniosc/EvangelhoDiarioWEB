import { Injectable, computed, inject } from '@angular/core';
import { PreferencesService } from '../../core/services/preferences.service';
import { ReminderTime, formatReminderTime } from '../models/notification.model';
import { NotificationService } from './notification.service';
import { PushSubscriptionService } from './push-subscription.service';

export type EnableReminderResult = 'enabled' | 'denied' | 'unsupported' | 'dismissed';

/**
 * Preferências do lembrete diário (ativar/desativar e horário), persistidas
 * no IndexedDB. Coordena permissão (Notification API) e, se configurado,
 * a inscrição Web Push (Modo B).
 */
@Injectable({ providedIn: 'root' })
export class ReminderPreferencesService {
  private readonly preferences = inject(PreferencesService);
  private readonly notifications = inject(NotificationService);
  private readonly push = inject(PushSubscriptionService);

  readonly enabled = computed(() => this.preferences.preferences().notificationEnabled);
  readonly time = computed<ReminderTime>(() => ({
    hour: this.preferences.preferences().notificationHour,
    minute: this.preferences.preferences().notificationMinute,
  }));
  readonly timeLabel = computed(() => formatReminderTime(this.time()));
  readonly pushActive = computed(() => this.preferences.preferences().pushEnabled);

  async enable(): Promise<EnableReminderResult> {
    const permission = await this.notifications.requestPermission();
    if (permission === 'unsupported') return 'unsupported';
    if (permission === 'denied') {
      await this.preferences.update({ notificationEnabled: false });
      return 'denied';
    }
    if (permission !== 'granted') return 'dismissed';
    await this.preferences.update({ notificationEnabled: true });
    if (this.push.isConfigured()) {
      const ok = await this.push.subscribe(this.time());
      await this.preferences.update({ pushEnabled: ok });
    }
    return 'enabled';
  }

  async disable(): Promise<void> {
    await this.preferences.update({ notificationEnabled: false, pushEnabled: false });
    if (this.push.isConfigured()) {
      await this.push.unsubscribe();
    }
  }

  async setTime(time: ReminderTime): Promise<void> {
    await this.preferences.update({ notificationHour: time.hour, notificationMinute: time.minute });
    if (this.enabled() && this.pushActive()) {
      await this.push.updateSchedule(this.time());
    }
  }
}
