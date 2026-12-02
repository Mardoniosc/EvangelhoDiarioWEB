import { Injectable, computed, signal } from '@angular/core';
import { isIos, isStandalone } from '../../pwa/services/platform';
import {
  NotificationPermissionState,
  NotificationSupport,
  REMINDER_NOTIFICATION_URL,
  REMINDER_TITLE,
  reminderNotificationOptions,
} from '../models/notification.model';

/**
 * Acesso à Notification API e às notificações do Service Worker.
 * Não promete entrega em segundo plano: ver docs/NOTIFICATIONS.md.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly permissionState = signal<NotificationPermissionState>(this.readPermission());

  readonly permission = this.permissionState.asReadonly();
  readonly granted = computed(() => this.permissionState() === 'granted');

  support(): NotificationSupport {
    const hasWindow = typeof window !== 'undefined';
    const notifications = hasWindow && 'Notification' in window;
    const serviceWorker = hasWindow && 'serviceWorker' in navigator;
    const push = serviceWorker && 'PushManager' in window;
    return {
      notifications,
      serviceWorker,
      push,
      requiresInstallOnIos: hasWindow && isIos() && !isStandalone(),
    };
  }

  refreshPermission(): NotificationPermissionState {
    const value = this.readPermission();
    this.permissionState.set(value);
    return value;
  }

  /**
   * Solicita permissão. Deve ser chamado a partir de um gesto do usuário
   * (clique), exigência de Safari e Chrome.
   */
  async requestPermission(): Promise<NotificationPermissionState> {
    if (!this.support().notifications) {
      this.permissionState.set('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      this.permissionState.set(result);
      return result;
    } catch {
      return this.refreshPermission();
    }
  }

  /** Exibe o lembrete diário. Prefere o Service Worker (necessário no Android). */
  async showReminder(): Promise<boolean> {
    if (this.refreshPermission() !== 'granted') return false;
    const options = reminderNotificationOptions();
    try {
      const registration = await this.registration();
      if (registration) {
        await registration.showNotification(REMINDER_TITLE, options);
        return true;
      }
      const notification = new Notification(REMINDER_TITLE, options);
      notification.onclick = () => {
        window.focus();
        window.location.assign(new URL(REMINDER_NOTIFICATION_URL, document.baseURI).href);
      };
      return true;
    } catch (error) {
      console.warn('[Notifications] Falha ao exibir notificação', error);
      return false;
    }
  }

  private async registration(): Promise<ServiceWorkerRegistration | null> {
    if (!this.support().serviceWorker) return null;
    const registration = await navigator.serviceWorker.getRegistration();
    return registration?.active ? registration : null;
  }

  private readPermission(): NotificationPermissionState {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  }
}
