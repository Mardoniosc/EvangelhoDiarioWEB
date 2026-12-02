import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PreferencesService } from '../../core/services/preferences.service';
import { ClockService } from '../../core/services/clock.service';
import { StoredPushSubscription } from '../../data-access/local/database/app-database';
import { PushSubscriptionRepository } from '../../data-access/local/repositories/push-subscription.repository';
import { deviceTimeZone } from '../../shared/utils/date.utils';
import { ReminderTime } from '../models/notification.model';

/** Corpo enviado ao backend opcional (ver server/push-backend e docs/NOTIFICATIONS.md). */
export interface PushRegistrationRequest {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  timezone: string;
  hour: number;
  minute: number;
}

/** Configuração repassada ao Service Worker para tratar `pushsubscriptionchange`. */
export interface ServiceWorkerPushConfig {
  type: 'ED_PUSH_CONFIG';
  apiUrl: string;
  installationId: string;
  vapidPublicKey: string;
  timezone: string;
  hour: number;
  minute: number;
}

export function buildRegistrationRequest(
  subscription: PushSubscriptionJSON,
  time: ReminderTime,
  timezone: string,
): PushRegistrationRequest | null {
  const endpoint = subscription.endpoint;
  const p256dh = subscription.keys?.['p256dh'];
  const auth = subscription.keys?.['auth'];
  if (!endpoint || !p256dh || !auth || !/^https:\/\//.test(endpoint)) return null;
  return {
    subscription: { endpoint, keys: { p256dh, auth } },
    timezone,
    hour: time.hour,
    minute: time.minute,
  };
}

/**
 * Modo B — Web Push com backend opcional.
 *
 * Fluxo: o navegador cria a PushSubscription (VAPID) → enviamos ao backend com
 * o horário e o fuso → o backend agenda e envia o lembrete → o Service Worker
 * exibe a notificação, mesmo com o app fechado (quando o navegador/SO permitem).
 *
 * Duplicidade: o backend identifica a inscrição pelo `installationId` (PUT
 * idempotente). Ao trocar de endpoint, o registro anterior é substituído.
 */
@Injectable({ providedIn: 'root' })
export class PushSubscriptionService {
  private readonly swPush = inject(SwPush);
  private readonly http = inject(HttpClient);
  private readonly preferences = inject(PreferencesService);
  private readonly repository = inject(PushSubscriptionRepository);
  private readonly clock = inject(ClockService);

  /** O Modo B só existe se o backend e a chave VAPID pública estiverem configurados. */
  isConfigured(): boolean {
    return (
      environment.push.enabled &&
      !!environment.push.apiUrl &&
      !!environment.push.vapidPublicKey &&
      this.swPush.isEnabled
    );
  }

  private get installationId(): string {
    return this.preferences.preferences().installationId;
  }

  private endpointUrl(): string {
    const base = environment.push.apiUrl.endsWith('/')
      ? environment.push.apiUrl
      : `${environment.push.apiUrl}/`;
    return `${base}subscriptions/${encodeURIComponent(this.installationId)}`;
  }

  async subscribe(time: ReminderTime): Promise<boolean> {
    if (!this.isConfigured()) return false;
    try {
      const subscription = await this.swPush.requestSubscription({
        serverPublicKey: environment.push.vapidPublicKey,
      });
      return await this.register(subscription.toJSON(), time);
    } catch (error) {
      console.warn('[Push] Não foi possível criar a inscrição', error);
      return false;
    }
  }

  async updateSchedule(time: ReminderTime): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const current = await firstValueFrom(this.swPush.subscription);
    if (!current) return this.subscribe(time);
    return this.register(current.toJSON(), time);
  }

  async unsubscribe(): Promise<void> {
    if (!this.isConfigured()) return;
    try {
      await firstValueFrom(this.http.delete(this.endpointUrl()).pipe(timeout(10000)));
    } catch (error) {
      console.warn('[Push] Falha ao remover inscrição no backend (será expirada lá).', error);
    }
    try {
      await this.swPush.unsubscribe();
    } catch {
      // Não havia inscrição ativa.
    }
    await this.repository.remove(this.installationId);
  }

  /**
   * Executado na abertura do app: detecta inscrição expirada/substituída e
   * reenvia ao backend, removendo a anterior.
   */
  async sync(time: ReminderTime): Promise<void> {
    if (!this.isConfigured() || !this.preferences.preferences().pushEnabled) return;
    const current = await firstValueFrom(this.swPush.subscription);
    if (!current) {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        await this.subscribe(time);
      }
      return;
    }
    const stored = await this.repository.get(this.installationId);
    const json = current.toJSON();
    if (
      !stored ||
      stored.endpoint !== json.endpoint ||
      stored.preferredHour !== time.hour ||
      stored.preferredMinute !== time.minute ||
      stored.timezone !== deviceTimeZone()
    ) {
      await this.register(json, time);
    } else {
      this.sendConfigToServiceWorker(time);
    }
  }

  private async register(json: PushSubscriptionJSON, time: ReminderTime): Promise<boolean> {
    const timezone = deviceTimeZone();
    const body = buildRegistrationRequest(json, time, timezone);
    if (!body) return false;
    try {
      await firstValueFrom(this.http.put(this.endpointUrl(), body).pipe(timeout(10000)));
    } catch (error) {
      console.warn('[Push] Backend indisponível', error);
      return false;
    }
    const now = this.clock.now().toISOString();
    const existing = await this.repository.get(this.installationId);
    const record: StoredPushSubscription = {
      id: this.installationId,
      endpoint: body.subscription.endpoint,
      subscriptionKeys: body.subscription.keys,
      timezone,
      preferredHour: time.hour,
      preferredMinute: time.minute,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await this.repository.save(record);
    this.sendConfigToServiceWorker(time);
    return true;
  }

  private sendConfigToServiceWorker(time: ReminderTime): void {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return;
    const message: ServiceWorkerPushConfig = {
      type: 'ED_PUSH_CONFIG',
      apiUrl: environment.push.apiUrl,
      installationId: this.installationId,
      vapidPublicKey: environment.push.vapidPublicKey,
      timezone: deviceTimeZone(),
      hour: time.hour,
      minute: time.minute,
    };
    navigator.serviceWorker.controller.postMessage(message);
  }
}
